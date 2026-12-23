-- Every street with works: its name, where it is, how long it is and what it joins on to

create or replace table lines as
select usrn, st_force2d(geometry)::geometry as geom
from st_read(getvariable('open_usrn'))
where usrn in (select usrn from works);

create or replace table postcodes as
select replace(column0, ' ', '') as postcode, column8 as district, st_point(column2, column3) as geom
from read_csv(getvariable('code_point'), header = false)
where column4 = 'E92000001' and column1 < 90;

-- the big road bodies cross boroughs, so their streets go by whichever district most of it's in
create or replace table boroughs as
select l.usrn, mode(d.name) as name
from lines l
join postcodes p on st_dwithin(p.geom, l.geom, 500)
join districts d on d.code = p.district
where l.usrn in (select usrn from works where council in ('11', '20'))
group by l.usrn;

create or replace table streets as
with named as (
  select
    usrn,
    arg_max(council, event_time) as council,
    arg_max(street, event_time) as street,
    tidy(arg_max(town, event_time)) as town,
    tidy(arg_max(area, event_time)) as area,
    count(distinct work) filter (kind = 'opening') as works
  from works
  group by usrn
), placed as (
  select
    n.usrn, n.council, n.works, l.geom,
    tidy(n.street) as called,
    case
      when n.council in ('11', '20') then coalesce(b.name, n.town, n.area)
      when n.council::int between 5000 and 5999 then c.name
      else coalesce(nullif(n.town, c.official), nullif(n.area, c.official), c.name)
    end as place,
    st_length(l.geom) as metres
  from named n
  left join councils c using (council)
  left join boroughs b using (usrn)
  left join lines l using (usrn)
)
select
  * rename (called as name),
  slug(called || ' ' || place) as slug,
  if(metres >= 200, works / metres * 1000, null) as density
from placed;

create or replace table sections as
with boxes as (
  select *, lower(name) as called, st_xmin(geom) as x0, st_xmax(geom) as x1, st_ymin(geom) as y0, st_ymax(geom) as y1
  from streets
  where geom is not null
)
select a.usrn, b.usrn as other, round(st_distance(a.geom, b.geom))::int as apart
from boxes a
join boxes b on a.called = b.called and a.usrn != b.usrn
where a.x0 - 50 <= b.x1 and b.x0 - 50 <= a.x1 and a.y0 - 50 <= b.y1 and b.y0 - 50 <= a.y1
  and st_dwithin(a.geom, b.geom, 50);

-- streets within 200 m of each postcode, or the nearest ten inside 1 km when there's nothing closer
create or replace table nearby as
select p.postcode, l.usrn, st_distance(p.geom, l.geom) as metres, false as far
from postcodes p
join lines l on st_dwithin(p.geom, l.geom, 200);

insert into nearby
select p.postcode, l.usrn, st_distance(p.geom, l.geom) as metres, true as far
from (select * from postcodes anti join nearby using (postcode)) p
join lines l on st_dwithin(p.geom, l.geom, 1000)
qualify row_number() over (partition by p.postcode order by metres) <= 10;
