-- Section 58 restrictions over the days they were really in force, minus any the council cancelled,
-- and the planned openings that started during one: same surface, within 50 m, and not a new
-- connection, since those are exempt

create or replace table bans as
select
  restriction,
  any_value(usrn) as usrn,
  arg_max(extent, event_time) as extent,
  lower(arg_max(surface, event_time)) as surface,
  st_geomfromtext(arg_max(shape, event_time)) as geom,
  greatest(arg_max(starts, event_time), (min(event_time) filter (status = 'in_force'))::date) as since,
  least(arg_max(ends, event_time), (max(event_time) filter (status in ('closed', 'cancelled')))::date) as until
from read_parquet(getvariable('restrictions'))
group by restriction
having count(*) filter (status = 'in_force') > 0
  and arg_max(status, event_time) != 'cancelled'
  and until > since;

create or replace table banned as
select w.council, year(w.started) as year, count(distinct w.work) as works
from works w
join bans b on b.usrn = w.usrn and w.started between b.since and b.until
where w.kind = 'opening' and not w.immediate and w.activity != 'New service connection'
  and (b.surface is null or list_has_any(split(lower(w.surface), ', '), split(b.surface, ', ')))
  and (b.extent = 'whole_road' or st_dwithin(w.geom, b.geom, 50))
group by all;
