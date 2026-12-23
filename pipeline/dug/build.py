"""Work out every page's numbers from the extracts."""

import datetime as dt
import re
from pathlib import Path

import holidays
import yaml

from dug import names

HERE = Path(__file__).parent


def load(name):
    return yaml.safe_load((HERE / f'{name}.yml').read_text()) or {}


def run(db, *steps):
    for step in steps:
        db.execute((HERE / 'sql' / f'{step}.sql').read_text())


def fill(db, table, columns, rows):
    db.execute(f'create or replace table {table} ({columns})')
    if rows:
        db.executemany(f'insert into {table} values ({", ".join("?" * len(rows[0]))})', rows)


def same(recorded, name):
    a, b = (names.slug(n).replace('-', '') for n in (recorded, name))
    return a.startswith(b) or b.startswith(a)


def name_everyone(db):
    """Give every code its current name and type, and every recorded name a tidy one."""
    firms = {
        str(code): (name, kind)
        for kind, codes in load('companies').items()
        for code, name in codes.items()
    }
    councils = load('councils')
    moved = {str(was): str(now) for was, now in councils['moved'].items()}
    fill(db, 'moved_councils', 'was varchar, now varchar', list(moved.items()))
    fill(
        db,
        'suppressed',
        'work varchar, hide varchar[]',
        [(w, h) for w, h in load('suppress').items()],
    )

    fixed = {str(code): name for code, name in councils['names'].items()}
    official = db.execute(
        'select council, arg_max(council_name, event_time) from stops group by 1'
    ).fetchall()
    fill(
        db,
        'councils',
        'council varchar, name varchar, slug varchar, official varchar',
        [
            (
                code,
                (name := fixed.get(code) or names.council(full)),
                names.slug(name),
                names.tidy(full),
            )
            for code, full in official
            if code not in firms and code not in moved
        ],
    )

    seen = db.execute(
        'select company, company_name, max(event_time) from stops group by all order by 1, 3 desc'
    ).fetchall()
    known = {code for (code,) in db.execute('select council from councils').fetchall()} | set(moved)
    latest, recorded = {}, []
    for code, full, _ in seen:
        tidy = names.company(full)
        latest.setdefault(code, tidy)
        name = firms.get(code, (names.council(full) if code in known else tidy,))[0]
        recorded.append((code, full, name if tidy == latest[code] or same(tidy, name) else tidy))
    fill(db, 'recorded_names', 'company varchar, company_name varchar, display varchar', recorded)

    strangers = [
        (code, name) for code, name in latest.items() if code not in firms and code not in known
    ]
    fill(
        db,
        'firms',
        'company varchar, name varchar, type varchar',
        [(code, *firm) for code, firm in firms.items()]
        + [(code, name, 'other') for code, name in strangers]
        + [(code, names.council(latest[code]), 'roads') for code in latest if code in known],
    )
    return strangers


def name_districts(db, codelist):
    """OS's codes for boroughs and districts, minus the legal bits of their names."""
    found = []
    for sheet in ('LBO', 'DIS', 'MTD', 'UTA'):
        found += db.execute(
            f"select A1, B1 from read_xlsx(?, sheet = '{sheet}', header = false)", [codelist]
        ).fetchall()
    legal = re.compile(
        r' (London Boro|District|\(B\))|^City and County of the |^City of (?!London)'
    )
    fill(
        db,
        'districts',
        'name varchar, code varchar',
        [(legal.sub('', name), code) for name, code in found],
    )


def places(db, open_usrn, code_point):
    db.execute('set variable open_usrn = ?', [str(open_usrn)])
    db.execute('set variable code_point = ?', [f'{code_point}/Data/CSV/*.csv'])
    db.create_function('tidy', names.tidy, ['varchar'], 'varchar')
    db.create_function('slug', names.slug, ['varchar'], 'varchar')
    name_districts(db, f'{code_point}/Doc/Codelist.xlsx')
    run(db, 'streets', 'tables')


def works(db, permits, restrictions):
    days = holidays.country_holidays(
        'GB', subdiv='ENG', years=range(2010, dt.date.today().year + 2)
    )
    db.execute('set variable permits = ?', [permits])
    db.execute('set variable restrictions = ?', [restrictions])
    db.execute('set variable holidays = ?::date[]', [sorted(days)])
    run(db, 'stops')
    strangers = name_everyone(db)
    run(db, 'works', 'flags', 'bans')
    return strangers
