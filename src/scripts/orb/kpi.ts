import type { Orb } from './orb';

// The KPIs start as soon as the orb is on its way to the middle and leave when the discs are this close, in screens to scroll until the impact.
const DEPARTED = 0.2;
const CLOSE = 0.46;

// Seconds: the first KPI follows the line and the bracket, then each KPI gives way to the next one in an endless loop.
const FIRST_DELAY = 0.12;
const STEP_SECONDS = 3.25;
const SWAP_SECONDS = 0.6;

export const bindKpi = (section: HTMLElement, orb: Orb) => {
  const kpi = section.querySelector('[data-kpi]');
  const gauge = kpi?.querySelector<HTMLElement>('[data-gauge]');
  if (!kpi || !gauge) return () => {};
  const figures = [...kpi.querySelectorAll('[data-figure]')];
  let time = orb.time;
  let shown = false;
  let clock = 0;
  let current = -1;

  const show = (next: number, last = -1) => {
    figures.forEach((figure, i) => {
      figure.toggleAttribute('data-in', i === next);
      figure.toggleAttribute('data-out', i === last);
    });
    kpi.toggleAttribute('data-swapping', last >= 0);
    current = next;
  };

  return () => {
    const step = Math.min(Math.max(orb.time - time, 0), 0.1);
    time = orb.time;
    const { middle, middleY, plunge, radius, tremor } = orb;
    const open = plunge.ahead > CLOSE;
    if (shown !== plunge.settled > DEPARTED) {
      shown = !shown;
      clock = 0;
      show(-1);
      kpi.toggleAttribute('data-shown', shown);
    }
    kpi.toggleAttribute('data-open', shown && open);
    if (plunge.settled <= 0) return;
    gauge.style.transform = `translate(${(middle - tremor.x + radius).toFixed(2)}px, ${(middleY - tremor.y).toFixed(2)}px)`;
    if (!shown || (!open && current >= 0)) return;
    clock += step;
    if (current < 0) {
      if (clock < FIRST_DELAY) return;
      clock = 0;
      show(0);
    } else if (clock >= STEP_SECONDS && figures.length > 1) {
      clock -= STEP_SECONDS;
      show((current + 1) % figures.length, current);
    } else if (clock >= SWAP_SECONDS && kpi.hasAttribute('data-swapping')) show(current);
  };
};
