import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { daysTo } from '../src/lib/format.ts';
import type { Meta } from '../src/lib/types.ts';
import { cloudflare, each, keysTo } from './bucket.ts';
import { built, publisher, type Options, type Totals } from './publisher.ts';

const folder = process.argv[2] ?? 'out';
const site = process.env.DUG_SITE ?? 'dug-up-again';
const store = process.env.DUG_MANIFESTS ?? 'dug-up-again-store';
const [siteKeys, storeKeys] = await Promise.all([keysTo(site), keysTo(store)]);
const options: Options = { site, store, siteKeys, storeKeys };
const meta: Meta = JSON.parse(readFileSync(`${folder}/data/meta.json`, 'utf8'));
const started = Date.now();

const add = (a: Totals, b: Totals): Totals => ({
  written: a.written + b.written,
  bytes: a.bytes + b.bytes,
  same: a.same + b.same,
  removed: a.removed + b.removed
});

async function streets() {
  const waiting = readdirSync(`${folder}/streets`).filter((name) => name.endsWith('.zst'));
  const all = waiting.length;
  let totals: Totals = { written: 0, bytes: 0, same: 0, removed: 0 };
  const hand = () =>
    new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL('./shard.ts', import.meta.url), {
        workerData: { folder, days: daysTo(meta.month), options }
      });
      const next = () => {
        const name = waiting.shift();
        if (name) worker.postMessage(name);
        else worker.terminate().then(() => resolve());
      };
      worker.on('error', reject);
      worker.on('message', (done: Totals) => {
        totals = add(totals, done);
        const minutes = ((Date.now() - started) / 60_000).toFixed(1);
        console.log(`${all - waiting.length}/${all} ${totals.written} written, ${minutes} min`);
        next();
      });
      next();
    });
  await Promise.all(Array.from({ length: availableParallelism() }, hand));
  return totals;
}

const cardFor = (name: string) =>
  name.startsWith('council/') && `card/${name.replace('.json', '.png')}`;

/** The files behind the search, the tables and everything else, with a picture for each council */
async function data() {
  const out = await publisher('data', options);
  const names = readdirSync(`${folder}/data`, { recursive: true, encoding: 'utf8' });
  await each(
    names.filter((name) => name.endsWith('.json')),
    64,
    (name) => {
      const body = readFileSync(`${folder}/data/${name}`);
      return out.ifNew(name, body, built.EDITION, async () => {
        await out.text(`data/${name}`, 'application/json', body);
        const card = cardFor(name);
        if (card) await out.picture(card, built.councilCard(JSON.parse(body.toString())));
      });
    }
  );
  await each(out.gone(), 8, async (name) => {
    await out.remove(`data/${name}`);
    const card = cardFor(name);
    if (card) await out.remove(card);
  });
  return out.finish(true);
}

const pages = await streets();
const files = await data();
if (process.env.CLOUDFLARE_ZONE_ID)
  await cloudflare(`/zones/${process.env.CLOUDFLARE_ZONE_ID}/purge_cache`, {
    hosts: ['dugup.peng.ly']
  }).catch((error) => console.warn(`Old pages will hang about for a day. ${error.message}`));

const line = (name: string, { written, bytes, same, removed }: Totals) =>
  `| ${name} | ${written} | ${same} | ${removed} | ${(bytes / 1e6).toFixed(1)} MB |\n`;
appendFileSync(
  process.env.GITHUB_STEP_SUMMARY ?? '/dev/stdout',
  `\n| | Written | Unchanged | Removed | Size |\n|---|---|---|---|---|\n${line('Streets', pages)}${line('Data', files)}`
);
