import { count, length, number, words } from '../format.ts';
import type { Category, Kind, RawStreet } from '../types.ts';

export type Work = {
  id: string;
  permit: string;
  recorded: string;
  /** Nobody's here unless they've got a page of their own */
  firm: string | null;
  type: string;
  kind: Kind;
  /** A follow-up or some other visit that isn't counted */
  extra: boolean;
  category: Category;
  what: string;
  where: string;
  from: number;
  to: number;
  took: number;
  planned: [from: number, to: number] | null;
  allowed: number | null;
  longer: boolean;
  late: boolean;
  back: Work | null;
  after: Work | null;
  /** Where it is on the drawing of the street */
  at: [across: number, down: number] | null;
};

export type Row = { name: string; type: string; works: Work[]; openings: number };
export type Drawing = { width: number; height: number; path: string };
export type Street = Omit<RawStreet, 'works'> & {
  works: Work[];
  rows: Row[];
  drawing: Drawing | null;
};

const ACTIVITIES: Record<string, string> = {
  'Utility repair and maintenance works': 'Repair and maintenance',
  'Highway repair and maintenance works': 'Road repair and maintenance',
  'Highway improvement works': 'Road improvement',
  'Utility asset works': 'Pipes, cables and kit',
  'New service connection': 'New connection',
  'Disconnection or alteration of supply': 'Supply disconnected or altered',
  'Optional permit (no fee) e.g. for traffic management etc': 'Traffic management'
};

const TRAFFIC: Record<string, string> = {
  road_closure: 'road closed',
  two_way_signals: 'two-way lights',
  multi_way_signals: 'multi-way lights',
  stop_go_boards: 'stop/go boards',
  lane_closure: 'lane closed',
  some_carriageway_incursion: 'partly in the road',
  no_carriageway_incursion: 'road kept clear'
};

const immediate = (category: Category) => category === 'emergency' || category === 'urgent';

const SIZE = 1000;
const EDGE = 60;

/** Turns the street's line into something to draw, and its works' positions with it */
function draw(line: string | null) {
  const parts = (line ?? '')
    .split(/\), ?\(/)
    .map((part) => [...part.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]))
    .filter((part) => part.length > 1);
  if (!parts.length) return { drawing: null, place: () => null };
  const xs = parts.flat().map(([x]) => x);
  const ys = parts.flat().map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.max(...ys)];
  const [across, down] = [Math.max(...xs) - left, top - Math.min(...ys)];
  const scale = (SIZE - EDGE * 2) / Math.max(across, down, 1);
  const [width, height] = [across, down].map((side) =>
    Math.max(Math.round(side * scale + EDGE * 2), 220)
  );
  // north is up, so y runs the other way
  const point = (x: number, y: number) =>
    [Math.round((x - left) * scale + EDGE), Math.round((top - y) * scale + EDGE)] as [
      number,
      number
    ];
  const path = parts
    .map((part) => `M${part.map(([x, y]) => point(x, y).join(' ')).join('L')}`)
    .join('');
  // a few works sit nowhere near the street they're filed under
  const place = (x: number | null, y: number | null) => {
    if (x === null || y === null) return null;
    const at = point(x, y);
    return at[0] >= 0 && at[1] >= 0 && at[0] <= width && at[1] <= height ? at : null;
  };
  return { drawing: { width, height, path }, place };
}

export function read(raw: RawStreet): Street {
  const { drawing, place } = draw(raw.line);
  const works = raw.works.map(
    ([permit, recorded, firm, type, kind, category, activity, surface, traffic, ...rest], i) => {
      const [from, to, plannedFrom, plannedTo, allowed, longer, late, , , x, y] = rest;
      const control = traffic && (TRAFFIC[traffic] ?? words(traffic).toLowerCase());
      return {
        id: `w${i + 1}`,
        permit,
        recorded,
        firm,
        type: kind === 'road' ? 'road' : type,
        kind,
        extra: kind === 'follow_up' || kind === 'other',
        category,
        what: ACTIVITIES[activity] ?? activity,
        where: [surface && words(surface), control].filter(Boolean).join(', '),
        from,
        to,
        took: to - from + 1,
        planned:
          immediate(category) || plannedFrom === null || plannedTo === null
            ? null
            : [plannedFrom, plannedTo],
        allowed,
        longer: Boolean(longer),
        late: Boolean(late),
        back: null,
        after: null,
        at: place(x, y)
      } as Work;
    }
  );
  const byPermit = new Map(works.map((work) => [work.permit, work]));
  raw.works.forEach((fields, i) => {
    works[i].back = byPermit.get(fields[16] ?? '') ?? null;
    works[i].after = byPermit.get(fields[17] ?? '') ?? null;
  });
  return { ...raw, works, rows: group(works), drawing };
}

/** A row for each name a company went by, busiest first, with the council's own at the bottom */
function group(works: Work[]): Row[] {
  const rows = new Map<string, Row>();
  const opened = new Set<string>();
  for (const work of works) {
    const row = rows.get(work.recorded) ?? {
      name: work.recorded,
      type: work.type,
      works: [],
      openings: 0
    };
    rows.set(work.recorded, row);
    row.works.push(work);
    // a work can run over several permits, which only count as one
    const reference = work.permit.replace(/-\d+$/, '');
    if (work.kind === 'opening' && !opened.has(reference)) row.openings += 1;
    if (work.kind === 'opening') opened.add(reference);
  }
  return [...rows.values()].sort(
    (a, b) =>
      Number(a.type === 'road') - Number(b.type === 'road') ||
      b.openings - a.openings ||
      b.works.length - a.works.length
  );
}

/** The number up top, and the rest of the sentence that goes with it */
export function headline({ openings, metres, rows }: Street) {
  const on = metres ? ` on ${length(metres)}` : '';
  const start = `utility ${openings === 1 ? 'work' : 'works'}${on} since July 2020`;
  const [top] = rows;
  const council = rows.filter((row) => row.type === 'road').flatMap((row) => row.works).length;
  const who =
    openings === 0
      ? council
        ? `, and ${count(council, 'job', 'jobs')} on the road itself`
        : ', just follow-up visits'
      : openings === 1
        ? `, by ${top.name}`
        : top.openings === openings
          ? `, all of them ${top.name}`
          : `, ${number(top.openings)} of them ${top.name}`;
  return { tally: number(openings), rest: `${start}${who}.` };
}
