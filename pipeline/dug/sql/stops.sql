-- One row per permit: its latest stop, unless that stop was reverted, and the dates it was first granted.
-- Some were filed months late, so anything that had finished before the records start is left out

create or replace table latest as
select permit, max(event_time) as stopped
from read_parquet(getvariable('permits'))
where kind != 'grant'
group by permit;

create or replace table stops as
select s.* exclude (kind, shape), st_geomfromtext(s.shape) as geom
from read_parquet(getvariable('permits')) s
semi join latest on s.permit = latest.permit and s.event_time = latest.stopped
where s.kind = 'stop' and s.started >= '2010-01-01' and s.ended >= greatest(s.started, date '2020-07-01');

create or replace table grants as
select permit, arg_min(planned_start, event_time) as first_start, arg_min(planned_end, event_time) as first_end
from read_parquet(getvariable('permits'))
where kind = 'grant'
group by permit;

drop table latest;
