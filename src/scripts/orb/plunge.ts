import { ease, mix, smoothstep } from '../scene/math';
import { Momentum } from '../scene/momentum';
import { settings } from './controls';
import { Flywheel } from './flywheel';

// Scroll lengths in screens: the text leaves, the orb shrinks on its way to the middle, drops to the discs and goes through, then the discs pass and dissolve in white light.
const FAREWELL_SCREENS = 0.35;
const SHRINK_SCREENS = 0.3;
const PASS_SCREENS = 0.5;
const SHOCK_SCREENS = 0.7;

const PACE = 2.6;
const FLOOD_GRIP = 8;
const FLOOD_EASE = 1.25;
const SHRUNK = 0.11;
// The orb gets smaller on its way down. The change has its own inertia, so it fades out after the scroll stops.
const SHRINK_GRIP = 3.5;
const SETTLE_SCREENS = 0.675;
const SETTLE_REST = 4;
const CENTER = 0.5;
// The air moves past at half speed when the page rests and gets to full speed at this scroll speed, in screens per second.
const CALM_SPEED = 0.5;
const FULL_SPEED_SCROLL = 0.9;

// The surface comes up fast, slows down and then keeps its speed, so nothing holds the orb at the impact. In screen heights per scrolled screen.
const RISE = 0.9;
const RUSH = 0.85;
// After the impact the surface slows down on its way to the height of the camera.
const LANDING = 3;
// The orb goes through the surface without a stop and falls faster and faster below it.
const SINKING = 3;
// The camera sinks to the surface until it sees the discs only from the side.
const SINK = 1.7;

export class Plunge {
  private momentum = new Momentum(PACE);
  private light = new Flywheel(FLOOD_GRIP);
  private shrink = new Flywheel(SHRINK_GRIP);
  rushed = 0;

  private get drop() {
    return settings.dropLength / 100;
  }

  private get impact() {
    return FAREWELL_SCREENS + SHRINK_SCREENS + this.drop;
  }

  get length() {
    return this.impact + PASS_SCREENS;
  }

  private get position() {
    return this.momentum.journey;
  }

  // The text is gone before the orb moves, so they never touch.
  get farewell() {
    return Math.min(this.position / FAREWELL_SCREENS, 1);
  }

  // The text rests in the first half and leaves in the second.
  get parting() {
    return Math.max(2 * this.farewell - 1, 0);
  }

  // Screens scrolled since the orb left its dock.
  get travelled() {
    return Math.max(this.position - FAREWELL_SCREENS, 0);
  }

  // Screens to scroll until the impact.
  get ahead() {
    return this.impact - this.position;
  }

  get fallen() {
    return Math.min(this.travelled / (SHRINK_SCREENS + this.drop), 1);
  }

  // The orb changes its size on the way from the middle to the impact.
  private get shrunk() {
    return 1 - smoothstep(0, this.drop, this.ahead);
  }

  get shock() {
    return Math.min(Math.max(-this.ahead, 0) / SHOCK_SCREENS, 1);
  }

  // The orb leaves its dock at full speed and comes to rest in the middle.
  get settled() {
    return 1 - (1 - Math.min(this.travelled / SETTLE_SCREENS, 1)) ** SETTLE_REST;
  }

  // The whirl around the orb is gone when the orb is in the middle.
  get whirl() {
    return 1 - smoothstep(0, 1, this.settled);
  }

  get trail() {
    return smoothstep(0.09, 0.4, this.travelled) * (1 - smoothstep(0.05, 0.35, this.shock));
  }

  // The orb falls through the air: from the time it leaves its dock until it hits the discs.
  get airborne() {
    return smoothstep(0, 0.2, this.travelled) * (1 - smoothstep(0, 0.12, this.shock));
  }

  get burst() {
    return smoothstep(0, 0.08, this.shock) * (1 - smoothstep(0.2, 0.95, this.shock));
  }

  // White light spreads from the impact, slowly at first, and fills the screen at the end of the page.
  get flood() {
    return Math.min(this.light.place, 1) ** FLOOD_EASE;
  }

  private get passed() {
    return Math.min(Math.max(-this.ahead, 0) / PASS_SCREENS, 1);
  }

  // From the impact to the white screen. It sets off with the scroll and arrives together with the light.
  private get aftermath() {
    const { passed } = this;
    return mix(passed, Math.min(this.light.place, 1), passed);
  }

  // How far the camera is above the surface.
  get hover() {
    return (1 - this.aftermath) ** SINK;
  }

  // The camera zooms in on the impact.
  get zoom() {
    return mix(1, settings.zoom, ease(this.aftermath));
  }

  // The light behind the statement goes out.
  get dusk() {
    return 1 - smoothstep(0, 0.32, this.travelled);
  }

  // The glow of the discs reaches higher while they are far away, so it rises behind the KPI.
  glowAt(ahead: number) {
    return smoothstep(0.45, 0.95, ahead);
  }

  get nearing() {
    return 1 - smoothstep(0, 0.4, this.ahead);
  }

  jumpTo(scrolled: number) {
    this.momentum.jumpTo(scrolled);
    this.light.jumpTo(this.passed);
    this.shrink.jumpTo(this.shrunk);
  }

  follow(scrolled: number, step: number) {
    const before = this.position;
    this.momentum.follow(scrolled, step);
    const push = step > 0 ? Math.min(Math.max(this.position - before, 0) / step / FULL_SPEED_SCROLL, 1) : 0;
    this.rushed += step * mix(CALM_SPEED, 1, push);
    this.light.follow(this.passed, step);
    this.shrink.follow(this.shrunk, step);
  }

  place(x: number, y: number, radius: number, largest: number, width: number, height: number) {
    const { settled } = this;
    const size = SHRUNK * settings.fallSize * (1 + (settings.fallShrink / 100) * (1 - 2 * this.shrink.place));
    return {
      x: mix(x, width / 2, settled),
      y: mix(y, height * CENTER, settled) + height * this.sunk,
      radius: mix(radius, largest * size, settled),
    };
  }

  private get landed() {
    return ((RISE * PASS_SCREENS) / LANDING) * (1 - (1 - this.passed) ** LANDING);
  }

  // The way of the orb down the screen after the impact, in screen heights.
  private get sunk() {
    const screens = this.passed * PASS_SCREENS;
    return RISE * screens + SINKING * screens ** 2 - this.landed;
  }

  // Where the surface is on the screen, now or with more screens to scroll until the impact.
  surface(height: number, radius: number, ahead = this.ahead) {
    const above = Math.max(ahead, 0);
    return height * (CENTER + RISE * above + RUSH * above ** 2 - this.landed) + radius;
  }
}
