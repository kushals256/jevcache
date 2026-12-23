import { BEATS, type Beat, FADE, FLIGHT, finaleAt, frame } from "./path"
import { clamp } from "./pixels"
import { createRenderer, prepare, type Renderer } from "./renderer"

/** Real pixels per drawn pixel. Starts at 3 and grows on big or slow screens so scrolling stays smooth. */
const FINEST = 3
const COARSEST = 7
const COMFORTABLE = 260_000

/** The still image that stands in for each part of the flight. Files are made by scripts/stills.mjs. */
const STILLS: readonly (readonly [Beat | "end", number])[] = [
  ["hero", 0.7],
  ["gate", 2.1],
  ["trip", 4.4],
  ["paid", 6.7],
  ["again", 8.8],
  ["here", 11.2],
  ["back", 13.3],
]

const setOpacity = (el: HTMLElement, value: number) => {
  const next = value.toFixed(3)
  if (el.style.opacity !== next) el.style.opacity = next
}

/**
 * Ties scrolling to the scene behind the page, and to the captions in front of it.
 * Expects the markup in pages/Home.tsx. Returns a function that stops it.
 */
export function startFlight(root: HTMLElement): () => void {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const sky = find(".sky")
  const canvas = find(".sky canvas") as HTMLCanvasElement
  const track = find(".flight")
  const ground = find(".reading")
  const closing = find(".finale")
  const lastWords = find(".closing")
  const cue = find(".cue")
  const beats = [...root.querySelectorAll<HTMLElement>("[data-beat]")].map((el) => ({ el, range: BEATS[el.dataset.beat as Beat] }))
  const page = document.documentElement
  const calm = matchMedia("(prefers-reduced-motion: reduce)")
  const cleanup = new AbortController()
  const on = { signal: cleanup.signal, passive: true } as const

  let renderer: Renderer | undefined
  let grain = FINEST
  let handle = 0
  let last = 0
  let drawn = 0
  let slow = 0
  let at = 0
  let end = 0
  let hidden = true // nothing on screen yet, so the first position is taken as it is
  let look = [0, 0]
  let pointer = [0, 0]

  /** Where the page is: how far into the flight, how far into the closing scene, and whether the scene is covered. */
  const read = () => {
    const view = innerHeight
    const box = ground.getBoundingClientRect()
    return {
      flown: clamp(-track.getBoundingClientRect().top / sky.clientHeight, 0, FLIGHT),
      closed: box.bottom < view ? clamp((view - box.bottom) / Math.max(1, closing.offsetHeight - 8)) : 0,
      covered: box.top <= 0 && box.bottom >= view,
    }
  }

  const words = (flown: number, closed: number) => {
    for (const { el, range } of beats) {
      const shown = closed ? 0 : clamp(Math.min((flown - range[0]) / FADE, (range[1] - flown) / FADE))
      setOpacity(el, shown)
    }
    setOpacity(cue, closed ? 0 : 1 - clamp(flown / 0.2))
    setOpacity(lastWords, clamp((closed - 0.5) / 0.14))
    // What the header has behind it. Near the gate that is dark and bright at once, so it gets a band of its own.
    page.dataset.sky = closed || flown < 11.05 ? "night" : flown < 11.47 ? "gate" : "day"
  }

  // ---- live scene
  const size = () => {
    if (!renderer) return
    const width = sky.clientWidth
    const height = sky.clientHeight
    grain = clamp(Math.max(grain, Math.ceil(Math.sqrt((width * height) / COMFORTABLE))), FINEST, COARSEST)
    renderer.resize(Math.ceil(width / grain), Math.ceil(height / grain))
    canvas.style.width = `${Math.ceil(width / grain) * grain}px`
    canvas.style.height = `${Math.ceil(height / grain) * grain}px`
  }

  const tick = (now: number) => {
    handle = 0
    const { flown, closed, covered } = read()
    if (covered) {
      hidden = true
      last = 0
      return // the next scroll wakes it up
    }
    const step = Math.min(100, last ? now - last : 16)
    const follow = hidden || Math.abs(flown - at) > 4 ? 1 : 1 - Math.exp(-step / 210)
    at += ((closed ? FLIGHT : flown) - at) * follow
    end += (closed - end) * (hidden ? 1 : 1 - Math.exp(-step / 120))
    look = look.map((v, i) => v + (pointer[i] - v) * 0.06)
    hidden = false

    // Resting views only breathe, so half the frames are enough.
    const moving = Math.abs(flown - at) > 0.002 || Math.abs(closed - end) > 0.001 || Math.hypot(pointer[0] - look[0], pointer[1] - look[1]) > 0.01
    if (moving || now - drawn > 30) {
      const time = now / 1000
      const shape = { aspect: canvas.width / canvas.height, look: [look[0], look[1]] as const, time }
      renderer?.draw(closed ? frame(finaleAt(end), { ...shape, finale: end }) : frame(at, shape), time)
      drawn = now
    }
    words(at, closed && end)

    // Bigger pixels where a machine can't keep up.
    slow = last && step > 26 ? slow + 1 : Math.max(0, slow - 0.25)
    if (slow > 24 && grain < COARSEST) {
      grain++
      slow = 0
      size()
    }
    last = now
    handle = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (renderer && !handle && !document.hidden) {
      last = 0
      handle = requestAnimationFrame(tick)
    }
  }

  // ---- still scenes, for people who prefer less motion and for browsers without WebGL 2
  const stills = new Map<string, HTMLImageElement>()
  const still = () => {
    const { flown, closed } = read()
    const found = closed ? "end" : STILLS.find(([, until]) => flown < until)?.[0]
    const name = !found || found === "hero" ? "" : found // the opening one is in the page already
    if (name && !stills.has(name)) {
      const img = new Image()
      img.alt = ""
      img.className = "still"
      img.src = `/world/${name}${innerWidth < innerHeight ? "-tall" : ""}.png`
      sky.append(img)
      stills.set(name, img)
      void img.offsetWidth // start from transparent
    }
    for (const [key, img] of stills) setOpacity(img, key === name ? 1 : 0)
    sky.style.background = closed ? "" : flown >= 11.2 ? "var(--blue)" : ""
    words(flown, closed)
    page.dataset.sky = !closed && flown >= 11.2 ? "day" : "night" // stills cut straight to the clouds
    if (closed) setOpacity(lastWords, clamp((closed - 0.2) / 0.14))
  }
  const goStill = () => {
    cancelAnimationFrame(handle)
    handle = 0
    renderer = undefined
    page.dataset.scene = "still"
    still()
  }

  const goLive = async () => {
    try {
      await prepare()
      if (cleanup.signal.aborted || calm.matches) return
      const made = await createRenderer(canvas)
      if (cleanup.signal.aborted || calm.matches) return
      renderer = made
      hidden = true
      size()
      wake()
      // The still picture stays until there is a live one to fade to.
      await made.drawn()
      if (renderer === made) page.dataset.scene = "live"
    } catch (reason) {
      if (cleanup.signal.aborted) return
      console.info("Showing still images instead of the live scene.", reason)
      goStill()
    }
  }

  const update = () => (page.dataset.scene === "still" ? still() : renderer ? wake() : words(read().flown, read().closed))
  addEventListener("scroll", update, on)
  addEventListener("resize", () => (size(), update()), on)
  document.addEventListener("visibilitychange", wake, on)
  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "mouse") pointer = [(e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1]
    },
    on,
  )
  canvas.addEventListener("webglcontextlost", (e) => (e.preventDefault(), goStill()), { signal: cleanup.signal })
  canvas.addEventListener("webglcontextrestored", () => void (calm.matches || goLive()), on)
  calm.addEventListener("change", () => (calm.matches ? goStill() : location.reload()), on)

  words(read().flown, read().closed)
  if (calm.matches) goStill()
  else void goLive()

  return () => {
    cleanup.abort()
    cancelAnimationFrame(handle)
    delete page.dataset.scene
    delete page.dataset.sky
  }
}
