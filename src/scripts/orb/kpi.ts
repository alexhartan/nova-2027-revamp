import type { Orb } from './orb';

// The KPI starts when the orb is in the middle and leaves when the discs are this close, in screens to scroll until the impact.
const CENTERED = 0.97;
const CLOSE = 0.42;

// Seconds after the line starts: the number counts up in a glitch and slows down to its value, then the label is read out.
const COUNT_START = 0.55;
const COUNT_SECONDS = 1.1;
const COUNT_EASE = 2.2;
const READ_START = 1;
const READ_SECONDS = 1;
const READ_EASE = 2;
const TOTAL = READ_START + READ_SECONDS;
const RETURN_SPEED = 4;
const JITTER = 0.13;
const TWITCHES = 24;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const random = (seed: number) => {
  const wave = Math.sin(seed * 127.1) * 43758.5453;
  return wave - Math.floor(wave);
};

export const bindKpi = (section: HTMLElement, orb: Orb) => {
  const kpi = section.querySelector('[data-kpi]');
  const gauge = kpi?.querySelector<HTMLElement>('[data-gauge]');
  const value = kpi?.querySelector<HTMLElement>('[data-value]');
  if (!kpi || !gauge || !value) return () => {};
  const goal = parseInt(value.textContent);
  const bands = [...kpi.querySelectorAll<HTMLElement>('[data-band]')];
  const counts = bands.map((band) => band.querySelector('[data-count]'));
  const glyphs = [...kpi.querySelectorAll('[data-glyph]')];
  let time = orb.time;
  let clock = 0;

  const count = () => {
    const passed = clamp((clock - COUNT_START) / COUNT_SECONDS);
    const energy = 1 - passed;
    const turned = goal * (1 - energy ** COUNT_EASE);
    const settled = passed >= 1;
    value.style.visibility = settled ? 'visible' : 'hidden';
    bands.forEach((band, i) => {
      const whole = Math.floor(turned);
      const next = turned - whole > 0.1 + 0.8 * random(5.1 * whole + 2.3 * i) ? 1 : 0;
      const twitch = Math.floor(clock * TWITCHES + 0.37 * i);
      const jitter = (random(3.1 * twitch + 7.7 * i) - 0.5) * JITTER * energy;
      band.style.visibility = passed && !settled ? 'visible' : 'hidden';
      band.style.transform = `translateX(${jitter.toFixed(3)}em)`;
      const shown = `${Math.min(Math.max(whole + next, 1), goal)}`;
      const target = counts[i];
      if (target && target.textContent !== shown) target.textContent = shown;
    });
  };

  const read = () => {
    const front = Math.round(glyphs.length * (1 - (1 - clamp((clock - READ_START) / READ_SECONDS)) ** READ_EASE));
    glyphs.forEach((glyph, i) => glyph.toggleAttribute('data-lit', i < front));
  };

  return () => {
    const step = Math.min(Math.max(orb.time - time, 0), 0.1);
    time = orb.time;
    const { middle, middleY, plunge, radius, tremor } = orb;
    const shown = plunge.settled > CENTERED;
    const before = clock;
    clock = Math.min(Math.max(clock + (shown ? step : -RETURN_SPEED * step), 0), TOTAL);
    kpi.toggleAttribute('data-shown', shown);
    kpi.toggleAttribute('data-open', shown && plunge.ahead > CLOSE);
    if (!shown && !before) return;
    gauge.style.transform = `translate(${(middle - tremor.x + radius).toFixed(2)}px, ${(middleY - tremor.y).toFixed(2)}px)`;
    if (clock === before) return;
    count();
    read();
  };
};
