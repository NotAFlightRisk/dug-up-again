import type { Category } from '../lib/types.ts';
import { card, HEIGHT, WIDTH, type CardRow } from '../lib/street/card.ts';

const text = (selector: string, within: ParentNode = document) =>
  within.querySelector(selector)?.textContent?.trim() ?? '';
const style = (element: Element, name: string) =>
  Number(getComputedStyle(element).getPropertyValue(name));

/** Reads the timeline back off the page */
const rows = (): CardRow[] =>
  [...document.querySelectorAll('[data-board] [role="img"]')].map((track) => {
    const row = track.parentElement!;
    const [name, tally] = [...row.querySelectorAll('p span')].map((span) => span.textContent ?? '');
    return {
      name,
      tally: Number(tally),
      type: (track as HTMLElement).dataset.type!,
      bars: [...track.children].map((bar) => ({
        from: style(bar, '--s'),
        days: style(bar, '--n') || 1,
        category: bar.classList[0] as Category,
        hollow: bar.classList.contains('hollow')
      }))
    };
  });

const asUrl = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });

/** Draws the street's card and downloads it, the same one that links to it unfurl with */
export async function save() {
  // pictures can't use the page's font, so it has to go inside this one
  const font = await fetch('/fonts/archivo.woff2')
    .then((response) => response.blob())
    .then(asUrl);
  const name = text('h1');
  const drawing = card(
    {
      name,
      under: text('h1 + p'),
      tally: text('[data-headline] strong'),
      rest: text('[data-headline] span'),
      rows: rows(),
      days: style(document.documentElement, '--span')
    },
    font
  );
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(drawing)}`;
  await image.decode();
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
  canvas.getContext('2d')!.drawImage(image, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  const href = URL.createObjectURL(blob!);
  Object.assign(document.createElement('a'), { href, download: `${name}.png` }).click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
