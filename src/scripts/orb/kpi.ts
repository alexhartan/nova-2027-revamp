import type { Orb } from './orb';

// The KPIs start as soon as the orb is on its way to the middle and leave when the discs are this close, in screens to scroll until the impact.
const DEPARTED = 0.2;
const CLOSE = 0.42;

// Seconds after the line starts: the number counts up in a glitch and slows down to its value, then the label is read out.
const COUNT_START = 0.275;
const COUNT_SECONDS = 0.55;
const COUNT_EASE = 2.2;
const READ_START = 0.5;
const READ_SECONDS = 0.5;
const READ_EASE = 2;
const TOTAL = READ_START + READ_SECONDS;
const JITTER = 0.13;
const TWITCHES = 24;

// Each KPI rests this many seconds, then its number glitches back and the next KPI takes over. The line and the bracket stay.
// The two speeds make this change half as long as the first reveal.
const REST_SECONDS = 2.17;
const LEAVE_SPEED = 4;
const ENTER_SPEED = 2.25;
const RETURN_SPEED = 4;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const random = (seed: number) => {
  const wave = Math.sin(seed * 127.1) * 43758.5453;
  return wave - Math.floor(wave);
};

const bindFigure = (figure: HTMLElement) => {
  const value = figure.querySelector<HTMLElement>('[data-value]');
  const goal = parseInt(value?.textContent ?? '');
  const bands = [...figure.querySelectorAll<HTMLElement>('[data-band]')];
  const counts = bands.map((band) => band.querySelector('[data-count]'));
  const glyphs = [...figure.querySelectorAll('[data-glyph]')];

  return (clock: number) => {
    const passed = clamp((clock - COUNT_START) / COUNT_SECONDS);
    const energy = 1 - passed;
    const turned = goal * (1 - energy ** COUNT_EASE);
    const settled = passed >= 1;
    if (value) value.style.visibility = settled ? 'visible' : 'hidden';
    bands.forEach((band, i) => {
      const whole = Math.floor(turned);
      const next = turned - whole > 0.1 + 0.8 * random(5.1 * whole + 2.3 * i) ? 1 : 0;
      const twitch = Math.floor(clock * TWITCHES + 0.37 * i);
      const jitter = (random(3.1 * twitch + 7.7 * i) - 0.5) * JITTER * energy;
      band.style.visibility = clock >= COUNT_START && !settled ? 'visible' : 'hidden';
      band.style.transform = `translateX(${jitter.toFixed(3)}em)`;
      const shown = `${Math.min(Math.max(whole + next, 1), goal)}`;
      const target = counts[i];
      if (target && target.textContent !== shown) target.textContent = shown;
    });
    const front = Math.round(glyphs.length * (1 - (1 - clamp((clock - READ_START) / READ_SECONDS)) ** READ_EASE));
    glyphs.forEach((glyph, i) => glyph.toggleAttribute('data-lit', i < front));
  };
};

export const bindKpi = (section: HTMLElement, orb: Orb) => {
  const kpi = section.querySelector('[data-kpi]');
  const gauge = kpi?.querySelector<HTMLElement>('[data-gauge]');
  if (!kpi || !gauge) return () => {};
  const figures = [...kpi.querySelectorAll<HTMLElement>('[data-figure]')].map(bindFigure);
  let time = orb.time;
  let clock = 0;
  let rested = 0;
  let current = 0;
  let leaving = false;
  let swapped = false;

  return () => {
    const step = Math.min(Math.max(orb.time - time, 0), 0.1);
    time = orb.time;
    const { middle, middleY, plunge, radius, tremor } = orb;
    const shown = plunge.settled > DEPARTED;
    const open = shown && plunge.ahead > CLOSE;
    const before = clock;
    leaving &&= shown;
    const speed = !shown ? -RETURN_SPEED : leaving ? -LEAVE_SPEED : swapped ? ENTER_SPEED : 1;
    clock = Math.min(Math.max(clock + speed * step, leaving ? COUNT_START : 0), TOTAL);
    kpi.toggleAttribute('data-shown', shown);
    kpi.toggleAttribute('data-open', open);
    if (!shown && !before) return;
    gauge.style.transform = `translate(${(middle - tremor.x + radius).toFixed(2)}px, ${(middleY - tremor.y).toFixed(2)}px)`;
    rested = open && clock === TOTAL ? rested + step : 0;
    if (rested > REST_SECONDS) leaving = figures.length > 1;
    if (clock === before) return;
    if (leaving && clock === COUNT_START) {
      figures[current]?.(0);
      current = (current + 1) % figures.length;
      leaving = false;
      swapped = true;
    }
    figures[current]?.(clock);
    if (!clock) {
      current = 0;
      swapped = false;
    }
  };
};
