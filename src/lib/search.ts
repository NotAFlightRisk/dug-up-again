import { live } from './live.ts';

export type Hit = { usrn: number; name: string; place: string; council: string; works: number };
export type Found = { hits: Hit[]; far?: boolean; problem?: string };
type Entry = [usrn: number, name: string, place: string, council: number, works: number];
type Index = { councils: string[]; starts: string[] };
type District = {
  streets: [usrn: number, name: string, place: string, works: number][];
  near: Record<string, number[]>;
  far: string[];
};

const POSTCODE = /^([a-z]{1,2}\d[a-z\d]?) ?(\d[a-z]{2})$/i;
const MOST_FILES = 5;

/** The same squashing the pipeline sorted the names by */
export const normalise = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\p{M}\p{Pf}']/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** How many of the files start before a name */
export function before(starts: string[], name: string) {
  let [low, high] = [0, starts.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (starts[middle] < name) low = middle + 1;
    else high = middle;
  }
  return low;
}

async function starting(prefix: string) {
  const { starts, councils } = await live<Index>('search/index');
  const first = Math.max(before(starts, prefix) - 1, 0);
  const last = Math.min(before(starts, `${prefix}~`), first + MOST_FILES);
  const wanted = Array.from({ length: Math.max(last - first, 1) }, (_, i) => first + i);
  const entries = await Promise.all(wanted.map((i) => live<Entry[]>(`search/${i}`)));
  return entries
    .flat()
    .map(([usrn, name, place, council, works]) => ({
      hit: { usrn, name, place, council: councils[council], works },
      key: normalise(`${name} ${place}`),
      name: normalise(name),
      where: normalise(`${place} ${councils[council]}`)
    }))
    .filter((entry) => entry.key.startsWith(prefix));
}

async function byName(query: string): Promise<Found> {
  const words = normalise(query).split(' ');
  // "high street kent" has no such street, so try fewer words as the name and the rest as the place
  for (let taken = words.length; taken > 0; taken--) {
    const name = words.slice(0, taken).join(' ');
    const rest = words.slice(taken);
    const hits = (await starting(name))
      .filter(({ where }) => rest.every((word) => where.split(' ').some((w) => w.startsWith(word))))
      .sort(
        (a, b) => Number(b.name === name) - Number(a.name === name) || b.hit.works - a.hit.works
      )
      .map(({ hit }) => hit);
    if (hits.length) return { hits };
  }
  return { hits: [], problem: 'No street by that name has any works on record.' };
}

async function byPostcode(district: string, rest: string): Promise<Found> {
  const file = await live<District>(`postcode/${district}`).catch(() => null);
  const near = file?.near[rest];
  if (!near)
    return {
      hits: [],
      problem: 'There are no streets on record near that postcode. This only covers England.'
    };
  const hits = near.map((i) => {
    const [usrn, name, place, works] = file.streets[i];
    return { usrn, name, place, council: '', works };
  });
  return { hits, far: file.far.includes(rest) };
}

export function find(query: string): Promise<Found> {
  const postcode = query.trim().match(POSTCODE);
  return postcode
    ? byPostcode(postcode[1].toUpperCase(), postcode[2].toUpperCase())
    : byName(query);
}
