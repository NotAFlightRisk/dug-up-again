"""One month of the archive, down to the few rows and columns the site needs, as Parquet."""

import tempfile
from pathlib import Path

import duckdb

from dug import archive

PERMIT = {
    'work_reference_number': 'work',
    'permit_reference_number': 'permit',
    'promoter_swa_code': 'company',
    'promoter_organisation': 'company_name',
    'highway_authority_swa_code': 'council',
    'highway_authority': 'council_name',
    'usrn': 'usrn',
    'street_name': 'street',
    'town': 'town',
    'area_name': 'area',
    'work_category_ref': 'category',
    'activity_type': 'activity',
    'works_location_type': 'surface',
    'traffic_management_type_ref': 'traffic',
    'works_location_coordinates': 'shape',
}
PERMIT_TIMES = (
    'proposed_start_date',
    'proposed_start_time',
    'proposed_end_date',
    'proposed_end_time',
    'actual_start_date_time',
    'actual_end_date_time',
)
RESTRICTION = {
    'section_58_reference_number': 'restriction',
    'section_58_status': 'status',
    'section_58_extent': 'extent',
    'section_58_location_type': 'surface',
    'section_58_coordinates': 'shape',
    'highway_authority_swa_code': 'council',
    'usrn': 'usrn',
}
RESTRICTION_TIMES = ('start_date', 'end_date')

# a permit's first grant, and its latest stop unless that was taken back
PERMITS = """
with latest as (
  select
    case event_type
      when 'PERMIT_GRANTED' then 'grant' when 'WORK_STOP' then 'stop' else 'reverted'
    end as kind,
    event_time, {fields},
    coalesce(proposed_start_time, proposed_start_date)::date as planned_start,
    coalesce(proposed_end_time, proposed_end_date)::date as planned_end,
    actual_start_date_time::date as started,
    actual_end_date_time::date as ended
  from events
  where event_type in ('PERMIT_GRANTED', 'WORK_STOP', 'WORK_STOP_REVERTED')
  qualify row_number() over (
    partition by permit, kind = 'grant'
    order by if(kind = 'grant', 1, -1) * epoch_us(event_time)
  ) = 1
)
select * from latest where kind != 'grant'
union all by name
select kind, event_time, permit, planned_start, planned_end from latest
where kind = 'grant' and category not like 'immediate%'
order by kind, usrn, permit
"""
RESTRICTIONS = """
select event_time, {fields}, start_date::date as starts, end_date::date as ends
from events
order by usrn, restriction, event_time
"""

KINDS = {
    'permit': (PERMIT, PERMIT_TIMES, PERMITS, ('_permit_granted_event_', '_work_stop_')),
    'section_58': (RESTRICTION, RESTRICTION_TIMES, RESTRICTIONS, ('_section_58_',)),
}
# what a stopped work can't do without
NEEDED = [
    'work',
    'permit',
    'company',
    'council',
    'usrn',
    'category',
    'activity',
    'started',
    'ended',
]


class Missing(Exception):
    """A field the site needs has gone from the archive"""


def month(db: duckdb.DuckDBPyConnection, kind: str, when: str, etag: str, target: str) -> int:
    """Writes a month's extract to the target, and says how many rows it has"""
    fields, times, query, names = KINDS[kind]
    with tempfile.TemporaryDirectory() as scratch:
        lines = Path(scratch) / 'events.ndjson'
        with lines.open('wb') as file:
            for raw in archive.events(kind, when, etag, lambda n: any(s in n for s in names)):
                file.write(raw.replace(b'\n', b' ') + b'\n')
        shape = ', '.join(
            [f'{name} varchar' for name in fields] + [f'{name} timestamptz' for name in times]
        )
        db.execute(
            f"""
            create or replace temp view events as
            select event_type, event_time, unnest(object_data)
            from read_ndjson('{lines}', columns = {{
              'event_type': 'varchar', 'event_time': 'timestamptz',
              'object_data': 'struct({shape})'
            }})
            """
        )
        renamed = ', '.join(tidy(name, short) for name, short in fields.items())
        db.execute(f'create or replace temp table extract as {query.format(fields=renamed)}')
    if kind == 'permit':
        check(db, when)
    db.execute(
        f"copy extract to '{target}' (format parquet, compression zstd, compression_level 12)"
    )
    return db.execute('select count(*) from extract').fetchone()[0]


def tidy(name: str, short: str) -> str:
    if short == 'usrn':
        return 'try_cast(usrn as bigint) as usrn'
    if short == 'shape':  # 10 cm is plenty
        return f"regexp_replace({name}, '(\\.\\d)\\d+', '\\1', 'g') as shape"
    return f"nullif(trim({name}), '') as {short}"


def check(db: duckdb.DuckDBPyConnection, when: str):
    counts = ', '.join(f'count({field})' for field in NEEDED)
    total, *found = db.execute(
        f"select count(*), {counts} from extract where kind = 'stop'"
    ).fetchone()
    gone = [f for f, n in zip(NEEDED, found, strict=True) if n < total * 0.98]
    if not total or gone:
        raise Missing(f'{when}: {total:,} stopped works, and these ran short: {gone}')
