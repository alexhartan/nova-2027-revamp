// How fast the wheel catches up. It covers most of the way in about 3 / GRIP seconds.
const GRIP = 9;

// A critically damped spring: it speeds up from rest, slows down to rest and never swings back.
export class Flywheel {
  place = 0;
  private speed = 0;

  jumpTo(target: number) {
    this.place = target;
    this.speed = 0;
  }

  follow(target: number, step: number) {
    const behind = this.place - target;
    const drive = (this.speed + GRIP * behind) * step;
    const fading = Math.exp(-GRIP * step);
    this.place = target + (behind + drive) * fading;
    this.speed = (this.speed - GRIP * drive) * fading;
  }
}
