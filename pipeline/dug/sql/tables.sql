-- Counts behind the league tables, for every mix of year and company type

create or replace table street_counts as
select usrn, coalesce(year::varchar, 'all') as year, coalesce(type, 'all') as type, count(*) as works
from openings
group by grouping sets ((usrn), (usrn, year), (usrn, type), (usrn, year, type));

create or replace table busiest as
select
  c.*, s.council, s.metres,
  row_number() over (partition by c.year, c.type order by c.works / s.metres desc, c.usrn) as england,
  row_number() over (partition by s.council, c.year, c.type order by c.works / s.metres desc, c.usrn) as here
from street_counts c
join streets s using (usrn)
where s.metres >= 200
qualify england <= 100 or here <= 50;

create or replace table firm_counts as
select
  coalesce(council, 'all') as council, firm, any_value(type) as type, coalesce(year::varchar, 'all') as year,
  count(*) as works,
  count(*) filter (judged) as judged,
  count(*) filter (longer) as longer,
  count(*) filter (late) as late
from openings
group by grouping sets ((firm), (firm, year), (council, firm), (council, firm, year));

create or replace table council_counts as
select
  council, coalesce(year::varchar, 'all') as year, coalesce(type, 'all') as type,
  count(*) as works,
  count(distinct usrn) as streets,
  count(*) filter (judged) as judged,
  count(*) filter (longer) as longer,
  count(*) filter (late) as late
from openings
group by grouping sets ((council), (council, year), (council, type), (council, year, type));

create or replace table firm_streets as
select firm, usrn, count(*) as works
from openings
group by firm, usrn
qualify row_number() over (partition by firm order by works desc, usrn) <= 50;
