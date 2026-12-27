import { MOST_RINGS, RIM } from './ripple';

export const SEGMENTS = 240;

const view = `#version 300 es
precision highp float;

uniform vec2 uView;
// Middle of the discs on the screen, focal length, height of the eye above the discs.
uniform vec4 uEye;
uniform float uFront;
// Strength of the wave, of the burst in the middle, and of the light under the orb before it lands.
uniform vec3 uImpact;
uniform float uThin;
// The glow gets larger with the discs when the camera zooms in.
uniform float uZoom;
uniform float uGlow;
// Distance between two rings, share of it that is gap, thickness of a ring.
uniform vec3 uBuild;

const float RIM = ${RIM.toFixed(4)};
const float TAU = 6.2831853;
const vec3 LEAF = vec3(0.60, 0.92, 0.66);
const vec3 PINE = vec3(0.024, 0.205, 0.118);
const vec3 FERN = vec3(0.095, 0.490, 0.290);
const vec3 MIST = vec3(0.400, 0.665, 0.510);
const vec3 SHADE = vec3(0.012, 0.020, 0.010);
const vec3 AMBER = vec3(0.90, 0.50, 0.10);
const vec3 GOLD = vec3(1.0, 0.77, 0.30);
const vec3 HOT = vec3(1.0, 0.97, 0.80);
const vec3 LIME = vec3(0.90, 0.96, 0.42);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// Height of the far edge of the discs on the screen.
float limbAt(float x) {
  float across = (x - uEye.x) / uEye.z;
  float spread = 1.0 + across * across;
  float farthest = (1.0 + sqrt(max(1.0 - spread * (1.0 - RIM * RIM), 0.0))) / spread;
  return uEye.y - uEye.z * uEye.w * (1.0 - 1.0 / farthest);
}

// Height of the lower side of the front edge.
float frontAt(float x) {
  float across = (x - uEye.x) / uEye.z;
  float spread = 1.0 + across * across;
  float nearest = (1.0 - sqrt(max(1.0 - spread * (1.0 - RIM * RIM), 0.0))) / spread;
  return uEye.y - uEye.z * (uEye.w - (uEye.w + uBuild.z) / nearest);
}

// Yellow light above the far edge that turns green and then dark green, by distance in screen heights.
vec3 energy(float e) {
  float near = clamp(1.0 - e / 0.66, 0.0, 1.0);
  vec3 c = vec3(0.0, 0.018, 0.014) * smoothstep(1.05, 0.6, e);
  c += vec3(0.973, 0.982, 0.480) * pow(vec3(near), vec3(2.85, 1.45, 1.12));
  c = mix(c, HOT, 0.6 * smoothstep(0.02, -0.01, e));
  return 1.0 - pow(max(1.0 - c, 0.0), vec3(uGlow));
}

// The discs float in the same glow. It gets brighter as the camera sinks to the discs.
vec3 underglow(float below) {
  return energy(below / uThin + 5.0 * uEye.w);
}

// The same light spills over the edge onto the discs.
vec3 spill(float below) {
  return uGlow * (HOT * 0.9 * exp(-below / 0.012) + LIME * (0.5 * exp(-below / 0.04) + 0.22 * exp(-below / 0.13))) * mix(0.75, 1.0, uImpact.y);
}

// Between and below the discs it is dark until the wave drives golden light through.
vec3 beneath(float radius) {
  float behind = uFront - 0.05 - radius;
  float leak = 1.15 * exp(-abs(behind) / (behind > 0.0 ? 0.7 : 0.08)) * uImpact.x + exp(-radius / 0.12) * uImpact.y;
  leak *= mix(0.08, 1.0, smoothstep(RIM, 0.3, radius));
  return SHADE + min(leak, 1.0) * mix(AMBER, mix(GOLD, HOT, clamp(leak - 1.0, 0.0, 0.6)), min(1.3 * leak, 1.0));
}
`;

export const ringVertexShader = `${view}
const int RINGS = ${MOST_RINGS};
uniform vec4 uRings[RINGS];
out vec3 vAt;
out float vRadius;
out float vShut;
flat out int vFace;
flat out vec4 vRing;

const float NEAR = 0.04;
const float FAR = 2.2;

void main() {
  int side = gl_VertexID % 2;
  float turn = float(gl_VertexID / 2) / ${SEGMENTS.toFixed(1)} * TAU;
  vRing = uRings[gl_InstanceID / 2];
  // Only one side of a wall faces the eye: the outer one in front, the inner one behind.
  vFace = gl_InstanceID % 2 == 0 ? 0 : (cos(turn) > vRing.y ? 1 : 2);
  // A gap that gets thinner than a pixel in the distance closes. The fragment shader draws it instead.
  float away = 1.0 - cos(turn) * vRing.y;
  float next = max(uRings[min(gl_InstanceID / 2 + 1, RINGS - 1)].x, vRing.y);
  float seen = (next - vRing.y) * uEye.z / away * length(vec2(sin(turn), cos(turn) * uEye.w / away));
  vShut = next > vRing.y ? 1.0 - smoothstep(1.4, 3.0, seen) : 0.0;
  float outer = mix(vRing.y, next, vShut);
  vRadius = vFace == 0 ? (side == 0 ? vRing.x : outer) : (vFace == 1 ? outer : vRing.x);
  float height = vRing.z - (vFace == 0 || side == 0 ? 0.0 : uBuild.z);
  vAt = vec3(sin(turn) * vRadius, height, -cos(turn) * vRadius);
  float depth = 1.0 + vAt.z;
  vec2 p = vec2(uEye.x * depth + uEye.z * vAt.x, (uEye.y - uEye.z * uEye.w) * depth + uEye.z * (uEye.w - height));
  gl_Position = vec4(2.0 * p.x / uView.x - depth, depth - 2.0 * p.y / uView.y, ((FAR + NEAR) * depth - 2.0 * FAR * NEAR) / (FAR - NEAR), depth);
  // The top of a disc wins where it meets its wall.
  if (vFace != 0) gl_Position.z += 0.0004 * depth;
}`;

export const ringFragmentShader = `${view}
in vec3 vAt;
in float vRadius;
in float vShut;
flat in int vFace;
flat in vec4 vRing;
// Place and radius of the orb on the screen.
uniform vec3 uOrb;
// Strength of the reflection.
uniform float uImage;
uniform float uShine;
out vec4 outColor;

// Two soft rays of light cross in the middle, like the shine on a DVD. Behind the middle they are wide and faint.
const vec2 RAYS = vec2(sin(radians(18.0)), cos(radians(18.0)));

float shine(vec2 outward, float behind) {
  vec2 across = outward.x * RAYS.y + vec2(-1.0, 1.0) * outward.y * RAYS.x;
  vec2 spread = across * across / mix(0.011, 0.045, behind);
  float light = dot(0.4 * exp(-2.4 * spread) + 0.6 / (1.0 + 1.3 * spread), vec2(1.0, 0.92));
  return light * mix(1.0, 0.36, behind);
}

// Matte green with lighter zones to each side and between the rays, and the rays on top.
vec3 surface(vec2 outward) {
  float x = abs(outward.x);
  float behind = smoothstep(-0.35, 0.35, outward.y);
  float ahead = 0.95 * smoothstep(0.42, 0.88, x) + 0.42 * exp(-pow((x - 0.15) / 0.075, 2.0));
  float zones = mix(ahead, 0.42 + 0.48 * smoothstep(0.3, 1.0, x), behind);
  float light = uShine * shine(outward, behind);
  vec3 c = mix(PINE, FERN, min(zones + 0.9 * smoothstep(0.08, 0.55, light) * (1.0 - behind), 1.0));
  return mix(c, MIST, mix(smoothstep(0.3, 1.05, light), light, behind));
}

float gapsUpTo(float rings) {
  return floor(rings) * uBuild.y + max(fract(rings) - 1.0 + uBuild.y, 0.0);
}

// The frosted surface scatters the orb and its trail: the farther away they are, the softer they look.
vec3 mirrorOrb(vec2 p) {
  float above = max((uEye.y - uOrb.y) / uEye.z - vAt.y, 0.0) * uEye.z / uOrb.z;
  vec2 q = (p - uOrb.xy) / uOrb.z - vec2(0.0, 2.0 * above);
  float blur = 1.0 + 0.12 * above;
  vec2 soft = q / (blur * vec2(1.0, 1.7));
  float under = max(q.y, 0.0);
  float scatter = blur + 0.11 * under;
  float streak = q.x / scatter;
  vec3 image = vec3(0.72, 1.0, 0.80) * 0.85 * exp(-dot(soft, soft)) / blur;
  image += GOLD * 0.95 * exp(-streak * streak - under / 8.0) * smoothstep(-1.0, 4.0, q.y) / scatter;
  return image * uImage;
}

void main() {
  vec3 toEye = normalize(vec3(-vAt.x, uEye.w - vAt.y, -1.0 - vAt.z));
  vec2 outward = vAt.xz / max(length(vAt.xz), 1e-4);
  vec2 p = uEye.xy + uEye.z * vec2(vAt.x / (1.0 + vAt.z), (uEye.w - vAt.y) / (1.0 + vAt.z) - uEye.w);
  float below = (p.y - limbAt(p.x)) / (uView.y * uZoom);
  vec2 slope = vec2(dFdx(vRadius), dFdy(vRadius));
  float footprint = max(length(slope), 1e-5);
  float fromEdge = max(min(vRadius - vRing.x, vRing.y - vRadius), 0.0);

  float grazing = pow(1.0 - toEye.y, 5.0);
  vec3 color;

  if (vFace == 0) {
    // A lifted ring catches more light.
    color = surface(outward) * (1.0 + 0.56 * vRing.z / uEye.w);
    color += grazing * mix(LEAF, vec3(1.0), 0.4) * 0.4 * energy(1.5 * abs(below) + 0.05);
    color += mirrorOrb(p);
    float line = max(1.2 * footprint, 0.0011);
    color *= 1.0 + 0.2 * (1.0 - smoothstep(0.5 * line, 1.3 * line, fromEdge)) * (1.0 - vShut);
  } else {
    float facing = max(dot(vFace == 1 ? outward : -outward, toEye.xz), 0.0);
    float depth = clamp((vRing.z - vAt.y) / uBuild.z, 0.0, 1.0);
    // The light comes from above, so a wall is always darker than the top next to it. In the distance the two become one.
    color = surface(outward) * mix(mix(0.32, 0.08, depth) * (0.5 + 0.5 * facing), 1.0, vShut);
    color += (beneath(vRadius) - SHADE) * (0.1 + 0.35 * depth * depth) * (1.0 - vShut);
    // The front edge melts into the glow below.
    if (vFace == 1 && vRing.y > RIM - 0.5 * uBuild.x) color = mix(surface(outward), underglow(0.0), smoothstep(0.0, 0.9, depth));
  }

  // Away from the edge the golden light takes the green of the discs.
  vec3 tint = mix(vec3(1.0), vec3(0.22, 0.80, 0.90), smoothstep(0.01, 0.07, abs(below)));
  color += spill(abs(below)) * tint * (below > 0.0 ? 1.0 : 0.5) * (vFace == 0 ? 1.0 : mix(0.2, 1.0, vShut));
  // The impact lights the discs around it in gold.
  float lamp = uImpact.y * exp(-vRadius / 0.27);
  color *= mix(vec3(1.0), vec3(1.25, 0.98, 0.34), min(1.3 * lamp, 1.0));
  color += LEAF * GOLD * (0.35 * uImpact.z * exp(-vRadius / 0.05) + 0.8 * lamp * lamp + 0.15 * lamp);
  color += GOLD * vRing.w * uImpact.x * (vFace == 0 ? 0.05 + 0.9 * exp(-fromEdge / (0.08 * uBuild.x)) : 0.12);
  float gaps = (gapsUpTo((vRadius + 0.6 * footprint) / uBuild.x) - gapsUpTo((vRadius - 0.6 * footprint) / uBuild.x)) * uBuild.x / (1.2 * footprint);
  color = mix(color, beneath(vRadius) + spill(abs(below)), gaps * min(3.0 * vShut, 1.0));
  color = mix(color, 1.0 - exp(-1.8 * color), smoothstep(0.5, 1.2, max(color.r, max(color.g, color.b))));
  outColor = vec4(color + (hash(gl_FragCoord.xy) - 0.5) / 255.0, step(vAt.z, 0.0));
}`;

// The haze lies behind all rings, so it is only drawn where no ring is.
export const hazeVertexShader = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 1.0, 1.0);
}`;

export const hazeShader = `${view}
uniform vec2 uResolution;
out vec4 outColor;

void main() {
  vec2 p = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) * uView / uResolution;
  float e = (limbAt(p.x) - p.y) / (uView.y * uZoom);
  float covering = 0.0;
  vec3 color = energy(e / uThin);
  if (e < 0.0) {
    float sky = uEye.y - uEye.z * uEye.w;
    float depth = uEye.z * uEye.w / max(p.y - sky, 1e-3);
    float radius = length(vec2((p.x - uEye.x) / uEye.z * depth, depth - 1.0));
    color = (1.0 - smoothstep(RIM - 0.02, RIM + 0.02, radius)) * beneath(radius) + spill(-e);
    float under = (p.y - frontAt(p.x)) / (uView.y * uZoom);
    if (under > -0.012) color = underglow(max(under, 0.0));
    covering = step(depth, 1.0);
  }
  outColor = vec4(color + (hash(gl_FragCoord.xy) - 0.5) / 255.0, covering);
}`;
