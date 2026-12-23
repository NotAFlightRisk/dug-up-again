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

const latest = document.createElement('p');
latest.textContent = `This goes up to the end of ${monthName(import.meta.env.MONTH)}. Works that are still going get added once they've finished.`;
find('picked').before(latest);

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
