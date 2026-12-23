-- Openings that started within 30 m of where someone else had just finished: another company in the
-- 30 days before, or the council's own major or standard roadworks in the 28 days before

create or replace table flags as
with earlier as (
  select
    permit, usrn, firm, ended, geom, (ended - date '2000-01-01') // 31 as month,
    if(kind = 'opening', 'back', 'after') as flag, if(kind = 'opening', 30, 28) as days
  from works
  where kind = 'opening'
    or (company = council and category in ('major', 'standard') and activity in
      ('Highway repair and maintenance works', 'Highway improvement works', 'Works for road purposes'))
), later as (
  select permit, work, usrn, firm, started, geom, (started - date '2000-01-01') // 31 - unnest([0, 1]) as month
  from works
  where kind = 'opening'
)
select later.permit, earlier.flag, arg_max(earlier.permit, earlier.ended) as because
from later
join earlier on earlier.usrn = later.usrn and earlier.month = later.month
left join suppressed x on x.work = later.work
where earlier.firm is distinct from later.firm
  and later.started > earlier.ended
  and later.started <= earlier.ended + earlier.days
  and st_dwithin(earlier.geom, later.geom, 30)
  and not coalesce(list_contains(x.hide, earlier.flag), false)
group by all;
