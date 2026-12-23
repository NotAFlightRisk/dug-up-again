-- What a street's page shows, one row a street. Dates are days since 1 July 2020
create or replace macro day_number(day) as day - date '2020-07-01';

create or replace view pages as
with flagged as (
  select permit, max(because) filter (flag = 'back') as back, max(because) filter (flag = 'after') as after
  from flags
  group by permit
), listed as (
  select
    w.usrn,
    list(json_array(
      w.permit, w.recorded, if(w.firm in (select firm from firm_counts), w.firm, null), w.type, w.kind, w.category, w.activity, w.surface, w.traffic,
      day_number(w.started), day_number(w.ended), day_number(w.planned_start), day_number(w.planned_end),
      w.allowed, coalesce(w.longer, false)::int, coalesce(w.late, false)::int, f.back, f.after,
      st_x(st_pointonsurface(w.geom))::int, st_y(st_pointonsurface(w.geom))::int
    ) order by w.started, w.permit) as works
  from works w
  left join flagged f using (permit)
  group by w.usrn
), banned_days as (
  select usrn, list(json_array(day_number(since), day_number(until), extent, surface) order by since, restriction) as bans
  from bans
  group by usrn
), joined as (
  select x.usrn, list(json_array(o.usrn, o.name, o.place, o.slug, o.works, x.apart) order by o.works desc, o.usrn) as sections
  from sections x
  join streets o on o.usrn = x.other
  group by x.usrn
)
select
  s.usrn % 64 as shard, s.usrn, s.name, s.place, s.slug,
  [c.name, c.slug] as council,
  round(s.metres)::int as metres,
  st_astext(st_reduceprecision(st_simplify(st_linemerge(s.geom), greatest(s.metres / 400, 0.5)), 1)) as line,
  s.works as openings,
  l.works, b.bans, j.sections
from streets s
join listed l using (usrn)
left join councils c using (council)
left join banned_days b using (usrn)
left join joined j using (usrn);
