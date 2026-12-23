/**
 * The flight on the home page, measured in screens of scrolling from the top.
 *
 * Nothing in here touches the DOM or WebGL. The same numbers lay out the captions,
 * drive the live scene and place the camera for the still images.
 */
import { clamp, ease, ramp } from "./pixels"

/** Distance from the gate (MorrowCache) to the tower (the model). */
const ROUTE = 1000

/** Screens of scrolling before the reading part begins. */
export const FLIGHT = 13.6

/** When each caption can be read. The page text for each one lives in Home.tsx. */
export const BEATS = {
  hero: [-1, 0.52],
  gate: [0.86, 1.78],
  trip: [2.35, 4.02],
  paid: [4.98, 6.2],
  again: [7.44, 8.62],
  here: [9.3, 10.55],
  back: [12.08, 13.12],
} as const satisfies Record<string, readonly [number, number]>
export type Beat = keyof typeof BEATS

/** How long a caption takes to appear or leave, in screens. */
export const FADE = 0.17

type Row = readonly number[]

/** Smooth path through rows of [at, ...values]. Monotone cubic, so nothing overshoots between rows. */
function track(rows: readonly Row[]) {
  const last = rows.length - 1
  const slopes = rows.map((row, i) =>
    row.map((value, c) => {
      if (!c || !i || i === last) return 0
      const before = (value - rows[i - 1][c]) / (row[0] - rows[i - 1][0])
      const after = (rows[i + 1][c] - value) / (rows[i + 1][0] - row[0])
      return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
    }),
  )
  return (at: number) => {
    let i = 0
    while (i < last - 1 && at > rows[i + 1][0]) i++
    const a = rows[i]
    const b = rows[i + 1]
    const span = b[0] - a[0]
    const u = clamp((at - a[0]) / span)
    const u2 = u * u
    const u3 = u2 * u
    return a.map(
      (value, c) =>
        value * (2 * u3 - 3 * u2 + 1) +
        slopes[i][c] * span * (u3 - 2 * u2 + u) +
        b[c] * (3 * u2 - 2 * u3) +
        slopes[i + 1][c] * span * (u3 - u2),
    )
  }
}

/** 1 while v is between a and b, easing in and out over e. */
const between = (v: number, a: number, b: number, e: number) => clamp(Math.min((v - a) / e, (b - v) / e))

// prettier-ignore
const camera = track([
  // at      x    up     z    yaw  pitch  roll  lens  fold beam
  [ 0.00,  -31,   12,  -66,  .00,   .24,    0,  .62,    0,   0],
  [ 0.50,  -29,   13,  -65,  .00,   .25,    0,  .62,    0,   0],
  [ 1.30,  -27,   13,  -62,  .00,   .27,    0,  .70,    0,   0],
  [ 1.76,  -24,   15,  -60,  .00,   .26,    0,  .72,    0,   0],
  [ 2.32,    0,   66,  -40,  .00,  -.04,    0,  .74,    0,   0],
  [ 3.04,    0,   46,  120,  .00,   .04,  .05,  .92,    0,   0],
  [ 4.00,    0,   30,  470,  .00,   .16, -.04,  .92,    0,   0],
  [ 4.96,  -10,   14,  700,  .05,   .50,    0,  .84,    0,   0],
  [ 6.04,  -62,   10,  838,  .37,  1.00,  .04,  .84,    0,   0],
  [ 6.64,  -20,   40,  740,  .04,   .30,    0,  .86,    0,   0],
  [ 7.48,  -34,    9,  -88,  .00,   .24,    0,  .74,    0,   0],
  [ 8.20,  -36,    8,  -92,  .00,   .27,    0,  .76,  .02,   0],
  [ 9.40,  -40,    7,  -98,  .00,   .48,    0,  .96,  .62,   0],
  [10.24,  -44,    7, -112,  .03,   .56,    0, 1.02,    1,   0],
  [10.72,  -30,    8, -100,  .05,   .48,    0,  .96,    1,   1],
  [11.44,    0,   16,  -14,  .00,   .06,    0,  .80,    1,   1],
  [11.62,    0,   17,    6,  .00,   .04,    0,  .84,    1,   1],
  [12.04,   16,   42,   90,  .90,   .00,  .06,  .86,    1,   1],
  [12.64,   26,   33,   84, 3.10,  -.02,    0,  .66,    1,   1],
  [13.00,   26,   32,   80, 3.12,  -.01,    0,  .66,    1,   1],
])

/**
 * Narrow screens. The lens is wider, and the picture slides on the screen (without tilting the camera) so
 * that the gate stands clear of the words: under them at the start, above them after that.
 */
// prettier-ignore
const narrow = track([
  // at   lens  center  right    up   center brings the gate to the middle, right moves it from there in
  [ 0.00, 2.07,  -.36,   .45,  -.38], // half-widths, up moves it in half-heights
  [ 0.60, 2.07,  -.35,   .45,  -.38],
  [ 1.30, 1.50,  -.41,   .22,   .20],
  [ 1.76, 1.50,  -.37,   .22,   .18],
  [ 2.32, 1.50,   .00,   .00,   .16],
  [ 6.64, 1.50,   .00,   .00,   .16],
  [ 7.48, 1.50,  -.35,   .36,   .22],
  [ 8.20, 1.50,  -.34,   .36,   .22],
  [ 9.40, 1.50,  -.32,   .32,   .22],
  [10.40, 1.50,  -.25,   .30,   .22],
  [11.10, 1.50,   .00,   .00,   .00],
  [12.04, 1.50,   .00,   .00,   .00],
  [12.64, 1.50,  -.10,  -.22,   .20],
  [13.60, 1.50,  -.10,  -.22,   .20],
])

/**
 * The questions you follow. The first is pink and goes all the way to the model, comes home blue
 * as an answer, and is kept at the gate. The second one waits at the gate and is answered there.
 */
// prettier-ignore
const firstQuestion = track([
  // at     x   up     z  bright pink
  [0.56,  22,   8,  -52,   0,   1],
  [0.70,  16,   9,  -46,   1,   1],
  [1.30,  -2,  15,  -14,   1,   1],
  [1.82,   0,  16,   -9,   1,   1],
  [2.32,  12,  19,   74,   1,   1],
  [3.04,  19,  20,  222,   1,   1],
  [4.00,  19,  20,  574,   1,   1],
  [4.66,  14,  20,  836,   1,   1],
  [4.94,   0,  20,  944,   0,   1],
])
// prettier-ignore
const firstAnswer = track([
  [6.10,   4,  22,  940,   0,   0],
  [6.26,   6,  22,  916,   1,   0],
  [6.64,   8,  22,  822,   1,   0],
  [6.98,   3,  18,  470,   1,   0],
  [7.26,  -8,  13,   84,   1,   0],
  [7.42,  -4,  16,    3,   1,   0],
  [7.58,  16,  42,   -3,   0,   0],
])
// prettier-ignore
const secondQuestion = track([
  [ 7.60,  36,   7,  -62,   0,   1],
  [ 7.70,  30,   8,  -56,   1,   1],
  [ 8.36,   0,  15,  -15,   1,   1],
  [10.60,  -4,  16,  -14,   1,   1],
  [11.00,  -2,  17,  -10,   1,   0],
  [11.42,   0,  18,    4,   1,   0],
  [11.56,   0,  19,   16,   0,   0],
])

export type Frame = {
  ro: readonly number[]
  cam: readonly number[]
  fov: number
  /** How far the picture slides on the screen, right and up, in half-screens of height. */
  shift: readonly number[]
  /** Curvature of the sheet the sea and city sit on. */
  k: number
  day: number
  beam: number
  flash: number
  /** 1 hides the scene behind flat blue (day) or flat ink (night), so the page can meet it without an edge. */
  veil: number
  /** 1 while the model is working on an answer. */
  busy: number
  /** 1 once the gate holds a stored answer. */
  lamp: number
  /** Where the scene holds back light so words stay readable, and how much. Centre x, y and reach x, y in half-screens of height. */
  hush: readonly number[]
  hold: number
  light: readonly number[]
  trail: readonly number[]
}

export type View = {
  /** Width divided by height. */
  aspect: number
  /** Pointer position, -1 to 1, already smoothed. */
  look?: readonly [number, number]
  /** Seconds, for the slow drift that keeps a resting view alive. */
  time?: number
  /** Progress through the closing scene, 0 to 1. Set only there. */
  finale?: number
}

/** Everything the shader needs for one moment of the flight. */
export function frame(at: number, { aspect, look = [0, 0], time = 0, finale }: View): Frame {
  const closing = finale !== undefined
  const tall = aspect < 1
  let [, x, up, z, yaw, pitch, roll, lens, fold, beam] = camera(at)
  let shift = [0, 0]
  if (tall) {
    const [, wider, center, right, above] = narrow(at)
    const fit = Math.max(1, 0.53 / aspect) // very tall screens run out of width first
    lens *= wider * fit
    shift = [center / fit + right * aspect, closing ? -0.04 : above]
  }
  yaw += look[0] * 0.07 + Math.sin(time * 0.21) * 0.006
  pitch += -look[1] * 0.05 + Math.sin(time * 0.17 + 1) * 0.004
  up += Math.sin(time * 0.29) * 0.35

  const day = at > 11.2 && z > 0 ? 1 : 0
  const curve = (fold * Math.PI) / ROUTE
  const k = day ? 0 : curve
  const [sy, cy, sp, cp, sr, cr] = [yaw, pitch, roll].flatMap((a) => [Math.sin(a), Math.cos(a)])
  const level = [cy, 0, -sy]
  const lift = [-sy * sp, cp, -cy * sp]
  const axes = [
    level.map((v, i) => v * cr + lift[i] * sr),
    lift.map((v, i) => v * cr - level[i] * sr),
    [sy * cp, sp, cy * cp],
  ]

  // The camera and the lights are placed on the flat map, then carried along as the map rolls up.
  const angle = z * k
  const bend = ([a, b, c]: readonly number[]) => [
    a,
    b * Math.cos(angle) + c * Math.sin(angle),
    -b * Math.sin(angle) + c * Math.cos(angle),
  ]
  const place = (px: number, py: number, pz: number) => {
    if (k < 2e-5) return [px, py, pz]
    const r = 1 / k
    const m = Math.sin((pz * k) / 2)
    return [px, 2 * r * m * m + py * Math.cos(pz * k), (r - py) * Math.sin(pz * k)]
  }

  // One light at a time, with its tail pointing back the way it came.
  let light: readonly number[] = [0, 0, 0, 0]
  let trail: readonly number[] = [0, 0, 1, 1]
  if (!closing && !day) {
    const path = at < 5.4 ? firstQuestion : at < 7.59 ? firstAnswer : secondQuestion
    const [, lx, ly, lz, bright, pink] = path(at)
    if (bright > 0) {
      const [, bx, by, bz] = path(at - 0.05)
      const moved = [bx - lx, by - ly, bz - lz]
      const speed = Math.hypot(moved[0], moved[1], moved[2])
      const tail = clamp(speed * 1.6, 2, 46) / Math.max(speed, 1e-3)
      const bob = Math.sin(time * 1.7) * 0.5
      const head = place(lx, ly + bob, lz)
      const end = speed < 0.05 ? [lx, ly + bob, lz - 2] : place(lx + moved[0] * tail, ly + bob + moved[1] * tail, lz + moved[2] * tail)
      light = [...head, bright]
      trail = [end[0] - head[0], end[1] - head[1], end[2] - head[2], pink]
    }
  }

  const words = Object.values(BEATS).slice(1, -1)
  const hero = !closing && at < 0.72
  const hold = closing
    ? 0.95 * ramp(finale, 0.4, 0.6)
    : hero
      ? between(at, -1, 0.66, 0.2)
      : 0.94 * Math.max(...words.map(([a, b]) => between(at, a - 0.1, b + 0.1, 0.24)))
  const hush = tall
    ? hero
      ? [0, 0.45, 9, 0.85]
      : [0, closing ? -0.95 : -0.62, 9, closing ? 0.8 : 0.98]
    : closing
      ? [0.96 - aspect, -0.72, 2, 1]
      : hero
        ? [0.61 - aspect, -0.06, 1.42, 0.84]
        : [0.77 - aspect, -0.68, 1.47, 0.74]

  return {
    ro: place(x, up, z),
    cam: axes.flatMap(k < 2e-5 ? (v) => v : bend),
    fov: lens,
    shift,
    k: curve,
    day,
    beam,
    flash: closing ? 0 : 0.3 * Math.exp(-(((at - 11.536) * 9.17) ** 2)),
    veil: closing ? 1 - ease(ramp(finale, 0.06, 0.42)) : ease(ramp(at, 13.08, FLIGHT - 0.06)),
    busy: closing ? 0 : ramp(at, 4.86, 5.1) * (1 - ramp(at, 6.1, 6.4)),
    lamp: ramp(at, 7.4, 7.7),
    hush,
    hold,
    light,
    trail,
  }
}

/** The closing scene replays the fold: finale 0..1 becomes a place on the flight. */
export const finaleAt = (finale: number) => 8.2 + 1.98 * clamp(finale / 0.84)
