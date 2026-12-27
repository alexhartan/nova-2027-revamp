import { sightOf, topOf } from '../discs';
import { smoothstep } from '../scene/math';
import type { Orb } from './orb';

// The line and the bracket open as soon as the orb is on its way to the middle. In screens after it leaves its dock.
const DEPARTED = 0.04;
// The KPIs fade out from the time the discs come into view until they are this near to the orb, in screen heights.
const CLEARANCE = 0.1;
// The labels turn white when the light of the discs is behind them, in screens to scroll until the impact.
const BRIGHT = 0.6;

// Seconds: the first KPI follows the line and the bracket. Each change runs in its own time after the orb triggers it.
const FIRST_DELAY = 0.12;
const SWAP_SECONDS = 0.6;

export const bindKpi = (section: HTMLElement, orb: Orb) => {
  const kpi = section.querySelector<HTMLElement>('[data-kpi]');
  const gauge = kpi?.querySelector<HTMLElement>('[data-gauge]');
  if (!kpi || !gauge) return () => {};
  const figures = [...kpi.querySelectorAll('[data-figure]')];
  let time = orb.time;
  let shown = false;
  let clock = 0;
  let current = -1;

  // The KPIs before the current one wait above, the ones after it wait below.
  const show = (next: number) => {
    const swapping = shown && current >= 0 && next >= 0;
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
    const { height, middle, middleY, plunge, radius, tremor } = orb;
    const { ahead, travelled } = plunge;
    if (shown !== travelled > DEPARTED) {
      shown = !shown;
      show(-1);
      kpi.toggleAttribute('data-shown', shown);
    }
    kpi.toggleAttribute('data-bright', ahead < BRIGHT);
    if (travelled <= 0) return;
    // The KPIs share the scroll from the first reveal until the discs come into view equally.
    const share = (travelled - DEPARTED) / Math.max(travelled + ahead - sightOf(orb) - DEPARTED, 0.01);
    const turn = Math.min(Math.max(Math.floor(share * figures.length), 0), figures.length - 1);
    const bottom = middleY - tremor.y + radius;
    const presence = ahead > 0 ? smoothstep(CLEARANCE, 1 - bottom / height, (topOf(orb) - bottom) / height) : 0;
    kpi.style.opacity = presence.toFixed(3);
    gauge.style.transform = `translate(${(middle - tremor.x + radius).toFixed(2)}px, ${(middleY - tremor.y).toFixed(2)}px)`;
    clock += step;
    if (clock >= SWAP_SECONDS) kpi.removeAttribute('data-swapping');
    if (shown && turn !== current && (current >= 0 || clock >= FIRST_DELAY)) show(turn);
  };
};
