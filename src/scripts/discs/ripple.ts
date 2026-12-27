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

const FRONT_START = -0.02;
const FRONT_REACH = 2;
// Share of the height of the eye, so a lifted ring does not block the view.
const HEIGHT = 1.2;
const FAR_HEIGHT = 0.8;
// The wave runs out before the rim, so the front edge stays in its glow.
const SHORE = 0.7;
// The wave pushes a ring down, the recoil lifts it, and then it calms down.
const ATTACK = 0.05;
const RECOIL = 0.4;
const CALMED = 0.42;
const WAVELENGTH = 0.2;
const PERIOD = 3.2;
const SWELL = 0.12;
const LIT = 0.12;

const TAU = Math.PI * 2;

export const progressOf = (shock: number) => FRONT_START + FRONT_REACH * shock;

export interface Wave {
  progress: number;
  // How fast the wave runs outward from disc to disc. It does not change how long a disc moves.
  speed: number;
  height: number;
  length: number;
  time: number;
}

// The orb opens the hole in the middle. A ring only moves up and down. The wave is highest in the middle, where the orb hits.
export const writeRipple = (target: Float32Array, { count, gap, pitch }: Build, hole: number, { progress, speed, height, length, time }: Wave) => {
  target.fill(0);
  for (let i = 0; i < count; i++) {
    const inner = i * pitch;
    const outer = inner + (1 - gap) * pitch;
    const radius = (inner + outer) / 2;
    const behind = (progress - radius / speed) / length;
    const passed = Math.max(behind, 0);
    const bounce = -Math.sin((TAU * passed) / RECOIL) * Math.exp(-passed / CALMED) * smoothstep(0, ATTACK, passed);
    const swell = SWELL * Math.sin(TAU * (radius / WAVELENGTH - time / PERIOD)) * smoothstep(0.2, 0.6, behind);
    target[i * 4] = i ? inner : Math.min(hole, outer);
    target[i * 4 + 1] = outer;
    target[i * 4 + 2] = height * HEIGHT * mix(1, FAR_HEIGHT, radius / RIM) * (1 - smoothstep(SHORE, 1, outer / RIM)) * (bounce + swell);
    target[i * 4 + 3] = Math.exp(-((behind - ATTACK) ** 2) / (LIT * LIT));
  }
};
