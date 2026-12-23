"""Street Manager's monthly zips, read as a stream off the DfT's public bucket."""

import struct
import urllib.request
import xml.etree.ElementTree as ET
import zlib
from collections.abc import Callable, Iterator

ARCHIVE = 'https://opendata.manage-roadworks.service.gov.uk/'
S3 = '{http://s3.amazonaws.com/doc/2006-03-01/}'
CHUNK = 1 << 22

ENTRY = struct.Struct('<4sHHHHHIIIHH')
DESCRIPTORS = (12, 20)  # a checksum and two sizes, 32-bit then zip64


class Cut(Exception):
    """The archive, or the download, stopped part way through"""


def months(kind: str) -> dict[str, str]:
    """Every month published for a kind of event, with the ETag it has now"""
    with urllib.request.urlopen(f'{ARCHIVE}?list-type=2&prefix={kind}/') as page:
        listing = ET.parse(page).getroot()
    if listing.findtext(f'{S3}IsTruncated') == 'true':
        raise Cut(f'more than one page of {kind} archives')
    files = {
        item.findtext(f'{S3}Key', ''): item.findtext(f'{S3}ETag', '').strip('"')
        for item in listing.iter(f'{S3}Contents')
    }
    return {
        key.removeprefix(f'{kind}/').removesuffix('.zip').replace('/', '-'): etag
        for key, etag in sorted(files.items())
        if key.endswith('.zip')
    }


def events(kind: str, month: str, etag: str, want: Callable[[str], bool]) -> Iterator[bytes]:
    """The raw JSON of each wanted event in a month"""
    request = urllib.request.Request(
        f'{ARCHIVE}{kind}/{month.replace("-", "/")}.zip', headers={'If-Match': f'"{etag}"'}
    )
    with urllib.request.urlopen(request) as response:
        stream = Stream(response, int(response.headers['Content-Length']))
        yield from (raw for name, raw in entries(stream) if want(name))
        stream.drain()


class Stream:
    """Enough of a buffer to walk a zip that's never held whole"""

    def __init__(self, source, size: int):
        self.source, self.left = source, size
        self.buffer, self.at = bytearray(), 0

    def read(self) -> bytes:
        chunk = self.source.read(CHUNK)
        self.left -= len(chunk)
        if not chunk and self.left:
            raise Cut(f'the download stopped {self.left:,} bytes short')
        return chunk

    def has(self, size: int) -> bool:
        while len(self.buffer) - self.at < size:
            chunk = self.read()
            if not chunk:
                return False
            del self.buffer[: self.at]
            self.at = 0
            self.buffer += chunk
        return True

    def peek(self, size: int, skip: int = 0) -> bytes:
        return bytes(self.buffer[self.at + skip : self.at + skip + size])

    def take(self, size: int) -> bytes:
        if not self.has(size):
            raise Cut('the archive ends part way through an entry')
        taken = self.peek(size)
        self.at += size
        return taken

    def drain(self):
        while self.read():
            pass


def entries(stream: Stream) -> Iterator[tuple[str, bytes]]:
    """Walks local headers, as most of these zips are cut off inside their central directory"""
    while stream.has(ENTRY.size) and stream.peek(4) == b'PK\x03\x04':
        header = ENTRY.unpack(stream.take(ENTRY.size))
        flags, method, packed, name_size, extra_size = (header[i] for i in (2, 3, 7, 9, 10))
        name = stream.take(name_size).decode('utf-8', 'replace')
        stream.take(extra_size)
        if flags & 8 or packed == 0xFFFFFFFF:
            yield name, inflate(stream)
        else:
            raw = stream.take(packed)
            yield name, zlib.decompress(raw, -15) if method == 8 else raw


def inflate(stream: Stream) -> bytes:
    """An entry whose size only turns up after it, in a descriptor"""
    unpacker, parts = zlib.decompressobj(-15), []
    while not unpacker.eof:
        if not stream.has(1):
            raise Cut('the archive ends part way through an entry')
        chunk = stream.peek(4096)
        parts.append(unpacker.decompress(chunk))
        stream.at += len(chunk) - len(unpacker.unused_data)
    if stream.has(4) and stream.peek(4) == b'PK\x07\x08':
        stream.at += 4
    stream.has(max(DESCRIPTORS) + 2)
    for size in DESCRIPTORS:
        if stream.peek(2, skip=size) == b'PK':
            stream.at += size
            return b''.join(parts)
    raise Cut('an entry has no descriptor after it')
