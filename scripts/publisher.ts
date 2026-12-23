import { hash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { open, type Keys } from './bucket.ts';

const BUILT = '../.street/render.js';
export const built: typeof import('../src/street/render.ts') = await import(BUILT);

const FONTS = ['medium', 'bold', 'bold-condensed'].map(
  (name) => new URL(`./fonts/archivo-${name}.ttf`, import.meta.url).pathname
);
const CACHE = 'public, max-age=3600, s-maxage=86400';

export type Options = { site: string; store: string; siteKeys: Keys; storeKeys: Keys };
export type Totals = { written: number; bytes: number; same: number; removed: number };
type Manifest = Record<string, string>;

/** Writes files to the site's bucket, but only the ones that aren't already there */
export async function publisher(name: string, { site, store, siteKeys, storeKeys }: Options) {
  const pages = open(site, siteKeys);
  const notes = open(store, storeKeys);
  const saved = await notes.read(`manifest/${name}.json.gz`);
  const before: Manifest = saved ? JSON.parse(gunzipSync(saved).toString()) : {};
  const after: Manifest = {};
  const totals: Totals = { written: 0, bytes: 0, same: 0, removed: 0 };

  async function put(key: string, body: Buffer, headers: Record<string, string>) {
    await pages.write(key, body, { 'Cache-Control': CACHE, ...headers });
    totals.written += 1;
    totals.bytes += body.length;
  }

  return {
    /** Whether something's changed since last time, going by the hash of what it's made from */
    async ifNew(id: string, source: Buffer, edition: number, write: () => Promise<unknown>) {
      const print = `${edition}.${hash('md5', source, 'base64url').slice(0, 11)}`;
      if (before[id] === print) totals.same += 1;
      else await write();
      after[id] = print;
    },
    text: (key: string, type: string, body: string | Buffer) =>
      put(key, gzipSync(body), { 'Content-Type': type, 'Content-Encoding': 'gzip' }),
    picture(key: string, drawing: string) {
      const font = { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Archivo' };
      const png = new Resvg(drawing, { font }).render().asPng();
      return put(key, png, { 'Content-Type': 'image/png' });
    },
    remove: pages.remove,
    /** What's no longer in the data, unless that's so much of it that the data must be broken */
    gone() {
      const [known, lost] = [
        Object.keys(before),
        Object.keys(before).filter((id) => !(id in after))
      ];
      if (lost.length > known.length / 10)
        throw new Error(`${name} is missing ${lost.length} of its ${known.length} files`);
      // blank, so that one which comes back gets written again
      for (const id of lost) before[id] = '';
      totals.removed = lost.length;
      return lost;
    },
    /** Saves how far it got. Until everything's done, whatever's left keeps its old entry */
    async finish(done: boolean) {
      const manifest = JSON.stringify(done ? after : { ...before, ...after });
      await notes.write(`manifest/${name}.json.gz`, gzipSync(manifest), {});
      return totals;
    }
  };
}
