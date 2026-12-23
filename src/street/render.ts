import { render } from 'svelte/server';
import { card, councilCard } from '../lib/street/card.ts';
import { headline, read, type Street } from '../lib/street/read.ts';
import StreetPage from '../lib/street/StreetPage.svelte';
import { CARD_AT } from '../lib/site.ts';

export { CARD_AT, councilCard, read };

/** Goes up whenever the markup changes, so that every stored page gets written again */
export const EDITION = 1;

/** The whole page for a street. Svelte's own markers go, as nothing wakes this up in the browser */
export function page(street: Street) {
  const { head, body } = render(StreetPage, { props: { street } });
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/street.css"><script type="module" src="/street.js"></script><meta name="theme-color" content="#ffffff"><meta name="fediverse:creator" content="@NotAFlightRisk@mastodon.social">${head}</head><body>${body}</body></html>`.replace(
    /<!--.*?-->/g,
    ''
  );
}

export const picture = (street: Street, days: number) =>
  card({
    name: street.name,
    under: street.place,
    ...headline(street),
    days,
    rows: street.rows.map(({ name, type, openings, works }) => ({
      name,
      type,
      tally: type === 'road' ? works.length : openings,
      bars: works.map((work) => ({
        from: work.from,
        days: work.took,
        category: work.category,
        hollow: work.extra
      }))
    }))
  });
