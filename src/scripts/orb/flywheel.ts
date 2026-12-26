// A critically damped spring: it speeds up from rest, slows down to rest and never swings back. It covers most of the way in about 3 / grip seconds.
export class Flywheel {
  place = 0;
  private speed = 0;

  constructor(private readonly grip = 9) {}

  jumpTo(target: number) {
    this.place = target;
    this.speed = 0;
  }

  follow(target: number, step: number) {
    const behind = this.place - target;
    const drive = (this.speed + this.grip * behind) * step;
    const fading = Math.exp(-this.grip * step);
    this.place = target + (behind + drive) * fading;
    this.speed = (this.speed - this.grip * drive) * fading;
  }
}
