import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

/**
 * Cursor wake over a section: a fine grid of small tiles that pop up, grow and
 * lift along the mouse's path, lean the way it moved, then settle back. When the
 * cursor pauses, the tiles under it stay lifted briefly, then fade back. Mouse only; off under reduced motion.
 *
 * Place it as an absolutely positioned child of the section it should react to.
 *
 * tone="blue" is for the blue section (bone, blues, a little ink, with a drop shadow);
 * tone="dark" is for black sections (blues and a little bone, with a faint glow).
 * region="sides" limits the wake to the hero's dash columns (same oval as HeroField),
 * keeping the headline area clear.
 */

const PITCH = 12
const TILE = 7
const BONE = [243, 243, 239]
// Deep and pale blues from the mosaic family, so tiles read on the blue section.
const DEEP = [79, 116, 206]
const PALE = [191, 212, 255]
const REST_AFTER = 140
const BURST_S = 1.8
const INK = [5, 5, 5]
const HIT = [148, 184, 255]

const hash = (n: number) => {
  const x = Math.sin(n * 91.7 + 13.1) * 43758.5453
  return x - Math.floor(x)
}

export function PixelWake({
  className,
  tone = "blue",
  region = "all",
}: {
  className?: string
  tone?: "blue" | "dark"
  region?: "all" | "sides"
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const host = canvas?.parentElement
    if (!canvas || !host) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let w = 0
    let h = 0
    let cols = 0
    let rows = 0
    let energy = new Float32Array(0)
    let shown = new Float32Array(0)
    // Per-cell strength, 0..1. All ones unless region="sides".
    let mask = new Float32Array(0)
    let raf = 0
    let last = 0
    // Pointer path since the last frame, plus a smoothed direction of travel.
    const pts: { x: number; y: number; t: number }[] = []
    let prev: { x: number; y: number; t: number } | null = null
    let dirX = 0
    let dirY = 0
    // Resting cursor: one hold per pause.
    const cur = { x: 0, y: 0, inside: false, movedAt: 0 }
    let burst: { x: number; y: number; t0: number } | null = null
    let armed = true

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(w / PITCH)
      rows = Math.ceil(h / PITCH)
      energy = new Float32Array(cols * rows)
      shown = new Float32Array(cols * rows)
      mask = new Float32Array(cols * rows).fill(1)
      if (region === "sides") {
        // Mirrors HeroField: columns span ~34% of the width per side, minus an oval around the headline.
        const span = Math.max(2, Math.floor((w * 0.34) / 50)) * 50
        const cx = w / 2
        const cy = h * 0.46
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = c * PITCH + PITCH / 2
            const y = r * PITCH + PITCH / 2
            const d = ((x - cx) / (w * 0.37)) ** 2 + ((y - cy) / (h * 0.56)) ** 2
            const oval = Math.max(0, Math.min(1, (d - 0.72) / 0.45))
            const inCols = Math.max(0, Math.min(1, (span - Math.min(x, w - x)) / 24))
            mask[r * cols + c] = oval * inCols
          }
        }
      }
    }

    // Raise energy for cells near the segment a→b; faster strokes leave a wider, stronger wake.
    const deposit = (ax: number, ay: number, bx: number, by: number, speed: number) => {
      const strength = Math.max(0.55, Math.min(1, speed / 900))
      const R = 40 + 34 * strength
      const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - R) / PITCH))
      const c1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx) + R) / PITCH))
      const r0 = Math.max(0, Math.floor((Math.min(ay, by) - R) / PITCH))
      const r1 = Math.min(rows - 1, Math.ceil((Math.max(ay, by) + R) / PITCH))
      const sx = bx - ax
      const sy = by - ay
      const len2 = sx * sx + sy * sy || 1
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const px = c * PITCH + PITCH / 2
          const py = r * PITCH + PITCH / 2
          const k = Math.max(0, Math.min(1, ((px - ax) * sx + (py - ay) * sy) / len2))
          const d = Math.hypot(px - (ax + sx * k), py - (ay + sy * k))
          if (d >= R) continue
          // Ragged edge: some cells near the rim drop out, like hume's broken wake.
          const fall = 1 - d / R
          const i = r * cols + c
          if (fall < 0.45 && hash(i) > fall * 1.9) continue
          const v = fall ** 1.2 * strength * mask[i]!
          if (v > energy[i]!) energy[i] = v
        }
      }
    }

    // Resting cursor: hold the patch of tiles under it lifted, then let it fade back.
    const runBurst = (now: number) => {
      if (!burst) return
      const age = (now - burst.t0) / 1000
      if (age > BURST_S) {
        burst = null
        return
      }
      const hold = age < 0.8 ? 1 : 1 - (age - 0.8) / (BURST_S - 0.8)
      const R = 52
      const c0 = Math.max(0, Math.floor((burst.x - R) / PITCH))
      const c1 = Math.min(cols - 1, Math.ceil((burst.x + R) / PITCH))
      const r0 = Math.max(0, Math.floor((burst.y - R) / PITCH))
      const r1 = Math.min(rows - 1, Math.ceil((burst.y + R) / PITCH))
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const i = r * cols + c
          const fall = 1 - Math.hypot(c * PITCH + PITCH / 2 - burst.x, r * PITCH + PITCH / 2 - burst.y) / R
          if (fall <= 0 || (fall < 0.45 && hash(i) > fall * 1.9)) continue
          const v = fall ** 1.2 * 0.8 * hold * mask[i]!
          if (v > energy[i]!) energy[i] = v
        }
      }
    }

    const frame = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, (now - (last || now)) / 1000) || 1 / 60
      last = now

      for (const p of pts) {
        if (prev) {
          const dx = p.x - prev.x
          const dy = p.y - prev.y
          const dist = Math.hypot(dx, dy)
          const speed = dist / Math.max(0.008, (p.t - prev.t) / 1000)
          if (dist > 0.5) {
            dirX = dirX * 0.7 + (dx / dist) * 0.3
            dirY = dirY * 0.7 + (dy / dist) * 0.3
            deposit(prev.x, prev.y, p.x, p.y, speed)
          }
        }
        prev = p
      }
      pts.length = 0

      if (cur.inside && armed && now - cur.movedAt > REST_AFTER) {
        armed = false
        burst = { x: cur.x, y: cur.y, t0: now }
      }
      runBurst(now)

      const decay = Math.pow(now - scrolledAt < 400 ? 0.965 : 0.9, dt * 60)
      const ease = 1 - Math.pow(0.55, dt * 60)
      ctx.clearRect(0, 0, w, h)
      let alive = false
      for (let i = 0; i < energy.length; i++) {
        energy[i]! *= decay
        const s = (shown[i]! += (energy[i]! - shown[i]!) * ease)
        if (s < 0.015) continue
        alive = true
        const c = i % cols
        const r = (i / cols) | 0
        const e = Math.min(1, s)
        const size = TILE * (1 + 0.95 * e)
        // Lift up and lean along the direction of travel.
        const x = c * PITCH + PITCH / 2 - size / 2 + dirX * e * 6
        const y = r * PITCH + PITCH / 2 - size / 2 + dirY * e * 6 - e * 4
        const pick = hash(i + 0.5)
        if (tone === "dark") {
          const rgb = pick < 0.5 ? HIT : pick < 0.8 ? PALE : pick < 0.9 ? DEEP : BONE
          // Faint glow instead of a shadow, since a shadow doesn't show on black.
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.18 * e})`
          ctx.fillRect(x - 2 * e, y - 2 * e, size + 4 * e, size + 4 * e)
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.min(1, 0.45 + e * 1.2)})`
          ctx.fillRect(x, y, size, size)
          continue
        }
        ctx.fillStyle = `rgba(${INK[0]},${INK[1]},${INK[2]},${0.3 * e})`
        ctx.fillRect(x + 2 * e, y + 4 * e, size, size)
        const rgb = pick < 0.3 ? DEEP : pick < 0.42 ? PALE : pick < 0.5 ? INK : BONE
        ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${Math.min(1, 0.35 + e * 0.9) * (rgb === INK ? 0.8 : 1)})`
        ctx.fillRect(x, y, size, size)
      }
      if (alive || pts.length || burst || (cur.inside && armed)) raf = requestAnimationFrame(frame)
      else last = 0
    }

    // Last cursor position in viewport coordinates, so scrolling can move it across the canvas.
    let client: { x: number; y: number } | null = null
    // When the wake comes from scrolling, it fades slower so a fast scroll leaves a visible trail.
    let scrolledAt = -1e9

    const track = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      const x = clientX - rect.left
      const y = clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        if (cur.inside) onLeave()
        return
      }
      const now = performance.now()
      // Re-arm the resting burst once the cursor has really moved away from the last one.
      if (!cur.inside || Math.hypot(x - cur.x, y - cur.y) > 2) {
        cur.movedAt = now
        if (!burst || Math.hypot(x - burst.x, y - burst.y) > 40) armed = true
      }
      cur.x = x
      cur.y = y
      cur.inside = true
      pts.push({ x, y, t: now })
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      client = { x: e.clientX, y: e.clientY }
      track(e.clientX, e.clientY)
    }
    // Scrolling slides the page under a still cursor without firing pointermove; follow it so the
    // wake moves with the scroll (and starts when the section scrolls in under the cursor).
    const onScroll = () => {
      if (!client) return
      scrolledAt = performance.now()
      track(client.x, client.y)
    }
    const onDocLeave = () => {
      client = null
      onLeave()
    }
    function onLeave() {
      prev = null
      cur.inside = false
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    // Track the cursor page-wide so we always know where it is when a scroll brings the section under it.
    window.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onDocLeave)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onDocLeave)
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [tone, region])

  return <canvas ref={ref} className={cn("pointer-events-none block size-full", className)} aria-hidden />
}
