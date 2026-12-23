/** Fills a button with color, pixel by pixel, outward from where it was touched. Same dither as the scene. */
import { bayer, clamp, ease, packed } from "./pixels"

/** Page pixels per drawn pixel. */
const CELL = 3
/** How wide the loose edge of the color is, in drawn pixels. */
const EDGE = 14

type Layer = { color: number; on: boolean; began: number; time: number; x: number; y: number; reach: number }
export type Flood = {
  /** Spreads layer `n` from a point on the page, or draws it back to that point. */
  set(n: number, on: boolean, x: number, y: number): void
  stop(): void
}

/** `layers` lie over each other, last on top: their colors and how long each takes to spread, in milliseconds. */
export function createFlood(canvas: HTMLCanvasElement, calm: () => boolean, layers: readonly { color: number; time: number }[]): Flood | undefined {
  const g = canvas.getContext("2d")
  if (!g) return
  const all: Layer[] = layers.map((layer) => ({ ...layer, on: false, began: -1e9, x: 0, y: 0, reach: 0 }))
  let image = g.createImageData(1, 1)
  let px = new Uint32Array(image.data.buffer)
  let handle = 0

  const draw = (now: number) => {
    handle = 0
    let moving = false
    px.fill(0)
    for (const { color, on, began, time, x, y, reach } of all) {
      const part = calm() ? 1 : clamp((now - began) / time)
      if (part < 1) moving = true
      const far = ease(on ? part : 1 - part) * reach
      if (far <= 0) continue
      for (let j = 0; j < image.height; j++) {
        for (let i = 0; i < image.width; i++) {
          if (Math.hypot(i - x, j - y) + bayer(i, j) * EDGE < far) px[j * image.width + i] = color
        }
      }
    }
    g.putImageData(image, 0, 0)
    if (moving) handle = requestAnimationFrame(draw)
  }

  return {
    set(n, on, clientX, clientY) {
      const layer = all[n]
      if (layer.on === on) return
      const face = canvas.parentElement!.getBoundingClientRect()
      const [w, h] = [Math.ceil(face.width / CELL), Math.ceil(face.height / CELL)]
      if (w !== image.width || h !== image.height) {
        canvas.width = w
        canvas.height = h
        canvas.style.width = `${w * CELL}px`
        canvas.style.height = `${h * CELL}px`
        image = g.createImageData(w, h)
        px = new Uint32Array(image.data.buffer)
      }
      // Turning around halfway picks up where the color had got to.
      const now = performance.now()
      const done = clamp((now - layer.began) / layer.time)
      layer.on = on
      layer.began = now - (1 - done) * layer.time
      layer.x = clamp((clientX - face.left) / CELL, 0, w)
      layer.y = clamp((clientY - face.top) / CELL, 0, h)
      layer.reach = Math.hypot(Math.max(layer.x, w - layer.x), Math.max(layer.y, h - layer.y)) + EDGE
      if (!handle) handle = requestAnimationFrame(draw)
    },
    stop: () => cancelAnimationFrame(handle),
  }
}

export const colors = { pink: packed(0xffb6d0), blue: packed(0x94b8ff), bone: packed(0xf3f3ef) }
