import argparse
import os
import sys
import time
from pathlib import Path

import sentry_sdk

from dug import archive, build, export, extract, ordnance, store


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


def assemble(out: Path):
    """Turns the extracts into everything the site shows"""
    out.mkdir(parents=True, exist_ok=True)
    db = store.connect(out / 'build.duckdb', preserve_insertion_order=False)
    db.execute('install spatial; load spatial; install excel; load excel')
    current = {
        kind: [store.extract_path(kind, *found) for found in archive.months(kind).items()]
        for kind in extract.KINDS
    }
    strangers = build.works(db, current['permit'], current['section_58'])
    usrns, points = (ordnance.download(name, out / 'ordnance') for name in ordnance.FORMATS)
    build.places(db, next(usrns.glob('*.gpkg')), points)
    about = {
        'month': max(archive.months('permit')),
        'usrns': ordnance.version('OpenUSRN'),
        'postcodes': ordnance.version('CodePointOpen'),
    }
    totals = export.everything(db, out, about)
    summarise(about['month'], totals, strangers)


def summarise(month: str, totals: dict, strangers: list):
    lines = [f'### Up to {month}', '', *(f'- {name}: {total:,}' for name, total in totals.items())]
    if strangers:
        lines += ['', 'Codes missing from `companies.yml`:', '']
        lines += [f'- {code}: {name}' for code, name in strangers]
    with open(os.environ.get('GITHUB_STEP_SUMMARY', os.devnull), 'a') as summary:
        print(*lines, sep='\n', file=summary)
    print(*lines, sep='\n')


def main():
    sentry_sdk.init(os.environ.get('SENTRY_DSN'), send_default_pii=False)
    parser = argparse.ArgumentParser(prog='dug')
    commands = parser.add_subparsers(dest='command', required=True)
    fetching = commands.add_parser('fetch', help=fetch.__doc__)
    fetching.add_argument('--year')
    building = commands.add_parser('build', help=assemble.__doc__)
    building.add_argument('--out', type=Path, default=Path('out'))
    options = parser.parse_args()
    if options.command == 'fetch':
        fetch(options.year)
    else:
        assemble(options.out)
    return 0


if __name__ == '__main__':
    sys.exit(main())
