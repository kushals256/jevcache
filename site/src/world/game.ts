/**
 * The game on the "page not found" screen. The gate from the logo runs along the water, and each
 * tower it jumps is a model skipped. Everything is drawn on a small canvas and scaled up.
 */
const PIXEL = 4
const STEP = 7
const WIDTH = 15
const INK = [5, 5, 5]
/** Night to dawn, dark to light. */
const SKY = [INK, [7, 10, 20], [12, 20, 40], [23, 38, 69], [43, 67, 124], [82, 119, 200], [148, 184, 255], [201, 196, 236], [255, 182, 208], [255, 227, 236]]
const SPARKS = ["#94b8ff", "#5277c8", "#f3f3ef", "#ffb6d0"]
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

type Tower = { x: number; floors: number; passed?: boolean }
type Spark = { x: number; y: number; size: number; color: string; life: number }

const random = (x: number, y: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
/** Smooth noise, for hills and clouds. */
const noise = (x: number, y: number) => {
  const [X, Y] = [Math.floor(x), Math.floor(y)]
  const s = (t: number) => t * t * (3 - 2 * t)
  const [u, v] = [s(x - X), s(y - Y)]
  const row = (j: number) => random(X, Y + j) * (1 - u) + random(X + 1, Y + j) * u
  return row(0) * (1 - v) + row(1) * v
}

export type Game = { press(): void; stop(): void }

/** `calm` holds the picture still until someone starts a run. */
export function startGame(canvas: HTMLCanvasElement, calm: boolean, onChange: (skipped: number, over: boolean) => void): Game {
  const g = canvas.getContext("2d")!
  const back = document.createElement("canvas")
  let [width, height, ground] = [0, 0, 0]
  let [time, offset, speed, lift, climb, gap] = [0, 0, 78, 0, 0, 90]
  let skipped = 0
  let state: "waiting" | "running" | "over" = "waiting"
  let towers: Tower[] = []
  let sparks: Spark[] = []
  let handle = 0
  let last = 0

  const box = (color: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = color
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  const size = () => {
    width = canvas.width = back.width = Math.ceil(canvas.parentElement!.clientWidth / PIXEL)
    height = canvas.height = back.height = Math.ceil(canvas.parentElement!.clientHeight / PIXEL)
    canvas.style.width = `${width * PIXEL}px`
    canvas.style.height = `${height * PIXEL}px`
    ground = Math.round(height * 0.78)
    const sky = back.getContext("2d")!
    const image = sky.createImageData(width, height)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const down = y / ground
        let light = down ** 5 * 0.8 + (noise(x * 0.02 + 9, y * 0.07) - 0.5) * down ** 2.4 * 0.5
        if (y > ground - height * (0.05 + 0.13 * noise(x * 0.03 + 3, 2))) light = 0.16
        if (y > ground) light = 0
        const level = Math.max(0, Math.min(0.999, light)) * (SKY.length - 1)
        const lit = level % 1 > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
        let color = SKY[Math.floor(level) + (lit ? 1 : 0)]
        if (light < 0.1 && y < ground * 0.6 && random(x, y) > 0.9975) color = SKY[6]
        image.data.set([...color, 255], (y * width + x) * 4)
      }
    }
    sky.putImageData(image, 0, 0)
  }

  const gate = (x: number, y: number) => {
    const air = lift > 0
    const swing = Math.sin(time * 16) * 2.6
    const [left, right] = air ? [2, 2] : [Math.max(0, swing), Math.max(0, -swing)]
    for (let i = 0; i < 19; i++) {
      const top = y - 14 - Math.round(i * 0.24)
      box(i > 15 ? "#5277c8" : "#94b8ff", x + i, top, 1, y - 5 - top)
      box("#dfe9ff", x + i, top, 1, 1)
    }
    box("#94b8ff", x, y - 5, 5, 5 - left)
    box("#5277c8", x + 14, y - 5, 5, 5 - right)
    box("#050505", x + 8, y - 13, 2, 4)
    box("#050505", x + 13, y - 13, 2, 4)
    box("#ffe3ec", x + 16, y - 22, 4, 4)
    box("#ffb6d0", x + 16, y - 19, 4, 1)
  }

  const draw = () => {
    g.drawImage(back, 0, 0)
    for (let row = 0; row * 3 < height - ground; row++) {
      const drift = offset * (1 + row * 0.35)
      for (let i = -1; i < width / 14 + 1; i++) {
        const bright = random(Math.floor(drift / 14) + i + row * 31, row)
        box(row ? (bright > 0.86 ? "#5277c8" : bright > 0.6 ? "#172645" : "#0c1428") : "#94b8ff", i * 14 - (drift % 14) + (row % 2) * 7, ground + 1 + row * 3, row ? 10 : 14, 1)
      }
    }
    for (const { x, floors } of towers) {
      for (let i = 0; i < floors; i++) {
        const y = ground - (i + 1) * STEP
        box("#ffb6d0", x, y, WIDTH, STEP - 1)
        box("#c97f9b", x + 12, y, 3, STEP - 1)
        box("#331d27", x, y + STEP - 1, WIDTH, 1)
        box("#5e3444", x + 2, y + 2, 5, 2)
        box((i * 7 + Math.floor(time * 3)) % 3 ? "#f3f3ef" : "#5e3444", x + 9, y + 2, 2, 2)
      }
    }
    for (const s of sparks) box(s.color, s.x, s.y, s.size, s.size)
    gate(Math.round(width * 0.3), ground - lift)
  }

  const move = (dt: number) => {
    time += dt
    offset += speed * dt
    speed += dt * 1.1
    climb -= 440 * dt
    lift = Math.max(0, lift + climb * dt)
    if (!lift) climb = Math.max(0, climb)
    const x = Math.round(width * 0.3)
    gap -= speed * dt
    if (gap <= 0) {
      towers.push({ x: width + 10, floors: 1 + Math.floor(Math.random() * 3) })
      gap = 78 + Math.random() * 90
    }
    for (const tower of towers) {
      tower.x -= speed * dt
      if (!tower.passed && tower.x + WIDTH < x) {
        tower.passed = true
        onChange(++skipped, false)
      }
      if (tower.x < x + 14 && tower.x + 13 > x + 2 && lift < tower.floors * STEP - 1) {
        state = "over"
        onChange(skipped, true)
      }
    }
    towers = towers.filter((tower) => tower.x > -20)
    if (lift && Math.random() < 0.8) {
      sparks.push({ x: x + Math.random() * 12, y: ground - lift - Math.random() * 14, size: 1 + Math.floor(Math.random() * 2), color: SPARKS[Math.floor(Math.random() * 4)], life: 1 })
    }
    for (const s of sparks) {
      s.x -= speed * dt * 0.8
      s.life -= dt * 1.4
    }
    sparks = sparks.filter((s) => s.life > 0)
  }

  const tick = (now: number) => {
    handle = 0
    move(Math.min(0.03, last ? (now - last) / 1000 : 0.016))
    last = now
    draw()
    if (state === "running") handle = requestAnimationFrame(tick)
  }
  const run = () => {
    state = "running"
    last = 0
    if (!handle) handle = requestAnimationFrame(tick)
  }

  const resized = new ResizeObserver(() => {
    size()
    draw()
  })
  resized.observe(canvas.parentElement!)
  if (!calm) run()

  return {
    press() {
      if (state !== "running") {
        towers = []
        skipped = 0
        speed = 78
        gap = 90
        lift = climb = 0
        onChange(0, false)
        run()
      } else if (!lift) climb = 188
    },
    stop() {
      cancelAnimationFrame(handle)
      resized.disconnect()
    },
  }
}
