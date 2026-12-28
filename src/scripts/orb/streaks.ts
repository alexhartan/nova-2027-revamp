import { sighted } from '../discs';
import { compile } from '../scene/gl';
import { mix, smoothstep } from '../scene/math';
import type { Orb } from './orb';
import { STREAKS, streakFragmentShader, streakVertexShader } from './shaders';

// The far lines are short, slow and dim, the near ones long, fast and bright. Lengths and top speeds are in screen heights.
const FAR = { length: 0.035, speed: 0.28, light: 0.07 };
const NEAR = { length: 0.25, speed: 1.7, light: 0.252 };
const FAR_SHARE = 1.7;
const DESIGN_WIDTH = 1440;
const FEWEST = 0.4;
// Each new line keeps its distance from the ones before it, so they never bunch up.
const STRIDE = 0.618034;
// The middle stays free for the orb and its trail.
const LANE = 0.09;
// The lines fade out as soon as the first disc is on the screen.
const FADE_SECONDS = 0.6;

export const createStreaks = async (gl: WebGL2RenderingContext, orb: Orb) => {
  const program = await compile(gl, streakVertexShader, streakFragmentShader);
  program.use();
  const view = program.uniform('uView');
  const resolution = program.uniform('uResolution');
  const ball = program.uniform('uOrb');
  const places = program.uniform('uStreaks');
  const presence = program.uniform('uPresence');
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
  let time = orb.time;
  let shown = sighted(orb) ? 0 : 1;

  return () => {
    const { height, middle, middleY, plunge, radius, width } = orb;
    const climbed = plunge.rushed - rushed;
    rushed = plunge.rushed;
    const pace = (orb.time - time) / FADE_SECONDS;
    time = orb.time;
    shown = Math.min(Math.max(shown + (sighted(orb) ? -pace : pace), 0), 1);
    const visible = plunge.airborne * smoothstep(0, 1, shown);
    if (visible <= 0) return;
    lines.forEach((line, i) => {
      const length = mix(FAR.length, NEAR.length, line.near);
      line.y -= climbed * mix(FAR.speed, NEAR.speed, line.near);
      if (line.y < 0) {
        line.y = 1 + length;
        line.x = across();
      }
      placed.set([line.x, line.y - length, length, mix(FAR.light, NEAR.light, line.near)], i * 4);
    });
    program.use();
    gl.uniform2f(view, width, height);
    gl.uniform2f(resolution, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform3f(ball, middle, middleY, radius);
    gl.uniform1f(presence, visible);
    gl.uniform4fv(places, placed);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(STREAKS * Math.min(Math.max(width / DESIGN_WIDTH, FEWEST), 1)));
    gl.disable(gl.BLEND);
  };
};
