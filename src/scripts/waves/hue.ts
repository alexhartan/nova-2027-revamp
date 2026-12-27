import { HUE_TILT, RAMP, RAMP_START, RAMP_STEP, X_START } from './data';

// The colors run from green to orange and back without an end. One way is as wide as the screen, so there is always one change of color in view.
const LOOP_START = 140;
const LOOP_HALF = 1440;
const LOOP_SECONDS = 24;
// From here on the ramp goes slower, so the loop turns around at orange, before it gets red.
const ORANGE = 1000;
const ORANGE_PACE = 0.55;

export const HUE_LOOP = 2 * LOOP_HALF;
export const HUE_PACE = HUE_LOOP / LOOP_SECONDS;

const float = (value: number) => value.toFixed(4);

export const hueShader = `
uniform sampler2D uRamp;
uniform float uHue;

vec4 hueAt(vec2 p) {
  float along = p.x - ${float(X_START)} + ${float(HUE_TILT)} * (p.y - 348.35) - uHue;
  float x = ${float(LOOP_START + LOOP_HALF)} - abs(mod(along - ${float(LOOP_START)}, ${float(HUE_LOOP)}) - ${float(LOOP_HALF)});
  x = min(x, ${float(ORANGE)} + ${float(ORANGE_PACE)} * (x - ${float(ORANGE)}));
  return texture(uRamp, vec2(((x - ${float(RAMP_START)}) / ${float(RAMP_STEP)} + 0.5) / ${float(RAMP.length)}, 0.5));
}`;
