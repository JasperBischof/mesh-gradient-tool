import { MAX_POINTS } from './limits'

// Die Verzerrung wird auch auf die Punkte selbst angewendet (im Vertex-Shader).
// So liegt die Farbe eines Punkts immer genau unter seinem Anfasser.
const WARP = `
uniform float uWarp;
uniform float uWarpScale;
uniform float uSeed;

vec3 permute(vec3 x) { x = mod(x, 289.0); return mod((x * 34.0 + 1.0) * x, 289.0); }

// 2D-Simplex-Noise nach Ashima Arts / Ian McEwan (MIT)
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = x0.x > x0.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 a0 = x - floor(x + 0.5);
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

vec2 warp(vec2 p) {
  if (uWarp <= 0.0) return p;
  vec2 q = p * uWarpScale + vec2(uSeed, uSeed * 0.37);
  vec2 d = vec2(snoise(q), snoise(q + vec2(31.4, 17.7)));
  d += 0.4 * vec2(snoise(q * 1.9 + d * 0.5 + 5.2), snoise(q * 1.9 + d * 0.5 + 71.3));
  return p + d * uWarp;
}
`

const PAIRS = MAX_POINTS / 2

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uPos[${MAX_POINTS}];
uniform int uCount;
flat out vec4 vPos[${PAIRS}];
${WARP}
void main() {
  for (int i = 0; i < ${PAIRS}; i++) {
    vPos[i] = vec4(
      i * 2 < uCount ? warp(uPos[i * 2]) : vec2(0.0),
      i * 2 + 1 < uCount ? warp(uPos[i * 2 + 1]) : vec2(0.0));
  }
  vec2 c = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  gl_Position = vec4(c, 0.0, 1.0);
}`

export const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
flat in vec4 vPos[${PAIRS}];
out vec4 outColor;

uniform float uHeight;   // Höhe der Zeichenfläche in Pixeln
uniform vec4 uFrame;     // Rahmen in Pixeln: x, y, Breite, Höhe
uniform int uCount;
uniform vec4 uColor[${MAX_POINTS}]; // OKLab, Radius
uniform vec3 uBackground; // OKLab
uniform float uNoise;
uniform float uGrain;
uniform bool uGrainColor;
uniform vec3 uAdjust;    // Helligkeit, Kontrast, Sättigung
${WARP}

vec3 oklabToSrgb(vec3 c) {
  vec3 lms = vec3(
    c.x + 0.3963377774 * c.y + 0.2158037573 * c.z,
    c.x - 0.1055613458 * c.y - 0.0638541728 * c.z,
    c.x - 0.0894841775 * c.y - 1.2914855480 * c.z);
  lms = lms * lms * lms;
  vec3 rgb = clamp(vec3(
    dot(lms, vec3(4.0767416621, -3.3077115913, 0.2309699292)),
    dot(lms, vec3(-1.2684380046, 2.6097574011, -0.3413193965)),
    dot(lms, vec3(-0.0041960863, -0.7034186147, 1.7076147010))), 0.0, 1.0);
  return mix(rgb * 12.92, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, rgb));
}

// Ganzzahliger PCG-Hash: auf jeder GPU gleich und ohne sichtbare Muster
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}

// Dreiecksverteilung, -1 bis 1
vec3 grain(vec2 cell, uint salt) {
  uvec2 c = uvec2(ivec2(cell) + 65536);
  vec3 a = vec3(pcg(uvec3(c, salt))) / 4294967295.0;
  vec3 b = vec3(pcg(uvec3(c, salt + 1u))) / 4294967295.0;
  return a + b - 1.0;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) - uFrame.xy;
  vec2 q = warp((px - uFrame.zw * 0.5) / uFrame.w);

  float total = 0.25;
  vec3 lab = uBackground * total;
  for (int i = 0; i < uCount; i++) {
    vec2 pos = (i & 1) == 0 ? vPos[i >> 1].xy : vPos[i >> 1].zw;
    vec2 d = q - pos;
    float r = uColor[i].w;
    float g = exp(-2.0 * dot(d, d) / (r * r));
    float w = g / (1.25 - g);
    lab += uColor[i].xyz * w;
    total += w;
  }
  vec3 rgb = oklabToSrgb(lab / total);

  rgb += uAdjust.x * 0.5;
  rgb = clamp((rgb - 0.5) * (uAdjust.y < 0.0 ? 1.0 + uAdjust.y : 1.0 + uAdjust.y * 1.5) + 0.5, 0.0, 1.0);
  float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  rgb = mix(vec3(luma), rgb, 1.0 + uAdjust.z);

  vec2 pixel = floor(px);
  if (uNoise > 0.0) {
    vec3 n = grain(floor(pixel / uGrain), 11u);
    rgb += (uGrainColor ? n : n.xxx) * uNoise * 0.4;
  }
  rgb += grain(pixel, 97u) / 255.0;
  outColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}`
