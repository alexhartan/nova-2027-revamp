import { settings } from '../orb/controls';
import type { Orb } from '../orb/orb';
import { compile, createTexture, type Program } from '../scene/gl';
import { mix, smoothstep } from '../scene/math';
import { buildOf, progressOf, MOST_RINGS, RIM, writeRipple } from './ripple';
import { hazeShader, hazeVertexShader, ringFragmentShader, ringVertexShader, SEGMENTS } from './shaders';

const DISCS_UNIT = 9;
const SAMPLES = 4;
const THICKNESS = 0.0045;
// The camera moves with the orb. It sees the discs from high above when they are far below the middle of the screen, and from the side when the screen is white.
const EYE_LEVEL = 0.062;
const EYE_CLIMB = 0.42;
const EYE_LOWEST = 0.0001;
const FOCUS_TALL = 1.5;
const FOCUS_WIDE = 1.3;
const THINNED = 0.55;
const FLARE = 0.2;
const FAR_GLOW = 0.85;
const BURST_START = 0.45;
const BURST_END = 1.25;
const DISCS_START = 0.4;
// The glow stands on the bottom of the screen until the discs come into view. It is this many times taller when the orb leaves its dock and shrinks as the orb falls.
const TALLEST = 1.5;
const DAWN_SCREENS = 0.6;
// The discs are never in view with more screens than this to scroll until the impact.
const FARTHEST = 2;

const createTarget = (gl: WebGL2RenderingContext) => {
  const texture = createTexture(gl, DISCS_UNIT, gl.LINEAR);
  const color = gl.createRenderbuffer();
  const depth = gl.createRenderbuffer();
  const drawn = gl.createFramebuffer();
  const resolved = gl.createFramebuffer();
  let width = 0;
  let height = 0;

  const fit = () => {
    if (width === gl.drawingBufferWidth && height === gl.drawingBufferHeight) return;
    width = gl.drawingBufferWidth;
    height = gl.drawingBufferHeight;
    gl.activeTexture(gl.TEXTURE0 + DISCS_UNIT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, resolved);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, drawn);
    for (const [buffer, format, attachment] of [
      [color, gl.RGBA8, gl.COLOR_ATTACHMENT0],
      [depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, SAMPLES, format, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, attachment, gl.RENDERBUFFER, buffer);
    }
  };

  return {
    begin: () => {
      fit();
      gl.bindFramebuffer(gl.FRAMEBUFFER, drawn);
      gl.clear(gl.DEPTH_BUFFER_BIT);
    },
    end: () => {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, drawn);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolved);
      gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
  };
};

const focusOf = ({ height, width }: Orb) => Math.min(height * FOCUS_TALL, width * FOCUS_WIDE);

const lookAt = (orb: Orb, ahead = orb.plunge.ahead) => {
  const surface = orb.plunge.surface(orb.height, orb.radius, ahead);
  const focus = focusOf(orb);
  const eye = (EYE_LEVEL + (EYE_CLIMB * Math.max(surface - orb.height / 2, 0)) / focus) * settings.cameraHeight * orb.plunge.hover;
  return { surface, focus, eye: Math.max(eye, EYE_LOWEST) };
};

// The top of the discs on the screen. It is their far edge, the first part that comes into view.
export const topOf = (orb: Orb, ahead?: number) => {
  const { surface, focus, eye } = lookAt(orb, ahead);
  return surface - (focus * eye * RIM) / (1 + RIM);
};

export const sighted = (orb: Orb) => topOf(orb) < orb.height;

// Screens to scroll until the impact when the discs come into view.
export const sightOf = (orb: Orb) => {
  let near = 0;
  let far = FARTHEST;
  for (let i = 0; i < 16; i++) {
    const middle = (near + far) / 2;
    if (topOf(orb, middle) < orb.height) near = middle;
    else far = middle;
  }
  return near;
};

export const createDiscs = async (gl: WebGL2RenderingContext, sky: Program, orb: Orb) => {
  const [haze, ring] = await Promise.all([compile(gl, hazeVertexShader, hazeShader), compile(gl, ringVertexShader, ringFragmentShader)]);
  const target = createTarget(gl);
  const rings = new Float32Array(MOST_RINGS * 4);
  const share = ({ uniform }: Program) => ({
    view: uniform('uView'),
    eye: uniform('uEye'),
    front: uniform('uFront'),
    impact: uniform('uImpact'),
    thin: uniform('uThin'),
    zoom: uniform('uZoom'),
    glow: uniform('uGlow'),
    build: uniform('uBuild'),
  });
  const scenery = [haze, ring].map((program) => ({ program, at: share(program) }));
  const resolution = haze.uniform('uResolution');
  const places = ring.uniform('uRings');
  const ball = ring.uniform('uOrb');
  const image = ring.uniform('uImage');
  const shine = ring.uniform('uShine');
  const fall = sky.uniform('uFall');
  const whirl = sky.uniform('uWhirl');
  const impact = sky.uniform('uBurst');
  const flood = sky.uniform('uFlood');
  const shake = sky.uniform('uTremor');
  const closeUp = sky.uniform('uZoom');
  const floor = sky.uniform('uFloor');
  sky.use();
  gl.uniform1i(sky.uniform('uDiscs'), DISCS_UNIT);

  return () => {
    const { depth, height, middle, middleY, plunge, radius, submerged, time, tremor, width } = orb;
    const { ahead, burst, fallen, nearing, shock, trail, travelled, zoom } = plunge;
    sky.use();
    gl.uniform3f(fall, fallen > 0 ? 1 : 0, trail, submerged ? 0 : 1);
    gl.uniform1f(whirl, plunge.whirl);
    gl.uniform1f(flood, plunge.flood);
    gl.uniform2f(shake, tremor.x / radius, tremor.y / radius);
    if (fallen <= 0) return;

    const { surface, focus: wide, eye } = lookAt(orb);
    const focus = wide * zoom;
    gl.uniform2f(closeUp, zoom, (surface - middleY + tremor.y) / radius);
    const hole = (Math.sqrt(1 - Math.min(Math.max(depth, -1), 0) ** 2) * radius) / focus;
    const build = buildOf(settings.discs, settings.discGap / 100);
    const thickness = THICKNESS * settings.discThickness;
    const progress = progressOf(shock);
    const speed = settings.waveTravel;
    const lift = eye * settings.waveHeight * smoothstep(0, 0.04, shock);
    writeRipple(rings, build, hole, { progress, speed, height: lift, length: settings.waveLength, time });
    gl.uniform1f(floor, (surface - focus * Math.max(rings[2]!, 0) - middleY) / radius);
    gl.uniform3f(impact, surface, focus * mix(BURST_START, BURST_END, smoothstep(0, 0.7, shock)), burst * settings.impactLight);
    const drop = eye + thickness - rings[build.count * 4 - 2]!;
    const nearest = surface + focus * (drop / (1 - RIM) - eye);
    const sight = sightOf(orb);
    const seen = lookAt(orb, Math.min(ahead, sight));
    const stretch = mix(1, TALLEST, smoothstep(0, 1, (ahead - sight) / (travelled + ahead - sight)));
    const tall = stretch * (mix(1, THINNED, nearing) + FAR_GLOW * plunge.glowAt(Math.min(ahead, sight)) + FLARE * burst);

    target.begin();
    for (const { program, at } of scenery) {
      program.use();
      gl.uniform2f(at.view, width, height);
      if (program === haze) gl.uniform4f(at.eye, width / 2, seen.surface, focus, seen.eye);
      else gl.uniform4f(at.eye, width / 2, surface, focus, eye);
      gl.uniform1f(at.thin, tall);
      gl.uniform1f(at.zoom, zoom);
      gl.uniform1f(at.glow, settings.surfaceGlow * smoothstep(0, DAWN_SCREENS, travelled));
      gl.uniform3f(at.build, build.pitch, build.gap, thickness);
      gl.uniform1f(at.front, progress * speed);
      gl.uniform3f(at.impact, settings.impactLight * smoothstep(0, 0.05, shock) * (1 - 0.5 * smoothstep(0.2, 1, shock)), settings.impactLight * burst, nearing);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    if (fallen > DISCS_START && nearest > 0) {
      gl.uniform4fv(places, rings);
      gl.uniform3f(ball, middle - tremor.x, surface + Math.min(middleY - tremor.y - surface, 0) * zoom, radius * zoom);
      gl.uniform1f(image, nearing * trail * settings.reflection);
      gl.uniform1f(shine, settings.discShine);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, build.count * 2);
    }
    haze.use();
    gl.uniform2f(resolution, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.DEPTH_TEST);
    target.end();
  };
};
