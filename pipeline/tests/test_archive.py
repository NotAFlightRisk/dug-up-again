import io
import zipfile

import pytest

from dug.archive import Cut, Stream, entries

FILES = {'one.json': b'{"works": 1}' * 5000, 'two.json': b'{}'}


class Pipe(io.BytesIO):
    """Can't go back, so zipfile has to put each file's size after it"""

    def seek(self, *_):
        raise OSError


def zipped(target=io.BytesIO, method=zipfile.ZIP_DEFLATED):
    file = target()
    with zipfile.ZipFile(file, 'w', method) as archive:
        for name, body in FILES.items():
            archive.writestr(name, body)
    return file.getvalue()


def read(data, size=None):
    return dict(entries(Stream(io.BytesIO(data), size or len(data))))


@pytest.mark.parametrize(
    'data',
    [zipped(), zipped(Pipe), zipped(method=zipfile.ZIP_STORED)],
    ids=str.split('sized piped stored'),
)
def test_reads_every_file_however_it_was_zipped(data):
    assert read(data) == FILES


def test_does_without_the_end_of_the_central_directory():
    data = zipped()
    assert read(data[: data.index(b'PK\x01\x02') + 10]) == FILES


def test_an_archive_that_ends_inside_a_file_is_refused():
    with pytest.raises(Cut):
        read(zipped()[:60])


def test_a_download_that_stops_early_is_refused():
    data = zipped()
    with pytest.raises(Cut, match='bytes short'):
        read(data[: data.index(b'PK\x01\x02')], size=len(data))
