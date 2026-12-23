import datetime as dt

import duckdb
import pytest

from dug import build, extract

WATER, GAS, COUNCIL = '9101', '9102', '5360'
THURSDAY = dt.date(2024, 6, 6)


def day(number):
    return THURSDAY + dt.timedelta(days=number)


def stop(work, company, started, ended, x=0, **more):
    """A work that's finished, on days counted from a Thursday"""
    return {
        'kind': 'stop',
        'event_time': dt.datetime(2024, 6, 6) + dt.timedelta(days=ended),
        'work': work,
        'permit': f'{work}-01',
        'company': company,
        'company_name': f'Company {company}',
        'council': COUNCIL,
        'council_name': 'London Borough of Hackney',
        'usrn': 1,
        'category': 'minor',
        'activity': 'Utility repair and maintenance works',
        'shape': f'POINT({530000 + x} 180000)',
        'planned_end': day(ended),
        'started': day(started),
        'ended': day(ended),
    } | more


def grant(work, start, end):
    return {
        'kind': 'grant',
        'event_time': dt.datetime(2024, 5, 1),
        'permit': f'{work}-01',
        'planned_start': day(start),
        'planned_end': day(end),
    }


def restriction(status, event, starts, ends):
    return {
        'event_time': dt.datetime(2024, 6, 6) + dt.timedelta(days=event),
        'restriction': 'R1',
        'status': status,
        'extent': 'whole_road',
        'usrn': 1,
        'starts': day(starts),
        'ends': day(ends),
    }


def table(db, name, fields, dates, rows, folder):
    text = ', '.join(f'{field} varchar' for field in fields if field != 'usrn')
    days = ', '.join(f'{field} date' for field in dates)
    db.execute(
        f'create table {name} (kind varchar, event_time timestamptz, usrn bigint, {text}, {days})'
    )
    for row in rows:
        db.execute(
            f'insert into {name} ({", ".join(row)}) values ({", ".join("?" * len(row))})',
            list(row.values()),
        )
    db.execute(f"copy {name} to '{folder}/{name}.parquet'")
    return [f'{folder}/{name}.parquet']


@pytest.fixture
def count(tmp_path):
    def run(permits, restrictions=()):
        db = duckdb.connect()
        db.execute('install spatial; load spatial')
        planned = ('planned_start', 'planned_end', 'started', 'ended')
        build.works(
            db,
            table(db, 'permits', extract.PERMIT.values(), planned, permits, tmp_path),
            table(
                db,
                'restrictions',
                extract.RESTRICTION.values(),
                ('starts', 'ends'),
                restrictions,
                tmp_path,
            ),
        )
        return lambda sql: db.execute(sql).fetchall()

    return run


def test_longer_means_more_working_days_not_just_a_weekend(count):
    ask = count(
        [
            grant('weekend', 0, 1),
            stop('weekend', WATER, 0, 3),
            grant('monday', 0, 1),
            stop('monday', GAS, 0, 4),
        ]
    )
    assert ask('select work, longer from openings order by work') == [
        ('monday', True),
        ('weekend', False),
    ]


def test_immediate_works_are_never_judged(count):
    ask = count([stop('burst', WATER, 0, 30, category='immediate_emergency', planned_end=day(1))])
    assert ask('select judged, longer, late from openings') == [(False, False, False)]


def test_a_work_counts_once_and_its_follow_ups_not_at_all(count):
    ask = count(
        [
            stop('job', WATER, 0, 1),
            stop('job', WATER, 5, 6, permit='job-02'),
            stop('job', WATER, 9, 9, permit='job-03', activity='Permanent reinstatement'),
        ]
    )
    assert ask('select count(*) from openings') == [(1,)]
    assert ask("select count(*) from works where kind = 'follow_up'") == [(1,)]


def test_a_work_that_outlives_its_council_counts_once_under_the_new_one(count):
    ask = count(
        [
            stop('job', WATER, 0, 1),
            stop('job', WATER, 5, 6, permit='job-02', council='5420', council_name='Haringey'),
        ]
    )
    assert ask('select work, council from openings') == [('job', '5420')]


def test_works_finished_before_the_records_start_are_left_out(count):
    before = (dt.date(2020, 6, 30) - THURSDAY).days
    ask = count(
        [stop('filed late', WATER, before, before), stop('just in', GAS, before, before + 1)]
    )
    assert ask('select work from openings') == [('just in',)]


def test_back_again_is_somebody_else_nearby_and_soon(count):
    ask = count(
        [
            stop('first', WATER, 0, 2),
            stop('same company', WATER, 5, 5),
            stop('too far', GAS, 6, 6, x=31),
            stop('back again', GAS, 32, 32),
            stop('too late', GAS, 36, 36),
        ]
    )
    assert ask('select work, flag from flags join works using (permit) order by started') == [
        ('back again', 'back')
    ]


def test_councils_get_their_own_flag_but_only_for_road_works(count):
    ask = count(
        [
            stop(
                'resurfacing',
                COUNCIL,
                0,
                5,
                category='major',
                activity='Highway improvement works',
            ),
            stop('too soon', WATER, 20, 20),
            stop('fine by then', GAS, 60, 60),
        ]
    )
    assert ask('select work, flag from flags join works using (permit)') == [('too soon', 'after')]


def test_only_restrictions_that_came_into_force_count(count):
    works = [
        stop('during', WATER, 10, 11),
        stop('connection', GAS, 10, 11, activity='New service connection'),
    ]
    proposed = restriction('proposed', -30, 0, 100)
    in_force = restriction('in_force', 0, 0, 100)
    cancelled = restriction('cancelled', 50, 0, 100)
    assert count(works, [proposed])('select * from banned') == []
    assert count(works, [proposed, in_force, cancelled])('select * from banned') == []
    assert count(works, [proposed, in_force])('select * from banned') == [(COUNCIL, 2024, 1)]
