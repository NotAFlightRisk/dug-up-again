type Steps = number[];
type Usual = { here: Steps; england: Steps };

/** How many out of a hundred streets a figure beats */
export const beats = (steps: Steps, figure: number) => steps.filter((step) => step < figure).length;

export function compare({ here, england }: Usual, figure: number, council: string) {
  const [local, wide] = [beats(here, figure), beats(england, figure)];
  const says = (share: number) =>
    share >= 50 ? `busier than ${share}%` : `quieter than ${100 - share}%`;
  const same = local >= 50 === wide >= 50;
  const rest = same ? `and ${says(wide).split(' ').at(-1)}` : `but ${says(wide)}`;
  return `${says(local)} of streets in ${council}, ${rest} in England.`;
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
