"""Write out everything the site reads: a line per street, and JSON for the tables and search."""

import json
from collections import defaultdict
from itertools import groupby
from pathlib import Path

from dug import build, names

SHARDS = 64
SEARCH_SHARD = 800
SEARCH = """
select
  lower(strip_accents(s.name || ' ' || s.place)) as said,
  trim(regexp_replace(said, '[^a-z0-9]+', ' ', 'g')) as key,
  s.usrn, s.name, s.place, coalesce(c.name, ''), s.works
from streets s left join councils c using (council)
order by key, s.works desc, s.usrn
"""
POSTCODES = """
select n.postcode[:-4] as district, n.postcode[-3:] as rest, n.far, s.usrn, s.name, s.place, s.works
from nearby n join streets s using (usrn)
qualify row_number() over (partition by n.postcode, s.name order by n.metres, s.usrn) = 1
order by district, rest, n.metres, s.usrn
"""
STREET = "s.usrn, s.name, s.place, coalesce(c.slug, ''), round(s.metres)::int"
PLACED = 'join streets s using (usrn) left join councils c on c.council = s.council'
COUNTS = 'works, judged, longer, late'
TOTALS = """
select
  (select count(*) from openings) as works,
  (select count(*) from streets) as streets,
  (select count(distinct work) from works) as recorded,
  (select count(distinct work) from works where kind = 'follow_up') as followed,
  (select sum(works)::int from banned) as banned,
  (select count(*) from openings where judged) as judged,
  (select count(*) from openings where longer) as longer,
  (select count(*) from openings where late) as late
"""


def save(out, name, data):
    path = Path(out, f'{name}.json')
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))


def fold(found, depth):
    """Nest rows into dicts keyed by their first few columns."""
    if not depth:
        return [list(row) for row in found]
    folds = defaultdict(list)
    for key, *rest in found:
        folds[key].append(rest)
    return {key: fold(rest, depth - 1) for key, rest in folds.items()}


def folded(db, sql, depth):
    return fold(db.execute(sql).fetchall(), depth)


def streets(db, out):
    """A JSON line per street, spread over files by USRN."""
    out.mkdir(parents=True, exist_ok=True)
    build.run(db, 'pages')
    for shard in range(SHARDS):
        db.execute(
            f'copy (select * exclude (shard) from pages where shard = {shard} order by usrn) '
            f"to '{out}/{shard:02}.ndjson.zst' (format json, compression zstd)"
        )


def search(db, out):
    """Every street in name order, cut into files, with a list of where each file starts."""
    found = db.execute(SEARCH).fetchall()
    councils = sorted({row[5] for row in found})
    at = {name: i for i, name in enumerate(councils)}
    chunks = [found[i : i + SEARCH_SHARD] for i in range(0, len(found), SEARCH_SHARD)]
    for i, chunk in enumerate(chunks):
        save(out, f'search/{i}', [[u, n, p, at[c], w] for *_, u, n, p, c, w in chunk])
    save(out, 'search/index', {'councils': councils, 'starts': [chunk[0][1] for chunk in chunks]})


def postcodes(db, out):
    """A file per postcode district: its streets, and which are nearest to each postcode."""
    found = iter(db.execute(POSTCODES).fetchone, None)
    for district, group in groupby(found, key=lambda row: row[0]):
        listed, near, far = {}, defaultdict(list), set()
        for _, rest, is_far, *street in group:
            if len(near[rest]) < 20:
                near[rest].append(listed.setdefault(tuple(street), len(listed)))
            if is_far:
                far.add(rest)
        page = {'streets': list(listed), 'near': near, 'far': sorted(far)}
        save(out, f'postcode/{district}', page)


def normal(db, out):
    """How busy streets usually are, in a hundred steps, for their length and by the count."""
    steps = [i / 100 for i in range(1, 100)]
    pages = {}
    for name, figure in {'rate': 's.density', 'works': 's.works'}.items():
        cut = f'list_transform(quantile_cont({figure}, ?), lambda x: round(x, 1))'
        busy = (
            f'from streets s join councils c using (council) '
            f'where s.works > 0 and {figure} is not null'
        )
        ((england,),) = db.execute(f'select {cut} {busy}', [steps]).fetchall()
        for slug, here in db.execute(f'select c.slug, {cut} {busy} group by 1', [steps]).fetchall():
            pages.setdefault(slug, {})[name] = {'here': here, 'england': england}
    for slug, page in pages.items():
        save(out, f'normal/{slug}', page)


def council_pages(db, out, listed, companies, totals):
    streets = folded(
        db,
        f'select b.council, b.year, b.type, {STREET}, b.works from busiest b {PLACED} '
        "where b.year = 'all' or b.year >= '2020' order by b.rank",
        3,
    )
    banned = folded(db, 'select council, year, works from banned order by year', 1)
    split = build.load('councils')['successors']
    label = {code: [name, slug] for code, name, slug, _ in listed}
    for code, name, slug, official in listed:
        page = {
            'name': name,
            'official': official,
            'totals': totals.get(code, {}),
            'companies': companies.get(code, {}),
            'streets': streets.get(code, {}),
            'banned': banned.get(code, []),
            'next': [
                label[str(to)] for was, to_all in split.items() if str(was) == code for to in to_all
            ],
            'before': [label[str(was)] for was, to_all in split.items() if int(code) in to_all],
        }
        save(out, f'council/{slug}', page)


def company_pages(db, out, companies):
    years = "(year = 'all' or year >= '2020')"
    formerly = folded(
        db,
        'select distinct f.name, r.display from recorded_names r join firms f using (company) '
        'where r.display != f.name order by all',
        1,
    )
    whole = folded(
        db,
        f'select firm, year, {COUNTS} from firm_counts '
        f"where council = 'all' and {years} order by year",
        1,
    )
    councils = folded(
        db,
        f'select f.firm, f.year, c.name, c.slug, {COUNTS} from firm_counts f '
        f'join councils c using (council) where {years} order by works desc, c.name',
        2,
    )
    streets = folded(
        db,
        f'select f.firm, {STREET}, f.works from firm_streets f {PLACED} '
        'order by f.works desc, usrn',
        1,
    )
    for name, kind, *_ in companies['all']:
        page = {
            'name': name,
            'type': kind,
            'formerly': [was for (was,) in formerly.get(name, [])],
            'years': whole[name],
            'councils': councils.get(name, {}),
            'streets': streets[name],
        }
        save(out, f'company/{names.slug(name)}', page)


def tables(db, out):
    """The league tables, and a page of numbers for each council and company."""
    listed = db.execute(
        'select council, name, slug, official from councils order by name'
    ).fetchall()
    recent = "(year = 'all' or year >= '2020')"
    busiest = folded(
        db,
        f'select b.year, b.type, {STREET}, b.works from busiest b {PLACED} '
        "where b.council = 'all' and (b.year = 'all' or b.year >= '2020') order by b.rank",
        2,
    )
    companies = folded(
        db,
        f'select council, year, firm, type, {COUNTS} from firm_counts '
        f'where {recent} order by works desc, firm',
        2,
    )
    totals = folded(
        db, f'select council, year, type, streets, {COUNTS} from council_counts where {recent}', 3
    )
    councils = defaultdict(lambda: defaultdict(list))
    for code, name, slug, _ in listed:
        for year, types in totals.get(code, {}).items():
            for kind, (counts,) in types.items():
                councils[year][kind].append([name, slug, *counts])

    save(out, 'tables/streets', busiest)
    db.execute(
        f'copy (select * exclude (shard) from pages where usrn = {busiest["all"]["all"][0][0]}) '
        f"to '{out}/busiest.json' (format json)"
    )
    save(out, 'tables/companies', companies['all'])
    save(out, 'tables/councils', councils)
    council_pages(db, out, listed, companies, totals)
    company_pages(db, out, companies['all'])
    return {
        'years': sorted(year for year in busiest if year != 'all'),
        'councils': [[name, slug] for _, name, slug, _ in listed],
        'companies': sorted(
            [name, names.slug(name), kind] for name, kind, *_ in companies['all']['all']
        ),
    }


def everything(db, out, about):
    """The lot, with a meta.json for the numbers and dates that change every month."""
    data = Path(out, 'data')
    streets(db, Path(out, 'streets'))
    search(db, data)
    postcodes(db, data)
    normal(db, data)
    listed = tables(db, data)
    save(
        data,
        'sitemap',
        folded(db, 'select usrn, slug from streets where works >= 10 order by 1', 0),
    )
    found = db.execute(TOTALS)
    totals = dict(zip([column[0] for column in found.description], found.fetchone(), strict=True))
    save(data, 'meta', {**about, **totals, **listed})
    return totals
