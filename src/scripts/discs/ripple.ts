import { mix, smoothstep } from '../scene/math';

// Lengths are in distances from the eye to the middle of the discs.
export const MOST_RINGS = 40;
export const RIM = 0.88;

export interface Build {
  count: number;
  // Share of the distance between two rings. All rings have the same width and the same gap.
  gap: number;
  pitch: number;
}

export const buildOf = (count: number, gap: number): Build => ({ count, gap, pitch: RIM / (count - gap) });

const FRONT_START = -0.04;
const FRONT_END = 1.3;
// Share of the height of the eye, so a lifted ring never blocks the view.
const HEIGHT = 0.75;
const ATTACK = 0.1;
const CREST = 0.25;
const TROUGH = 0.42;
const WAVELENGTH = 0.2;
const PERIOD = 3.2;
const SWELL = 0.16;
const LIT = 0.12;

const TAU = Math.PI * 2;

export const frontOf = (shock: number) => mix(FRONT_START, FRONT_END, shock);

// The orb opens the hole in the middle. A ring only moves up and down. The wave gets higher with its distance from the middle, so the rings open like a bowl.
export const writeRipple = (target: Float32Array, { count, gap, pitch }: Build, hole: number, height: number, shock: number, phase: number) => {
  const front = frontOf(shock);
  target.fill(0);
  const alive = smoothstep(0, 0.06, shock);
  for (let i = 0; i < count; i++) {
    const inner = i * pitch;
    const outer = inner + (1 - gap) * pitch;
    const radius = (inner + outer) / 2;
    const behind = front - radius;
    const passed = Math.max(behind, 0);
    const crest = smoothstep(0, ATTACK, behind) * Math.exp(-((passed / CREST) ** 2));
    const trough = smoothstep(ATTACK, TROUGH, behind) * Math.exp(-(((passed - TROUGH) / 0.22) ** 2));
    const swell = SWELL * Math.sin(TAU * (radius / WAVELENGTH - phase / PERIOD)) * smoothstep(0.12, 0.5, behind);
    const reach = Math.min(0.12 + radius * 1.15, 0.78);
    target[i * 4] = i ? inner : Math.min(hole, outer);
    target[i * 4 + 1] = outer;
    target[i * 4 + 2] = alive * height * HEIGHT * reach * (crest - 0.35 * trough + swell);
    target[i * 4 + 3] = alive * Math.exp(-((behind - ATTACK * 0.6) ** 2) / (LIT * LIT));
  }
};
