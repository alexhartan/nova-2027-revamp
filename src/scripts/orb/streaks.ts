import { compile } from '../scene/gl';
import { mix } from '../scene/math';
import type { Orb } from './orb';
import { STREAKS, streakFragmentShader, streakVertexShader } from './shaders';

// The far lines are short, slow and dim, the near ones long, fast and bright. Lengths and top speeds are in screen heights.
const FAR = { length: 0.056, speed: 0.28, light: 0.08 };
const NEAR = { length: 0.425, speed: 1.7, light: 0.3 };
const FAR_SHARE = 1.7;
const DESIGN_WIDTH = 1440;
const FEWEST = 0.4;
// Each new line keeps its distance from the ones before it, so they never bunch up.
const STRIDE = 0.618034;
// The middle stays free for the orb and its trail.
const LANE = 0.09;

export const createStreaks = async (gl: WebGL2RenderingContext, orb: Orb, discsUnit: number) => {
  const program = await compile(gl, streakVertexShader, streakFragmentShader);
  program.use();
  const view = program.uniform('uView');
  const resolution = program.uniform('uResolution');
  const ball = program.uniform('uOrb');
  const places = program.uniform('uStreaks');
  const presence = program.uniform('uPresence');
  gl.uniform1i(program.uniform('uDiscs'), discsUnit);
  const placed = new Float32Array(STREAKS * 4);
  let next = Math.random();
  const across = () => {
    next = (next + STRIDE) % 1;
    return next * (1 - LANE) + (next < 0.5 ? 0 : LANE);
  };
  const lines = Array.from({ length: STREAKS }, (_, i) => {
    const near = (((i * STRIDE) % 1) + 0.5 / STREAKS) ** FAR_SHARE;
    return { near, x: across(), y: Math.random() * (1 + mix(FAR.length, NEAR.length, near)) };
  });
  let rushed = orb.plunge.rushed;

  return () => {
    const { height, middle, middleY, plunge, radius, width } = orb;
    const climbed = plunge.rushed - rushed;
    rushed = plunge.rushed;
    if (plunge.airborne <= 0) return;
    lines.forEach((line, i) => {
      const length = mix(FAR.length, NEAR.length, line.near);
      line.y -= climbed * mix(FAR.speed, NEAR.speed, line.near);
      if (line.y < 0 || line.y > 1 + length) {
        line.y = line.y < 0 ? 1 + length : 0;
        line.x = across();
      }
      placed.set([line.x, line.y - length, length, mix(FAR.light, NEAR.light, line.near)], i * 4);
    });
    program.use();
    gl.uniform2f(view, width, height);
    gl.uniform2f(resolution, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform3f(ball, middle, middleY, radius);
    gl.uniform1f(presence, plunge.airborne);
    gl.uniform4fv(places, placed);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(STREAKS * Math.min(Math.max(width / DESIGN_WIDTH, FEWEST), 1)));
    gl.disable(gl.BLEND);
  };
};
