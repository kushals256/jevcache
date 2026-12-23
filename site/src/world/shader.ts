/**
 * The whole world is one fragment shader, drawn at low resolution and ordered-dithered to the site palette.
 *
 * Night is a sea and a city on a sheet that can roll up into a tube. The gate stands at z = 0 and the
 * model's tower at z = L, so rolling the sheet brings the tower over the gate.
 * Day is a floor of cloud that can only be reached, or seen, through the gate's opening.
 *
 * Colour is carried as (value, pinkness, daylight) and only becomes a palette entry at the very end.
 * night and day are each inlined once: calling them from several branches made some drivers take
 * many seconds to compile this.
 */
export const VERTEX = `#version 300 es
layout(location = 0) in vec2 corner;
void main() { gl_Position = vec4(corner, 0, 1); }`

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 res;
uniform float t, k, day, beam, fov, flash, veil, busy, lamp, hold;
uniform vec2 shift;
uniform vec4 hush, light, trail;
uniform vec3 ro;
uniform mat3 cam;
out vec4 o;

const float C = 27.;
#ifdef BOARD // the picture above the four checks: the same world with the tower nearer and nobody else's questions
const float L = 560.;
#else
const float L = 1000.;
#endif
const vec3 LAMP = vec3(21.4, 46.8, 0.);

// ---- noise
float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 3.7 + p.y); }
float h3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y);
}
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + 1.), f.x), f.y), f.z);
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + 17.; a *= .5; } return s; }
float fb3(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n3(p); p = p * 2.04 + 9.; a *= .5; } return s; }
float box(vec3 p, vec3 b) { p = abs(p) - b; return length(max(p, 0.)) + min(max(p.x, max(p.y, p.z)), 0.); }
float smax(float a, float b, float r) { float h = max(r - abs(a - b), 0.) / r; return max(a, b) + h * h * r * .25; }

// ---- the rolling sheet. Radius and the tower's place on it are worked out once per pixel in main.
float R, turnS, turnC;
vec3 foot;
vec3 unroll(vec3 p) {
  if (k < 2e-5) return p;
  vec2 q = vec2(p.z, R - p.y);
  return vec3(p.x, R - length(q), R * atan(q.x, q.y));
}
float seaHit(vec3 p, vec3 d) {
  if (k < 2e-5) return d.y < -1e-5 ? -p.y / d.y : 1e9;
  float a = dot(d.yz, d.yz), b = p.z * d.z + (p.y - R) * d.y, c = p.z * p.z + p.y * p.y - 2. * p.y * R, s = sqrt(max(b * b - a * c, 0.));
  return b > 0. ? -c / (b + s) : (-b + s) / a;
}
vec3 toTower(vec3 p) { vec3 q = p - foot; return vec3(q.x, q.y * turnC - q.z * turnS, q.y * turnS + q.z * turnC); }

// ---- things that stand in the world
// The gate is the logo's arch: slanted lintel, round left corner.
float aperture(vec2 p) { float a = abs(p.x) - 17., b = (p.y - 35. - p.x * .27) * .965; return p.x < 0. ? smax(a, b, 13.) : max(a, b); }
float gate(vec3 p) { float d = aperture(p.xy); return max(max(max(d - 5.5, -d), abs(p.z) - 4.), -p.y - 3.); }
float tower(vec3 q) {
  float d = min(box(q - vec3(0, 60, 0), vec3(54, 66, 54)), box(q - vec3(0, 170, 0), vec3(45, 60, 45)));
  d = min(d, min(box(q - vec3(0, 280, 0), vec3(35, 60, 35)), box(q - vec3(0, 380, 0), vec3(25, 50, 25))));
  return min(d, min(box(q - vec3(0, 465, 0), vec3(15, 45, 15)), box(q - vec3(0, 530, 0), vec3(5, 34, 5))));
}
float blockH(vec2 id) {
  vec2 c = (id + .5) * C;
  float away = smoothstep(115., 260., length(c)) * smoothstep(80., 190., length(c - vec2(0, L)));
  float side = smoothstep(20., 48., abs(c.x) - 66. * smoothstep(420., 640., c.y) * smoothstep(1000., 900., c.y));
  float m = smoothstep(.36, .62, n2(id * .23 + 4.)), r = h1(id + 7.);
  return r < .22 ? 0. : away * side * m * (8. + r * r * 74. + smoothstep(80., 420., abs(c.x)) * 34. * r);
}
float city(vec3 f) {
  if (abs(f.z) > L * 1.12) return 1e3;
  if (f.y > 122.) return f.y - 118.;
  vec2 id = floor(f.xz / C), l = (fract(f.xz / C) - .5) * C;
  float h = blockH(id), w = 6. + 5. * h1(id + 3.), d = h > 0. ? box(vec3(l.x, f.y - h * .5, l.y), vec3(w, h * .5, w)) : 1e3;
  vec2 e = C * .5 - abs(l);
  return min(d, min(e.x, e.y) + 2.);
}
// Everyone else's questions: small lights running to the model and back.
float runners(vec3 f, out float id) {
  float ln = floor(f.x / 13.); id = ln;
  float dir = mod(ln, 2.) < .5 ? 1. : -1., y = 7. + 16. * h1(vec2(ln, 2.)), sp = 84. + 60. * h1(vec2(ln, 9.));
#ifdef BOARD
  return 1e3;
#endif
  if (abs(ln + .5) > 4. || abs(f.z - L * .5) > L * .44) return 1e3;
  float z = mod(f.z - dir * t * sp * .5, sp) - sp * .5;
  return box(vec3(f.x - (ln + .5) * 13., f.y - y, z), vec3(.42, .42, 5.));
}

int mat; float lane; // what the last call to map() was closest to
float map(vec3 p) {
  vec3 f = unroll(p); float d = gate(p), a, i; mat = 1;
  a = tower(toTower(p)); if (a < d) { d = a; mat = 2; }
  a = city(f) * .82; if (a < d) { d = a; mat = 3; }
  a = runners(f, i) * .85; if (a < d) { d = a; mat = 4; lane = i; }
  a = box(p - LAMP, vec3(1.7)); if (a < d) { d = a; mat = 5; }
  return d;
}
vec3 normal(vec3 p, float e) {
  vec3 n = vec3(0);
  for (int i = 0; i < 4; i++) { vec3 h = 2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.; n += h * map(p + h * e); }
  return normalize(n);
}

// ---- night
vec3 nightSky(vec3 d) {
  float up = max(d.y, 0.), v = .2 * exp(-up * 4.5); vec2 q = vec2(atan(d.x, d.z) * 1.7, d.y * 2.4);
  float a = fbm(q * vec2(1.3, 2.6) + vec2(t * .012, -t * .006)), c = fbm(q * 2.1 + a * 2.6 + 5.);
  float band = exp(-pow((d.y - .36 - .17 * sin(q.x * 1.3 + 1.)) * 3.1, 2.));
  v += band * smoothstep(.36, .78, c) * .5;
  vec2 s = floor(vec2(atan(d.x, d.z), asin(clamp(d.y, -1., 1.))) * 210.); float r = h1(s);
  if (r > .9955) v += (.45 + .5 * h1(s + 5.)) * (.65 + .35 * sin(t * 2. + r * 9e3));
  return vec3(v, smoothstep(.5, .72, a) * band, 0);
}
// Haze lit by the tower, integrated coarsely along the ray.
vec3 towerHaze(vec3 p, vec3 d, float far) {
  vec3 a = toTower(p), b = toTower(p + d) - a;
  float w = min(max(-(a.x * b.x + a.z * b.z) / max(b.x * b.x + b.z * b.z, 1e-4), 0.), far); vec3 c = a + b * w;
  float m = exp(-length(c.xz) * .0085) * smoothstep(-60., 80., c.y) * smoothstep(760., 380., c.y) * smoothstep(.12, .6, length(b.xz));
  return vec3(m * (.36 + busy * .16), m, 0);
}
float fogAt(float s) { return 1. - exp(-s * .0011 * (1. - k * 215.)); }
vec3 stone(vec3 p, vec3 n) { // dark, with daylight catching the inner edge
  float a = aperture(p.xy), inner = smoothstep(3., 0., a), side = abs(n.z);
  vec2 b = vec2(p.x + step(1., mod(p.y / 4., 2.)) * 4., p.y); float seam = step(.9, max(fract(b.x / 8.), fract(b.y / 4.)));
  float v = .07 + seam * .07 * side + (1. - side) * .2 + inner * .34 * side;
  if (side < .6 && a < 1.) v = .62;
  if (abs(n.x) > .6 && p.x < -17. || n.y > .5) v = max(v, .42);
  return vec3(v + flash * .5, exp(-length(p - LAMP) * mix(.09, .055, lamp)), 0);
}
vec3 surface(vec3 p, float s, int m) {
  if (m == 5) return vec3(.7 + lamp * .3, 1. - lamp * .75, 0);
  if (m == 4) return vec3(light.w > 0. ? .6 : .94, mod(lane, 2.) < .5 ? 1. : 0., 0);
  vec3 n = normal(p, .02 + s * .0006), c;
  if (m == 1) c = stone(p, n);
  else if (m == 2) {
    vec3 q = toTower(p); float fl = floor(q.y / 7.), gap = step(.78, fract(q.y / 7.)); vec2 u = abs(n.x) > .6 ? vec2(q.z, q.y) : q.xy;
    float r = h1(vec2(floor(u.x / 5.), fl) + floor(t * 1.4 + h1(vec2(fl, floor(u.x / 5.))) * 9.) * .37);
    float lit = step(.6 - busy * .22, r) * step(.2, fract(u.x / 5.)) * (1. - gap), face = abs(n.x) > .6 ? .27 : .44;
    float v = gap > .5 ? .14 : face + lit * .42;
    v += busy * smoothstep(26., 0., abs(q.y - fract(t * .42) * 620.)) * .55; // a floor-by-floor sweep while it works
    c = vec3(mix(v + smoothstep(480., 560., q.y) * .4, .34, fogAt(s) * .45), 1, 0);
  } else {
    vec3 f = unroll(p); vec2 id = floor(f.xz / C); float hh = blockH(id), top = step(hh - .4, f.y); vec2 u = vec2(abs(n.x) > .6 ? f.z : f.x, f.y);
    float w = step(.8, h1(floor(u / vec2(2.6, 4.)) + id * 7.)) * step(.35, fract(u.x / 2.6)) * step(.4, fract(u.y / 4.)) * (1. - top);
    float T = exp(-abs(f.z - L) * .0042), v = (abs(n.x) > .6 ? .1 : .19) + top * .2 + smoothstep(3., 0., hh - f.y) * .13 + w * .5 + T * .2;
    c = vec3(mix(v, .17 + T * .16, fogAt(s)), mix(max(T * 1.5 - .15, w * step(.72, h1(id + 1.))), T, fogAt(s)), 0);
  }
  // The question lights whatever it passes.
  if (light.w > 0.) { vec3 q = light.xyz - p; float d = length(q), e = light.w * exp(-d * .028) * (.25 + .75 * max(dot(n, q / d), 0.)); c.x += e * .62; c.y = mix(c.y, trail.w, min(e * 2.2, 1.)); }
  return c;
}
vec3 water(vec3 q, vec3 f, vec3 d, float s) { // ripples stretch the reflections, and lanes of light run under the questions
  float w = n2(vec2(f.x * .09, f.z * .5 + t * .7)) - .5, w2 = n2(vec2(f.x * .35 + 9., f.z * 1.3 - t * .9)) - .5;
  float T = exp(-length(f.xz - vec2(0, L)) * .006), crest = smoothstep(.3, .47, w * .6 + w2 * .62 + .08);
  float ap = exp(-max(abs(f.x) - 16. - abs(f.z) * .12, 0.) * .16) * exp(-abs(f.z) * .02);
  vec3 c = vec3(.05 + crest * .13 + ap * (.34 + crest * .4) * (1. - k * 60.) + T * (.16 + crest * .35), T * 1.4, 0);
#ifndef BOARD
  if (abs(f.x) < 65. && f.z > 24. && f.z < L - 40.) c.x += smoothstep(.55, .1, abs(fract(f.x / 13.) - .5) * 13.) * .24;
#endif
  c.xy = mix(c.xy, vec2(.17 + T * .2, T), fogAt(s));
  if (light.w > 0.) { // the question's own streak across the water
    vec3 v = light.xyz - q, r = reflect(d, normalize(vec3(w * .34, 1, w2 * .3))); float l = length(v);
    float e = light.w * (pow(max(dot(v / l, r), 0.), 34.) * exp(-l * .009) * .8 + exp(-l * .075) * .4); c.x += e; c.y = mix(c.y, trail.w, min(e * 2.6, 1.)); }
  return c;
}

// ---- day
float cloud(vec3 q) {
  float l = length(q.xz), base = -30. + smoothstep(20., 90., l) * 6. + smoothstep(120., 620., l) * (n2(q.xz * .0052 + 2.) - .3) * 95.;
  return fb3(q * vec3(.021, .027, .021) + vec3(0, 0, t * .02)) - .44 - (q.y - base) * .011;
}
vec3 dayWorld(vec3 p, vec3 d) {
  float up = d.y, v = mix(.2, .74, exp(-max(up, 0.) * 2.6)), pk = smoothstep(.34, 0., abs(up - .06)) * .95;
  float w = fbm(d.xz / (max(up, 0.) + .16) * 1.15 + vec2(t * .008, 3.)); v += smoothstep(.5, .72, w) * .5 * smoothstep(.03, .3, up); pk *= 1. - smoothstep(.52, .7, w) * .6;
  // The cloud floor is a volume, with big heaps far off and a hollow where the gate stands.
  const float top = 64.; float T = 1., acc = 0., shade = 0., dist = 0., s = p.y > top ? (d.y < -1e-3 ? (top - p.y) / d.y : 1e9) : 0.;
  if (s < 1500.) {
    s += h1(gl_FragCoord.xy) * 4.;
    for (int i = 0; i < 84; i++) {
      vec3 q = p + d * s; if (T < .04 || s > 1500. || (q.y > top && d.y > 0.) || q.y < -90.) break;
      float den = cloud(q);
      if (den > 0.) { float a = 1. - exp(-den * .9 * (3. + s * .014)), li = clamp(.5 + (den - cloud(q + vec3(9., 15., -7.))) * 2.1, 0., 1.); acc += T * a * li; shade += T * a; dist += T * a * s; T *= 1. - a; }
      s += max(2.5, -den * 26.) + s * .017;
    }
  }
  float c = shade > 0. ? acc / shade : 0., f = shade > 0. ? 1. - exp(-(dist / shade) * .0011) : 0.;
  return vec3(mix(mix(.12 + c * .8, .7, f), v, T), mix(mix(smoothstep(.62, .3, c) * .5, .8, f * f), pk, T), 1);
}

// How far along a ray the gate's opening is, or 1e9.
float through(vec3 p, vec3 d) { if (abs(d.z) < 1e-5) return 1e9; float s = -p.z / d.z; if (s < 1e-3) return 1e9; vec3 q = p + d * s; return q.y > -3. && aperture(q.xy) < 0. ? s : 1e9; }

float bayer(ivec2 p) { ivec2 q = p & 7; int x = q.x ^ q.y; return (float(((x & 1) << 5) | ((q.y & 1) << 4) | ((x & 2) << 2) | ((q.y & 2) << 1) | ((x & 4) >> 1) | ((q.y & 4) >> 2)) + .5) / 64.; }
vec3 hex(int h) { return vec3(float((h >> 16) & 255), float((h >> 8) & 255), float(h & 255)) / 255.; }
const int NIGHT_BLUE[10] = int[10](0x050505, 0x070a14, 0x0c1428, 0x172645, 0x2b437c, 0x5277c8, 0x94b8ff, 0xbfd4ff, 0xdfe9ff, 0xf3f3ef);
const int NIGHT_PINK[10] = int[10](0x050505, 0x120810, 0x26101d, 0x4a2238, 0x7d4560, 0xc97f9b, 0xffb6d0, 0xffd3e0, 0xffe3ec, 0xf3f3ef);
const int DAY_BLUE[10] = int[10](0x4a6fc4, 0x5f86d8, 0x7397e0, 0x83a6ee, 0x94b8ff, 0xa9c6ff, 0xbfd4ff, 0xdfe9ff, 0xf3f3ef, 0xf3f3ef);
const int DAY_PINK[10] = int[10](0x7397e0, 0x94b8ff, 0xb0b6f4, 0xc9c4ec, 0xe6bcdc, 0xffb6d0, 0xffd3e0, 0xffe3ec, 0xf3f3ef, 0xf3f3ef);

void main() {
  float half_ = sin(L * k * .5); R = 1. / max(k, 1e-6); turnS = sin(L * k); turnC = cos(L * k);
  foot = k < 2e-5 ? vec3(0, 0, L) : vec3(0, 2. * R * half_ * half_, R * turnS);

  vec2 uv = (gl_FragCoord.xy * 2. - res) / res.y;
  vec3 view = normalize(cam * vec3((uv - shift) * fov, 1.)), p = ro, d = view, c = vec3(0), from = ro;
  float g = through(p, d), depth = 1e9; bool dark = day < .5, bright = !dark;

  if (bright) { // on the cloud side: the gate stands in mist, and the night shows through it
    float s = .02; bool hit = false;
    for (int i = 0; i < 80; i++) { vec3 q = p + d * s; float m = min(gate(q), box(q - LAMP, vec3(1.7))); if (m < .01 + s * .001) { hit = true; break; } s += m; if (s > 700.) break; }
    vec3 q = p + d * (hit ? s : min(g, 1e4));
    bool mist = q.y - 5. + 11. * fbm(vec2(q.x + q.z, q.y) * .16 + t * .05) < 3.5;
    if (hit && !mist) { bright = false; vec2 e = vec2(1, -1) * (.02 + s * .0006);
      if (box(q - LAMP, vec3(1.7)) < .5) c = vec3(.7, 1, 1);
      else c = vec3(stone(q, normalize(e.xyy * gate(q + e.xyy) + e.yyx * gate(q + e.yyx) + e.yxy * gate(q + e.yxy) + e.xxx * gate(q + e.xxx))).x * .75, 0, 0); }
    else if (!hit && g < 1e8 && !mist) { bright = false; dark = true; p += d * (g + .05); g = 1e9; }
  }

  if (dark) {
    vec3 under = vec3(0); float gloss = 0.;
    for (int b = 0; b < 2; b++) { // the view, then one bounce off the water near the gate
      float sea = seaHit(p, d), far = g < 1e8 ? g : min(sea, 2300.), s = .02; int hit = 0, steps = b == 0 ? 150 : 46;
      for (int i = 0; i < steps; i++) { float m = map(p + d * s); if (m < .01 + s * .0011) { hit = mat; break; } s += m; if (s > far) break; }
      if (hit == 0 && g < 1e8) { bright = true; from = p + d * g; break; }

      float end = hit > 0 ? s : far; vec3 q = p + d * sea, f = unroll(q), z; bool wet = hit == 0 && sea < 2400. && abs(f.z) < L * 1.12;
      z = hit > 0 ? surface(p + d * s, s, hit) : wet ? water(q, f, d, sea) : nightSky(d);
      vec3 haze = towerHaze(p, d, end), toLamp = LAMP - p; float a = max(dot(toLamp, d), 0.), glow = a < end + 4. ? exp(-length(toLamp - d * a) * mix(.2, .11, lamp)) * mix(.5, .85, lamp) : 0.;
      z = vec3(z.x + haze.x * (1. - z.x) + glow, clamp(max(z.y * step(.02, z.x), haze.y * 1.5 + glow * 2.), 0., 1.), 0);
      if (beam > 0.) { // light falling from the tower's tip into the gate
        vec3 e = p - vec3(0, 10, 0); vec3 at = vec3(0, 10. + clamp((e.y - dot(e, d) * d.y) / max(1. - d.y * d.y, 1e-3), 0., 600.), 0);
        float w = max(dot(at - p, d), 0.), r = length(p + d * w - at), core = step(at.y, 76.) * step(76. - beam * 78., at.y);
        if (w < end + 6.) { float l = core * (smoothstep(1.5, .8, r) + exp(-r * .2) * .55); z.x += l; z.y = max(z.y, min(l * 1.6, 1.)); }
      }

      if (b == 1) { z.x *= .72 * gloss; c = vec3(max(under.x * .8, z.x), z.x > under.x * .8 ? z.y : under.y, 0); break; }
      c = z; depth = hit > 0 ? s : wet ? sea : 1e9;
      if (!wet || sea > 420. || day > .5) break;
      vec3 up = k < 2e-5 ? vec3(0, 1, 0) : normalize(vec3(0, R - q.y, -q.z)); float wx = n2(vec2(f.x * .12 + 3., f.z * .55 + t * .8)) - .5, wz = n2(vec2(f.x * .1, f.z * .8 - t * .7)) - .5;
      under = c; gloss = mix(.92, .55, clamp(-d.y * 1.6, 0., 1.)); d = normalize(reflect(d, up) + vec3(wx * .16, wz * .1, 0));
      float gg = through(q, d);
      if (gg < 200.) { float l = (n2(vec2(f.x * .3, f.z * 1.7 + t)) > .34 ? .7 - gg * .001 : .3) * gloss; if (l > under.x * .8) c = vec3(l, 0, 0); else c.x = under.x * .8; break; }
      p = q + up * .1; g = 1e9;
    }
  }
  if (bright) c = dayWorld(from, view);

#ifndef BOARD // Hold back light behind the words and the header.
  if (c.z < .5) c.x *= (1. - hold * .9 * smoothstep(1., .45, length((uv - hush.xy) / hush.zw))) * (1. - .8 * smoothstep(.76, .94, uv.y));
#endif

  if (light.w > 0.) { // the question itself: a square block with a tail, always a few pixels wide
    vec3 e = ro - light.xyz; float bb = dot(trail.xyz, trail.xyz), bd = dot(trail.xyz, view), ev = dot(e, view);
    float h = clamp((dot(e, trail.xyz) - bd * ev) / max(bb - bd * bd, 1e-3), 0., 1.), w = bd * h - ev;
    if (w > 1. && w < depth + 3.) {
      float r = length(e + view * w - trail.xyz * h), thin = max(.45, w * fov * 1.7 / res.y), tail = smoothstep(thin * 1.6, thin * .6, r) * (1. - h) * .8;
      float l = light.w * max(tail, exp(-r * .13) * .6 * (1. - h * .8));
      if (c.z < .5) { c.x += l; c.y = mix(c.y, trail.w, min(l * 1.8, 1.)); } else if (tail * light.w > .3) c = vec3(.56, trail.w, 0);
    }
    vec3 q = (light.xyz - ro) * cam; // where it lands on the screen, snapped to whole pixels
    if (q.z > 1. && length(e) < depth + 6.) {
      vec2 off = abs(gl_FragCoord.xy - floor(((q.xy / (q.z * fov) + shift) * res.y + res) * .5) - .5); float n = floor(clamp(1.3 * res.y / (q.z * fov), 3., 5.) * light.w + .01), m = max(off.x, off.y);
      if (m <= n) c = vec3(m < n ? mix(1., 2. / 3., step(.5, trail.w)) : 5. / 9., step(.5, trail.w), 0);
    }
  }

  c.x += flash * (c.z > .5 ? .9 : .4);
  ivec2 at = ivec2(gl_FragCoord.xy);
  if (day > .5) { if (c.z < .5 && veil > bayer(at.yx)) c = vec3(4. / 9., 0, 1); }
  else if (c.z > .5 && veil > .3 * bayer(at.yx)) c = vec3(max(5. + c.x * 2.25, 3. + c.x * 6.75) / 9., c.y, 0); // the same daylight in the night's colors, so it can dim to ink
  c = vec3(mix(c.x, c.z > .5 ? 4. / 9. : day > .5 ? c.x : 0., veil), c.y * (1. - veil), c.z);
  float v = clamp(c.x, 0., 1.) * 9.; int i = min(int(v) + (fract(v) > bayer(at) ? 1 : 0), 9); bool pink = c.y > bayer(at.yx + ivec2(3, 5));
  o = vec4(hex(c.z > .5 ? (pink ? DAY_PINK[i] : DAY_BLUE[i]) : (pink ? NIGHT_PINK[i] : NIGHT_BLUE[i])), 1);
}`
