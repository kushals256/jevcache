/**
 * The picture above the four checks: an app's screen, the gate and the model's tower side by side, with a
 * question travelling between them. The backdrop is a still of the same world as the flight, once at rest
 * and once with the tower working and the gate's lamp lit (scripts/stills.mjs makes both). Everything that
 * moves is added here, in the same colors and with the same dither.
 */
import type { Frame } from "./path"
import { bayer, clamp, ease, NIGHT, ramp, ROSE } from "./pixels"

export type Check = "exact" | "intent" | "job" | "refuse"
/** Where the question is. The page lights up the matching text. */
export type Place = "app" | "gate" | "model"

type View = {
  width: number
  height: number
  /** Camera place, and how far the picture slides right and up, in half-heights. */
  ro: readonly [number, number, number]
  shift: readonly [number, number]
  fov: number
  /** The app's screen, in drawn pixels. `x` counts from the middle. */
  screen: { x: number; width: number; height: number }
}
export const VIEWS = {
  wide: { width: 560, height: 120, ro: [124, 19, -84], shift: [2.95, -0.36], fov: 0.5, screen: { x: -150, width: 44, height: 31 } },
  tall: { width: 280, height: 84, ro: [93, 16, -100], shift: [1.33, -0.4], fov: 0.7, screen: { x: -43, width: 23, height: 17 } },
} satisfies Record<string, View>

/** When the tall view is used. Checks.tsx picks the matching backdrop. */
export const TALL = "(max-width: 720px)"

/** What scripts/stills.mjs draws the backdrop with. */
export const boardFrame = ({ ro, shift, fov }: View, on: boolean): Frame => ({
  ro,
  cam: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  fov,
  shift,
  k: 0,
  day: 0,
  beam: 0,
  flash: 0,
  veil: 0,
  busy: on ? 1 : 0,
  lamp: on ? 1 : 0,
  hush: [0, 0, 1, 1],
  hold: 0,
  light: [0, 0, 0, 0],
  trail: [0, 0, 1, 1],
})

/** Seconds: when each part of a trip starts. Checks that stop at the gate have no `on`. */
type Trip = { leave: number; gate: number; back: number; home: number; end: number; on?: number; model?: number; done?: number; again?: number }
const TRIPS: Record<Check, Trip> = {
  exact: { leave: 0.5, gate: 1.5, back: 1.7, home: 2.5, end: 4.6 },
  intent: { leave: 0.5, gate: 1.5, back: 2.7, home: 3.5, end: 5.6 },
  job: { leave: 0.5, gate: 1.7, back: 2.0, home: 2.8, end: 4.9 },
  refuse: { leave: 0.5, gate: 1.4, on: 1.9, model: 2.9, done: 4.3, again: 5.2, back: 5.4, home: 6.2, end: 8.2 },
}

type Block = {
  x: number
  y: number
  size: number
  /** A question. Otherwise an answer. */
  pink: boolean
  tail: number
  /** Passes behind the gate's right side. */
  behind?: boolean
  /** An earlier step of the same conversation. */
  past?: boolean
}

export type Board = {
  /** Plays a check from the start. */
  play(check: Check): void
  stop(): void
}
export type Hears = {
  /** Where the question is, and whether it has turned into an answer yet. */
  place(place: Place, answered: boolean): void
  /** How much of the trip is over, 0 to 1. */
  time(part: number): void
  end(): void
}

/**
 * Draws on the canvas in `root`. The backdrop is also there as an image, so the picture is complete before
 * this has loaded and without it. With `calm`, one telling moment of each trip is drawn and nothing moves.
 */
export function startBoard(root: HTMLElement, calm: () => boolean, hears: Hears): Board | undefined {
  const canvas = root.querySelector("canvas")!
  const g = canvas.getContext("2d", { alpha: false })
  if (!g) return
  const phone = matchMedia(TALL)
  let view: View = VIEWS.wide
  let rest: Uint32Array | undefined
  let lit: Uint32Array | undefined
  let level = new Uint8Array(0)
  let rosy = new Uint8Array(0)
  let image = g.createImageData(1, 1)
  let px = new Uint32Array(0)
  let check: Check = "exact"
  let began = 0
  let handle = 0
  let seen = false
  let over = false
  let place = ""
  let stopped = false
  let loading: View | undefined

  /** A point in the world to a point in the drawing. */
  const project = (x: number, y: number, z: number) => {
    const deep = (z - view.ro[2]) * view.fov
    const half = view.height / 2
    return [view.width / 2 + ((x - view.ro[0]) / deep + view.shift[0]) * half, half - ((y - view.ro[1]) / deep + view.shift[1]) * half] as const
  }

  const read = async (name: string, { width, height }: View) => {
    const img = new Image()
    img.src = `/world/${name}.png`
    await img.decode()
    const sheet = document.createElement("canvas")
    sheet.width = width
    sheet.height = height
    const s = sheet.getContext("2d", { willReadFrequently: true })!
    s.drawImage(img, 0, 0)
    return new Uint32Array(s.getImageData(0, 0, width, height).data.buffer)
  }

  const load = async () => {
    const next = phone.matches ? VIEWS.tall : VIEWS.wide
    if (loading === next) return
    loading = next
    const file = phone.matches ? "board-tall" : "board"
    const [a, b] = await Promise.all([read(file, next), read(`${file}-on`, next)])
    if (stopped || loading !== next) return
    view = next
    // Knowing how bright each pixel is lets a passing question light up what it passes.
    level = new Uint8Array(a.length)
    rosy = new Uint8Array(a.length)
    for (let i = 0; i < a.length; i++) {
      const pink = ROSE.indexOf(a[i])
      const blue = NIGHT.indexOf(a[i])
      level[i] = blue < 0 && pink < 0 ? 255 : Math.max(blue, pink) // 255: daylight, which stays as it is
      rosy[i] = pink > 0 && blue < 0 ? 1 : 0
    }
    canvas.width = view.width
    canvas.height = view.height
    image = g.createImageData(view.width, view.height)
    px = new Uint32Array(image.data.buffer)
    rest = a
    lit = b
    // Something to look at before enough of it is on screen for the trip to start.
    if (calm()) still()
    else draw(0, performance.now() / 1000)
    restart()
    canvas.dataset.ready = ""
  }

  const dot = (x: number, y: number, color: number) => {
    if (x >= 0 && y >= 0 && x < view.width && y < view.height) px[y * view.width + x] = color
  }
  const box = (x: number, y: number, w: number, h: number, color: number) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) dot(i, j, color)
  }

  type Hide = readonly [number, number]
  /** The light around a block and the tail behind it, like the question in the flight. */
  const drawGlow = ({ x, y, size, pink, tail, behind, past }: Block, hide: Hide) => {
    if (past) return
    const reach = Math.ceil(size * 5)
    const [left, right] = [Math.floor(Math.min(x, x + tail)) - reach, Math.ceil(Math.max(x, x + tail)) + reach]
    const ramps = pink ? ROSE : NIGHT
    const hidden = (i: number) => behind && i > hide[0] && i < hide[1]
    for (let j = Math.floor(y) - reach; j < y + reach; j++) {
      for (let i = left; i < right; i++) {
        if (i < 0 || j < 0 || i >= view.width || j >= view.height || hidden(i)) continue
        const at = j * view.width + i
        if (level[at] === 255) continue
        const along = tail ? clamp((i - x) / tail) : 0
        const far = Math.hypot(i - x - tail * along, j - y)
        const light = Math.max(Math.exp(-far / (size * 0.95)) * 0.62 * (1 - along * 0.8), far < size * 0.36 ? (1 - along) * 0.75 : 0)
        if (light < 0.04) continue
        const v = Math.min(1, level[at] / 9 + light) * 9
        const step = Math.min(9, Math.floor(v) + (v % 1 > bayer(i, j) ? 1 : 0))
        px[at] = (light * 2.4 > bayer(j + 3, i + 5) ? ramps : rosy[at] ? ROSE : NIGHT)[step]
      }
    }
  }
  /** The block itself, with a dark edge so it still shows against the bright inside of the gate. */
  const drawBlock = ({ x, y, size, pink, behind, past }: Block, hide: Hide) => {
    const [cx, cy, n] = [Math.round(x), Math.round(y), Math.round((size + 1) / 2)]
    for (let j = -n; j <= n; j++) {
      for (let i = -n; i <= n; i++) {
        if (behind && cx + i > hide[0] && cx + i < hide[1]) continue
        const ring = n - Math.max(Math.abs(i), Math.abs(j))
        dot(cx + i, cy + j, ring === 0 ? NIGHT[0] : pink ? ROSE[past ? 4 : ring === 1 ? 5 : 6] : NIGHT[ring === 1 ? 5 : 9])
      }
    }
  }

  /** The app: a screen standing in the water, showing the question and then its answer. */
  const drawScreen = (asked: number, answered: number) => {
    const { x, width, height } = view.screen
    const left = Math.round(view.width / 2 + x - width / 2)
    const floor = Math.round(project(-60, 0, 0)[1])
    const top = floor - height - 2
    const small = width < 30
    const row = (n: number) => top + (small ? 4 + n * 4 : 7 + n * 6)
    box(left - 1, top - 1, width + 2, height + 3, NIGHT[0])
    box(left, top, width, height, NIGHT[5])
    box(left + 1, top + 1, width - 2, height - 2, NIGHT[2])
    for (let j = 0; j < height; j++) for (let i = 0; i < (small ? 2 : 4); i++) dot(left + width + i, top + j + (i >> 1), NIGHT[bayer(i, j) > 0.5 ? 4 : 3])
    const thick = small ? 2 : 3
    const line = (n: number, size: number, shown: number, color: number, end: boolean) => {
      const full = Math.round((width - 10) * size)
      const w = Math.round(full * shown)
      if (w > 0) box(end ? left + width - 5 - full : left + 5, row(n), w, thick, color)
    }
    line(0, 0.62, 1, NIGHT[4], false) // what was said before
    line(1, 0.6, ease(ramp(asked, 0, 1)), ROSE[6], true)
    line(2, 0.86, ramp(answered, 0, 0.6), NIGHT[9], false)
    if (!small) line(3, 0.5, ramp(answered, 0.6, 1), NIGHT[9], false)
    // Its reflection: every other row, a little out of line.
    for (let j = 1; j < height * 0.8 && floor + j < view.height; j += 2) {
      const from = (floor - 1 - j) * view.width
      const slip = Math.round(Math.sin(j * 1.9 + performance.now() / 700) * 1.2)
      for (let i = left + 1; i < left + width - 1; i++) {
        const color = px[from + i]
        const pink = ROSE.indexOf(color)
        const n = Math.max(pink, NIGHT.indexOf(color))
        dot(i + slip, floor + j, (pink > 0 ? ROSE : NIGHT)[Math.max(1, n - 2)])
      }
    }
  }

  const draw = (t: number, now: number) => {
    if (!rest || !lit) return
    const trip = TRIPS[check]
    const { width, height } = view
    const answered = ramp(t, trip.home, trip.home + 0.45)
    const [towerX, towerY] = project(0, 34, 500)
    const middle = (width / 2 + towerX) / 2
    const busy = trip.model ? ease(Math.min(ramp(t, trip.model - 0.15, trip.model + 0.25), 1 - ramp(t, trip.done! - 0.1, trip.done! + 0.5))) : 0
    const lamp = trip.on ? 0 : Math.max(ease(Math.min(ramp(t, trip.gate - 0.1, trip.gate + 0.2), 1 - ramp(t, trip.home, trip.home + 0.8))), 0)

    // Backdrop. Either half can light up, and the water never quite holds still.
    const water = Math.round(project(0, 0, 60)[1])
    for (let y = 0; y < height; y++) {
      const slip = y > water ? Math.round(Math.sin(now * 1.4 + y * 1.7) * (0.5 + (y - water) * 0.05)) : 0
      for (let x = 0; x < width; x++) {
        const on = x > middle ? busy : lamp
        const from = y * width + clamp(x + slip, 0, width - 1)
        px[y * width + x] = on > 0 && on > bayer(y + 1, x) ? lit[from] : rest[from]
      }
    }
    if (busy > 0) {
      // While it works, light runs up the tower floor by floor.
      const sweep = towerY - ((now * 0.8) % 1) * height * 0.8
      for (let y = Math.max(0, Math.round(sweep) - 5); y < Math.min(height, sweep + 5); y++) {
        for (let x = Math.round(towerX - height * 0.13); x < towerX + height * 0.13; x++) {
          const n = ROSE.indexOf(px[y * width + x])
          if (n > 4) px[y * width + x] = ROSE[Math.min(9, n + 2)]
        }
      }
    }

    drawScreen(ramp(t, 0, trip.leave - 0.05), answered)

    const [startX] = [width / 2 + view.screen.x + view.screen.width / 2]
    const [, lane] = project(0, 13, 0)
    const gateX = width / 2 + project(-1, 0, 0)[0] - project(0, 0, 0)[0]
    const hide = [project(17, 0, -4)[0], project(22.5, 0, 4)[0]] as const
    const full = height > 100 ? 9 : 7
    /** Between the steps of one conversation. */
    const apart = full * 1.4
    const blocks: Block[] = []
    const add = (at: number, from: number, to: number, pink: boolean, extra: Partial<Block> = {}) => {
      const x = from + (to - from) * ease(at)
      const speed = (ease(clamp(at + 0.02)) - ease(clamp(at - 0.02))) * (to - from) * 6
      blocks.push({ x, y: lane + Math.sin(now * 3 + x * 0.1) * 0.7, size: full, pink, tail: -clamp(speed, -46, 46), ...extra })
    }
    /** Between the gate and the tower things move away from you, so they shrink. */
    const beyond = (at: number, pink: boolean, back: boolean) => {
      const u = back ? 1 - ease(at) : ease(at)
      const from = gateX + (towerX - gateX) * u
      const size = full - (full - 5) * u
      blocks.push({ x: from, y: lane + (towerY - lane) * u, size, pink, tail: (back ? 1 : -1) * 30 * Math.sin(Math.PI * at), behind: true })
    }

    if (t >= trip.leave && t < trip.gate) {
      const at = ramp(t, trip.leave, trip.gate)
      // A retried job is a whole conversation: the earlier steps come along, and only the last one is asked again.
      if (check === "job") for (const n of [2, 1]) add(clamp(at * 1.3 - n * 0.12), startX, gateX - n * apart, true, { past: true, size: full - 2 })
      add(at, startX, gateX, true)
    } else if (t >= trip.gate && t < (trip.on ?? trip.back)) {
      const blink = Math.floor((t - trip.gate) * 7) % 2
      if (check === "intent") {
        // The judge reads the new question next to the saved one.
        blocks.push({ x: gateX - full * 0.8, y: lane, size: full, pink: true, tail: 0 })
        if (t < trip.gate + 0.8 ? blink : true) blocks.push({ x: gateX + full * 0.8, y: lane, size: full, pink: false, tail: 0 })
      } else {
        if (check === "job") for (const n of [2, 1]) blocks.push({ x: gateX - n * apart, y: lane, size: full - 2, pink: true, tail: 0, past: true })
        blocks.push({ x: gateX, y: lane, size: full, pink: true, tail: 0 })
      }
    }
    if (trip.on && t >= trip.on && t < trip.model!) beyond(ramp(t, trip.on, trip.model!), true, false)
    if (trip.done && t >= trip.done && t < trip.again!) beyond(ramp(t, trip.done, trip.again!), false, true)
    if (trip.again && t >= trip.again && t < trip.back) blocks.push({ x: gateX, y: lane, size: full, pink: false, tail: 0 })
    if (t >= trip.back && t < trip.home) add(ramp(t, trip.back, trip.home), gateX, startX, false)
    for (const block of blocks) drawGlow(block, hide)
    for (const block of blocks) drawBlock(block, hide)
    g.putImageData(image, 0, 0)

    const at: Place =
      t < trip.leave + 0.3 || t >= trip.home - 0.25 ? "app" : trip.model && t >= trip.model - 0.15 && t < trip.done! + 0.25 ? "model" : "gate"
    const turned = t >= (trip.done ? trip.done - 0.1 : trip.back)
    if (place !== at + turned) {
      place = at + turned
      hears.place(at, turned)
    }
  }

  /** The moment that says most about each check, for people who prefer less motion. */
  const still = () => {
    const trip = TRIPS[check]
    draw(trip.model ? trip.model + 0.4 : trip.back + (trip.home - trip.back) * 0.55, 0)
  }

  const tick = (now: number) => {
    handle = 0
    if (!rest || !seen || stopped) return
    if (calm()) return still()
    const t = (now - began) / 1000
    const { end } = TRIPS[check]
    draw(t, now / 1000)
    hears.time(clamp(t / end))
    if (t > end && !over) {
      over = true
      hears.end()
    }
    handle = requestAnimationFrame(tick)
  }
  const restart = () => {
    began = performance.now()
    over = false
    if (!handle && seen && !stopped) handle = requestAnimationFrame(tick)
  }

  // The pictures load a little ahead. The trip waits until people can see it.
  const near = new IntersectionObserver(([entry]) => entry.isIntersecting && void load().catch(() => {}), { rootMargin: "600px 0px" })
  const watch = new IntersectionObserver(
    ([entry]) => {
      const was = seen
      seen = entry.isIntersecting
      if (seen && !was) restart()
    },
    { threshold: 0.4 },
  )
  near.observe(root)
  watch.observe(root)
  const turn = () => void load().catch(() => {})
  phone.addEventListener("change", turn)

  return {
    play(next) {
      check = next
      restart()
    },
    stop() {
      stopped = true
      cancelAnimationFrame(handle)
      near.disconnect()
      watch.disconnect()
      phone.removeEventListener("change", turn)
    },
  }
}
