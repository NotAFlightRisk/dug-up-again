import { mount } from 'svelte';
import '../app.css';
import Search from '../lib/components/Search.svelte';
import { monthName } from '../lib/format.ts';
import { loadPlausible, track } from '../lib/plausible.ts';
import { catchErrors } from '../lib/report.ts';
import '../lib/street/StreetPage.svelte';
import { pickable } from './pick.ts';
import { save } from './save.ts';
import { sayIfUsual } from './usual.ts';

catchErrors();
loadPlausible();

const find = <T extends HTMLElement>(name: string) => document.querySelector<T>(`[data-${name}]`)!;

const search = find('search');
search.replaceChildren();
mount(Search, { target: search });

const said = find('headline').querySelector('span')!;
said.textContent = said.textContent!.replace(/(\d) (k?m) /, '$1\xa0$2 ');

const hint = document.createElement('p');
hint.textContent = `Tap a bar to see what it was. This goes up to the end of ${monthName(import.meta.env.MONTH)}, and works that are still going get added once they've finished.`;
find('picked').before(hint);

pickable(find('board'), find('picked'));
sayIfUsual(find('usual'));

const copy = find<HTMLButtonElement>('copy');
copy.hidden = !navigator.clipboard;
copy.onclick = async () => {
  await navigator.clipboard.writeText(location.href.split('#')[0]);
  copy.textContent = 'Copied';
  track('Copy link');
};

const picture = find<HTMLButtonElement>('save');
picture.hidden = false;
picture.onclick = async () => {
  picture.disabled = true;
  await save().finally(() => (picture.disabled = false));
  track('Save image');
};
