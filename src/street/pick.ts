const LABELS = ['When', 'Who', 'What', 'Against the permit'];

/** How far a point is from a bar, which is nothing at all if it's on it */
function gap(bar: HTMLElement, x: number) {
  const { left, right } = bar.getBoundingClientRect();
  return Math.max(left - x, x - right, 0);
}

function entry(name: string, ...details: Node[]) {
  const group = document.createElement('div');
  const label = document.createElement('dt');
  const value = document.createElement('dd');
  label.textContent = name;
  value.append(...details);
  group.append(label, value);
  return group;
}

/** A small copy of the street with a ring round the spot */
function where(at: string) {
  const map = document.querySelector('[data-line]')!.cloneNode(true) as Element;
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  const [cx, cy] = at.split(' ');
  for (const [name, value] of Object.entries({ cx, cy, r: '34' })) ring.setAttribute(name, value);
  map.append(ring);
  return map;
}

/** Lets you tap anywhere along a row to open the nearest work under it, copied from its line in the table */
export function pickable(board: HTMLElement, panel: HTMLElement) {
  let chosen: HTMLElement | undefined;

  function choose(bar: HTMLElement) {
    chosen?.classList.remove('picked-bar');
    chosen = bar;
    bar.classList.add('picked-bar');
    const cells = [...document.getElementById(bar.dataset.w!)!.children];
    const list = document.createElement('dl');
    cells.forEach((cell, i) => {
      if (!cell.textContent?.trim()) return;
      list.append(entry(LABELS[i], ...cell.cloneNode(true).childNodes));
    });
    const steps = document.createElement('div');
    steps.className = 'steps';
    if (bar.dataset.at) list.append(entry('Where', where(bar.dataset.at)));
    steps.append(
      step(bar.previousElementSibling, 'Earlier'),
      step(bar.nextElementSibling, 'Later')
    );
    const row = bar.closest('.row')!;
    const { top } = row.getBoundingClientRect();
    row.append(panel);
    panel.hidden = false;
    panel.replaceChildren(list, steps);
    scrollBy(0, row.getBoundingClientRect().top - top);
    panel.scrollIntoView({ block: 'nearest' });
  }

  function step(bar: Element | null, label: string) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button';
    button.textContent = label;
    button.disabled = !bar;
    button.onclick = () => {
      choose(bar as HTMLElement);
      const usable = [...panel.querySelectorAll<HTMLElement>('button:enabled')];
      (usable.find((each) => each.textContent === label) ?? usable[0])?.focus();
    };
    return button;
  }

  board.addEventListener('click', (event) => {
    const track = (event.target as Element).closest('[role="img"]');
    if (!track) return;
    const bars = [...track.children] as HTMLElement[];
    choose(bars.reduce((a, b) => (gap(b, event.clientX) <= gap(a, event.clientX) ? b : a)));
  });
}
