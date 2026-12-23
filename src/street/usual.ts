import { within } from '../lib/format.ts';

type Steps = number[];
type Usual = { here: Steps; england: Steps };

/** Which way most streets are from a figure, and how many in a hundred that is */
function rank(steps: Steps, figure: number) {
  const below = steps.filter((step) => step < figure).length;
  const above = steps.filter((step) => step > figure).length;
  const share = Math.max(below, above);
  return { way: share < 50 ? 'normal' : below > above ? 'busier' : 'quieter', share };
}

export function compare({ here, england }: Usual, figure: number, council: string) {
  const [local, wide] = [rank(here, figure), rank(england, figure)];
  const says = ({ way, share }: typeof local, where: string) =>
    way === 'normal'
      ? `about normal for ${where}`
      : `${way} than ${share}% of streets ${within(where)}`;
  if (local.way !== wide.way) return `${says(local, council)}, but ${says(wide, 'England')}.`;
  const rest = wide.way === 'normal' ? 'the rest of England' : `${wide.share}% in England`;
  return `${says(local, council)}, and ${rest}.`;
}

/** Fills in how a street compares, as the answer moves every month and the page doesn't */
export async function sayIfUsual(line: HTMLElement) {
  const { works, rate, council, name } = line.dataset;
  if (!council) return;
  const response = await fetch(`/data/normal/${council}.json`);
  if (!response.ok) return;
  const usual: { rate: Usual; works: Usual } = await response.json();
  // a short street only needs a couple of works to look busy for its length
  line.textContent = rate
    ? `For its length, that's ${compare(usual.rate, +rate, name!)}`
    : `That's ${compare(usual.works, +works!, name!)}`;
}
