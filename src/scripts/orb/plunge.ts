import { mix, smoothstep } from '../scene/math';
import { Momentum } from '../scene/momentum';
import { Flywheel } from './flywheel';

// Scroll lengths in screens: the text leaves, the orb falls to the discs and goes through, then the discs pass and dissolve in white light.
const FAREWELL_SCREENS = 0.35;
const FALL_SCREENS = 0.9;
const PASS_SCREENS = 0.5;
const SHOCK_SCREENS = 0.7;
export const PLUNGE_SCREENS = FAREWELL_SCREENS + FALL_SCREENS + PASS_SCREENS;

const PACE = 2.6;
const FLOOD_GRIP = 8;
const FLOOD_EASE = 1.25;
const SHRUNK = 0.11;
const SETTLED = 0.75;
const SETTLE_REST = 4;
const CENTER = 0.5;
// The air moves past at half speed when the page rests and gets to full speed at this scroll speed, in screens per second.
const CALM_SPEED = 0.5;
const FULL_SPEED_SCROLL = 0.9;
// Share of the fall where the discs come into view. From there the air moves only with the scroll and slows down to a stop at the impact.
const SIGHTED = 0.5;

// The surface comes up fast, slows down and then keeps its speed, so nothing holds the orb at the impact. In screen heights per scrolled screen.
const RISE = 0.9;
const RUSH = 0.85;

export class Plunge {
  private momentum = new Momentum(PACE);
  private light = new Flywheel(FLOOD_GRIP);
  rushed = 0;

  private get position() {
    return this.momentum.journey * PLUNGE_SCREENS;
  }

  // The text is gone before the orb moves, so they never touch.
  get farewell() {
    return Math.min(this.position / FAREWELL_SCREENS, 1);
  }

  // The text rests in the first half and leaves in the second.
  get parting() {
    return Math.max(2 * this.farewell - 1, 0);
  }

  get fallen() {
    return Math.min(Math.max(this.position - FAREWELL_SCREENS, 0) / FALL_SCREENS, 1);
  }

  get shock() {
    return Math.min(Math.max(this.position - FAREWELL_SCREENS - FALL_SCREENS, 0) / SHOCK_SCREENS, 1);
  }

  // The orb leaves its dock at full speed and comes to rest in the middle.
  get settled() {
    return 1 - (1 - Math.min(this.fallen / SETTLED, 1)) ** SETTLE_REST;
  }

  // The whirl around the orb is gone when the orb is in the middle.
  get whirl() {
    return 1 - smoothstep(0, 1, this.settled);
  }

  get trail() {
    return smoothstep(0.1, 0.45, this.fallen) * (1 - smoothstep(0.05, 0.35, this.shock));
  }

  // The orb falls through the air: from the time it leaves its dock until it hits the discs.
  get airborne() {
    return smoothstep(0, 0.22, this.fallen) * (1 - smoothstep(0, 0.12, this.shock));
  }

  get burst() {
    return smoothstep(0, 0.1, this.shock) * (1 - smoothstep(0.12, 0.85, this.shock));
  }

  // White light spreads from the impact, slowly at first, and fills the screen at the end of the page.
  get flood() {
    return Math.min(this.light.place, 1) ** FLOOD_EASE;
  }

  private get passed() {
    return Math.min(Math.max(this.position - FAREWELL_SCREENS - FALL_SCREENS, 0) / PASS_SCREENS, 1);
  }

  get nearing() {
    return smoothstep(0.55, 1, this.fallen);
  }

  jumpTo(scrolled: number) {
    this.momentum.jumpTo(scrolled);
    this.light.jumpTo(this.passed);
  }

  follow(scrolled: number, step: number) {
    const before = this.position;
    this.momentum.follow(scrolled, step);
    if (step > 0) this.rushed += step * this.rush((this.position - before) / step);
    this.light.follow(this.passed, step);
  }

  // In the open the air always moves up. Next to the discs it moves up and down with them.
  private rush(speed: number) {
    const open = 1 - smoothstep(0.1, SIGHTED, this.fallen);
    const calm = CALM_SPEED * open;
    const push = Math.min(Math.max(speed / FULL_SPEED_SCROLL, -1), 1);
    return (calm + push * (push > 0 ? 1 - calm : 1 - open)) * (1 - smoothstep(SIGHTED, 1, this.fallen));
  }

  place(x: number, y: number, radius: number, largest: number, width: number, height: number) {
    const { settled } = this;
    return { x: mix(x, width / 2, settled), y: mix(y, height * CENTER, settled), radius: mix(radius, largest * SHRUNK, settled) };
  }

  surface(height: number, radius: number) {
    const ahead = FAREWELL_SCREENS + FALL_SCREENS - this.position;
    return height * (CENTER + RISE * ahead + RUSH * Math.max(ahead, 0) ** 2) + radius;
  }
}
