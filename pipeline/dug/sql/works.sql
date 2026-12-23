-- What each permit was, who for, and how its length compares with the one first granted

create or replace table calendar as
select day, sum((isodow(day) < 6 and not list_contains(getvariable('holidays'), day))::int) over (order by day) as worked
from (select unnest(generate_series(date '2009-01-01', date '2050-01-01', interval 1 day))::date as day);

create or replace table works as
with sorted as (
  select
    s.* exclude (council, category),
    coalesce(m.now, s.council) as council,
    s.category like 'immediate%' as immediate,
    if(s.category in ('hs2_highway', 'paa'), 'major', replace(s.category, 'immediate_', '')) as category,
    f.name as firm,
    coalesce(f.type, 'other') as type,
    n.display as recorded,
    case
      when s.company = s.council or f.type = 'roads' then 'road'
      when s.activity in ('Utility repair and maintenance works', 'Utility asset works',
        'New service connection', 'Disconnection or alteration of supply', 'Section 50') then 'opening'
      when s.activity in ('Remedial works', 'Permanent reinstatement') then 'follow_up'
      else 'other'
    end as kind
  from stops s
  left join moved_councils m on m.was = s.council
  left join firms f using (company)
  left join recorded_names n using (company, company_name)
)
select
  s.*,
  s.ended - s.started + 1 as took,
  if(s.immediate, null, g.first_end - g.first_start + 1) as allowed,
  took > allowed and stopped.worked - began.worked > last.worked - first.worked
    and not coalesce(list_contains(x.hide, 'longer'), false) as longer,
  allowed is not null and s.ended > s.planned_end
    and not coalesce(list_contains(x.hide, 'late'), false) as late
from sorted s
left join grants g using (permit)
left join suppressed x using (work)
left join calendar began on began.day = s.started - 1
left join calendar stopped on stopped.day = s.ended
left join calendar first on first.day = g.first_start - 1
left join calendar last on last.day = g.first_end;

-- a work's permits count once, judged on the last one it stopped under
create or replace table openings as
select
  work, usrn, firm, type,
  arg_max(council, event_time) as council,
  year(min(started)) as year,
  arg_max(allowed is not null, event_time) as judged,
  coalesce(arg_max(longer, event_time), false) as longer,
  coalesce(arg_max(late, event_time), false) as late
from works
where kind = 'opening'
group by all;
