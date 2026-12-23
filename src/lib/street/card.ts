import type { Category, CouncilPage } from '../types.ts';
import { count, length, number } from '../format.ts';

type Bar = { from: number; days: number; category: Category; hollow: boolean };
export type CardRow = { name: string; type: string; tally: number; bars: Bar[] };
export type Card = {
  name: string;
  under: string;
  tally: string;
  rest: string;
  rows: CardRow[];
  days: number;
};

export const WIDTH = 1200;
export const HEIGHT = 630;
const EDGE = 60;
const LABEL = 250;
const MOST_ROWS = 4;
const ROW = 44;
const YEAR = 365.25;

/** The colours from app.css, which a picture can't read */
const INK = '#15181b';
const MUTED = '#545c63';
const RULE = '#d3d9dc';
const TYPES: Record<string, string> = {
  water: '#1d5c87',
  gas: '#8f5c00',
  power: '#684a91',
  telecoms: '#28734a',
  other: '#6a5a4c',
  road: '#687076'
};
const HEIGHTS: Record<Category, number> = {
  emergency: 0.86,
  urgent: 0.86,
  major: 0.62,
  standard: 0.46,
  minor: 0.32
};

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

/** Splits a sentence into lines of about this many letters */
function wrap(text: string, letters: number) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (longer.length > letters) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

const cut = (text: string, letters: number) =>
  text.length > letters ? `${text.slice(0, letters - 1).trimEnd()}...` : text;

/** How wide the nameplate's letters are, in ems. Any that aren't here are about 0.59 */
const WIDTHS: [letters: string, ems: number][] = [
  [' ', 0.15],
  ["I'.,-/", 0.27],
  ['()', 0.36],
  ['EFJLSTZ0123456789', 0.51],
  ['MW', 0.77]
];
const ems = (text: string) =>
  [...text]
    .map((letter) => WIDTHS.find(([letters]) => letters.includes(letter))?.[1] ?? 0.59)
    .reduce((sum, width) => sum + width, 0);

/** The nameplate, the count and the foot that every card has, around whatever's drawn in the middle */
export function frame(
  { name, under, tally, rest }: Omit<Card, 'rows' | 'days'>,
  middle: string,
  font = ''
) {
  const named = wrap(name.toUpperCase(), 50);
  const longest = Math.max(...named.map(ems));
  const most = WIDTH - EDGE * 2;
  const size = Math.min(named.length > 1 ? 38 : 66, (most - 56) / longest);
  const plate = Math.max(longest * size, under.length * 13) + 56;
  const plated = named
    .map(
      (line, i) =>
        `<text x="${EDGE + 28}" y="${118 - (named.length - 1 - i) * 38}">${escape(line)}</text>`
    )
    .join('');
  const wide = ems(tally) * 152 + 30;
  const lines = wrap(rest, Math.floor((most - wide) / 17.5));
  const text = lines
    .map(
      (line, i) =>
        `<text x="${(EDGE + wide).toFixed()}" y="${284 - (lines.length - 1) * 21 + i * 42}">${escape(line)}</text>`
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" font-family="Archivo" fill="${INK}">${font && `<style>@font-face{font-family:Archivo;src:url(${font});font-weight:100 900;font-stretch:62% 125%}</style>`}<rect width="100%" height="100%" fill="#fff"/><rect x="${EDGE}" y="44" width="${Math.min(plate, most).toFixed()}" height="128" rx="10" fill="none" stroke="${INK}" stroke-width="5"/><g font-size="${size.toFixed(1)}" font-weight="700" font-stretch="condensed">${plated}</g><text x="${EDGE + 28}" y="154" font-size="25" font-weight="500">${escape(under)}</text><text x="${EDGE - 5}" y="322" font-size="152" font-weight="700" font-stretch="condensed">${tally}</text><g font-size="35" font-weight="500">${text}</g>${middle}<text x="${WIDTH - EDGE}" y="${HEIGHT - 26}" font-size="24" font-weight="700" text-anchor="end">dugup.peng.ly</text></svg>`;
}

/** A council's card, with its busiest streets for their length */
export function councilCard({ name, official, totals, streets }: CouncilPage) {
  const [[everywhere, works]] = totals.all.all;
  const top = (streets.all?.all ?? []).slice(0, MOST_ROWS);
  const most = Math.max(...top.map(([, , , , metres, dug]) => dug / metres));
  const from = 510;
  const middle = top
    .map(([, street, , , metres, dug], i) => {
      const y = 384 + i * ROW;
      const width = (dug / metres / most) * 330;
      return `<text x="${EDGE}" y="${y + 29}" font-weight="700">${escape(cut(street, 34))}</text><rect x="${from}" y="${y + 5}" width="${width.toFixed()}" height="${ROW - 12}"/><text x="${from + width + 14}" y="${y + 29}">${dug} on ${length(metres)}</text>`;
    })
    .join('');
  return frame(
    {
      name,
      under: official,
      tally: number(works),
      rest: `utility works on ${count(everywhere, 'street')} since July 2020. These are the busiest for their length.`
    },
    `<g font-size="23">${middle}</g><path d="M${EDGE} 376H${WIDTH - EDGE}" stroke="${INK}" stroke-width="3"/>`
  );
}

/** A street's own card, with its busiest companies on the timeline */
export function card({ rows, days, ...head }: Card, font?: string) {
  const track = WIDTH - EDGE * 2 - LABEL;
  const left = EDGE + LABEL;
  const at = (day: number) => left + (Math.max(day, 0) / days) * track;
  const top = 384;
  const shown = rows.slice(0, MOST_ROWS);
  const bottom = top + shown.length * ROW;
  const years = Array.from({ length: Math.floor((days + 181) / YEAR) }, (_, i) => {
    const x = at(184 + i * YEAR).toFixed(1);
    return `<path d="M${x} ${top - 26}V${bottom}" stroke="${RULE}" stroke-width="2"/><text x="${+x + 7}" y="${top - 9}">${2021 + i}</text>`;
  }).join('');
  const board = shown
    .map(({ name, type, tally, bars }, i) => {
      const y = top + i * ROW;
      const drawn = bars
        .map(({ from, days: long, category, hollow }) => {
          const width = Math.max((long / days) * track, 3).toFixed(1);
          const tall = HEIGHTS[category] * (ROW - 4);
          const paint = hollow
            ? 'fill="none" stroke-width="1.5"'
            : `stroke="none" fill-opacity="${category === 'emergency' ? 1 : 0.8}"`;
          return `<rect x="${at(from).toFixed(1)}" y="${(y + ROW - 2 - tall).toFixed(1)}" width="${width}" height="${tall.toFixed(1)}" ${paint}/>`;
        })
        .join('');
      return `<g fill="${TYPES[type]}" stroke="${TYPES[type]}"><rect x="${EDGE}" y="${y}" width="${LABEL}" height="${ROW - 2}" stroke="none"/>${drawn}</g><g fill="#fff" font-weight="700"><text x="${EDGE + 14}" y="${y + 28}" font-size="20" font-stretch="condensed">${escape(cut(name, 21))}</text><text x="${left - 12}" y="${y + 29}" font-size="24" text-anchor="end">${tally}</text></g>`;
    })
    .join('');
  const more = rows.length - shown.length;
  const foot = more > 0 ? `and ${more} more` : '';
  return frame(
    head,
    `<g font-size="20" fill="${MUTED}">${years}</g>${board}<path d="M${EDGE} ${top - 1}H${WIDTH - EDGE}" stroke="${INK}" stroke-width="3"/><text x="${EDGE}" y="${HEIGHT - 26}" font-size="22" fill="${MUTED}">${foot}</text>`,
    font
  );
}
