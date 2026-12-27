import type { Orb } from './orb';

// The line and the bracket open as soon as the orb is on its way to the middle.
const DEPARTED = 0.2;
// The KPIs share the drop equally. The last part of the drop, before the impact, stays free.
const FREE_SHARE = 0.1;
// The labels turn white when the light of the discs is behind them, in screens to scroll until the impact.
const BRIGHT = 0.6;

// Seconds: the first KPI follows the line and the bracket. Each change runs in its own time after the orb triggers it.
const FIRST_DELAY = 0.12;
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

  // The KPIs before the current one wait above, the ones after it wait below.
  const show = (next: number) => {
    const swapping = shown && current >= 0 && next >= 0 && next < figures.length;
    figures.forEach((figure, i) => {
      figure.toggleAttribute('data-in', i === next);
      figure.toggleAttribute('data-out', i < next);
    });
    kpi.toggleAttribute('data-swapping', swapping);
    clock = 0;
    current = next;
  };

  return () => {
    const step = Math.min(Math.max(orb.time - time, 0), 0.1);
    time = orb.time;
    const { middle, middleY, plunge, radius, tremor } = orb;
    const turn = Math.min(Math.floor((plunge.dropped / (1 - FREE_SHARE)) * figures.length), figures.length);
    if (shown !== plunge.settled > DEPARTED) {
      shown = !shown;
      show(-1);
      kpi.toggleAttribute('data-shown', shown);
    }
    kpi.toggleAttribute('data-bright', plunge.ahead < BRIGHT);
    kpi.toggleAttribute('data-open', shown && turn < figures.length);
    if (plunge.settled <= 0) return;
    gauge.style.transform = `translate(${(middle - tremor.x + radius).toFixed(2)}px, ${(middleY - tremor.y).toFixed(2)}px)`;
    clock += step;
    if (clock >= SWAP_SECONDS) kpi.removeAttribute('data-swapping');
    if (shown && turn !== current && (current >= 0 || clock >= FIRST_DELAY)) show(turn);
  };
};
