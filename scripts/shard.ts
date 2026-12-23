import { readFileSync } from 'node:fs';
import { parentPort, workerData } from 'node:worker_threads';
import { zstdDecompressSync } from 'node:zlib';
import { each } from './bucket.ts';
import { built, publisher, type Options } from './publisher.ts';

const { CARD_AT, EDITION, page, picture, read } = built;
const AT_ONCE = 64;
const { folder, days, options } = workerData as { folder: string; days: number; options: Options };

function* lines(file: string) {
  const all = zstdDecompressSync(readFileSync(file));
  for (let from = 0, to; (to = all.indexOf(10, from)) >= 0; from = to + 1)
    yield all.subarray(from, to);
}

/** Publishes every street in one of the pipeline's files */
async function publish(name: string) {
  const out = await publisher(`streets/${name}`, options);
  let done = false;
  try {
    await each(lines(`${folder}/streets/${name}`), AT_ONCE, (line) => {
      const usrn = line.toString('latin1', line.indexOf(':') + 1, line.indexOf(','));
      return out.ifNew(usrn, line, EDITION, async () => {
        const street = read(JSON.parse(line.toString()));
        await out.text(`street/${usrn}`, 'text/html; charset=utf-8', page(street));
        if (street.openings >= CARD_AT)
          await out.picture(`card/street/${usrn}.png`, picture(street, days));
      });
    });
    await each(out.gone(), AT_ONCE, async (usrn) => {
      await out.remove(`street/${usrn}`);
      await out.remove(`card/street/${usrn}.png`);
    });
    done = true;
  } finally {
    parentPort!.postMessage(await out.finish(done));
  }
}

parentPort!.on('message', publish);
