const DAY = 86_400_000;
const FIRST = Date.UTC(2020, 6, 1);
const long = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});
const whole = new Intl.NumberFormat('en-GB');

export const number = (value: number) => whole.format(value);
export const percent = (part: number, all: number) =>
  all ? `${((part / all) * 100).toFixed(1)}%` : '-';
export const count = (value: number, one: string, many = `${one}s`) =>
  `${number(value)} ${value === 1 ? one : many}`;

export const date = (day: number) => new Date(FIRST + day * DAY);
export const iso = (day: number) => date(day).toISOString().slice(0, 10);
export const dayOf = (year: number, month = 0) => (Date.UTC(year, month, 1) - FIRST) / DAY;
export const said = (day: number) => long.format(date(day));

/** "3 to 6 Mar 2024", without saying the month or year twice */
export function span(from: number, to: number) {
  if (from === to) return said(from);
  const [day, month, year] = said(from).split(' ');
  const [, endMonth, endYear] = said(to).split(' ');
  const start = year !== endYear ? said(from) : month !== endMonth ? `${day} ${month}` : day;
  return `${start} to ${said(to)}`;
}

/** The end of the data, like "November 2026" */
export const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });

/** How many days the timeline covers, up to the end of the data's last month */
export function daysTo(month: string) {
  const [year, number] = month.split('-').map(Number);
  return dayOf(year, number);
}

export const length = (metres: number) =>
  metres < 1000 ? `${number(metres)} m` : `${(metres / 1000).toFixed(1)} km`;

/** "in Kent", or "run by National Highways" for the two that aren't a place */
export const within = (council: string) =>
  `${/^(National Highways|Transport for London)$/.test(council) ? 'run by' : 'in'} ${council}`;

/** Capital first letter, for the values Street Manager spells in snake case */
export const words = (value: string) => {
  const plain = value.replaceAll('_', ' ').toLowerCase();
  return plain[0].toUpperCase() + plain.slice(1);
};

export const slug = (name: string) =>
  name
    .toLowerCase()
    .replaceAll("'", '')
    .replaceAll('&', 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const streetPath = (usrn: number, name: string, place: string) =>
  `/street/${usrn}/${slug(`${name} ${place}`)}`;
