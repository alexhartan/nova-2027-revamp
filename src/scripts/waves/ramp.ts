import { createTexture } from '../scene/gl';
import { mix } from '../scene/math';
import { settings } from './controls';
import { RAMP, RAMP_STOPS } from './data';

const channels = (color: number) => [color >> 16, (color >> 8) & 255, color & 255];

const picked = () => RAMP_STOPS.map((_, i) => settings[`color${i}`] ?? 0);

// Each picked color moves the ramp at its place. The change fades out towards the places next to it, so the ramp keeps its light and its soft changes.
const paint = (colors: number[]) => {
  const shifts = RAMP_STOPS.map((stop, i) => channels(colors[i]!).map((value, channel) => value - RAMP[stop]![channel]!));
  return new Uint8ClampedArray(
    RAMP.flatMap(([red = 0, green = 0, blue = 0, light = 0], place) => {
      const next = RAMP_STOPS.findIndex((stop) => stop >= place);
      const after = next < 0 ? RAMP_STOPS.length - 1 : next;
      const before = next < 0 ? after : Math.max(next - 1, 0);
      const span = RAMP_STOPS[after]! - RAMP_STOPS[before]!;
      const share = span ? (place - RAMP_STOPS[before]!) / span : 0;
      return [...[red, green, blue].map((value, channel) => value + mix(shifts[before]![channel]!, shifts[after]![channel]!, share)), light];
    }),
  );
};

// The colors of the waves. The returned function repaints them after a change in the panel.
export const createRamp = (gl: WebGL2RenderingContext, unit: number) => {
  let colors = picked();
  createTexture(gl, unit, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, RAMP.length, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, paint(colors));
  return () => {
    const next = picked();
    if (next.every((color, i) => color === colors[i])) return;
    colors = next;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RAMP.length, 1, gl.RGBA, gl.UNSIGNED_BYTE, paint(colors));
  };
};
