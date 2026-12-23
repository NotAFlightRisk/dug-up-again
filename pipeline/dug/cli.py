import argparse
import sys
import time

from dug import archive, extract, store


def fetch(year: str | None):
    """Extracts every month that's new, or that the DfT has republished"""
    db = store.connect()
    for kind in extract.KINDS:
        have = store.listed(db, f'{kind}/*.parquet')
        for month, etag in archive.months(kind).items():
            path = store.extract_path(kind, month, etag)
            if path in have or (year and not month.startswith(year)):
                continue
            began = time.monotonic()
            rows = extract.month(db, kind, month, etag, path)
            print(f'{kind} {month}: {rows:,} rows, {time.monotonic() - began:.0f}s', flush=True)


def main():
    parser = argparse.ArgumentParser(prog='dug')
    commands = parser.add_subparsers(dest='command', required=True)
    fetching = commands.add_parser('fetch', help=fetch.__doc__)
    fetching.add_argument('--year')
    options = parser.parse_args()
    if options.command == 'fetch':
        fetch(options.year)
    return 0


if __name__ == '__main__':
    sys.exit(main())
