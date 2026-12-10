import { useEffect, useRef } from "react"

/**
 * Hero canvas. Mirrored columns of short dashes frame the headline. Request
 * bands flow down each column: mostly blue for answers served from the cache,
 * some white for fresh requests. On load the
 * columns light up from the outer edges inward, then settle into the flow.
 */

const ROW = 12
const DASH_H = 3
const DASH_W = 38
const COL = 50

const BLUE = [148, 184, 255]
const WHITE = [243, 243, 239]
const PINK = [255, 182, 208]

// Cursor: dashes near a moving mouse light up and fade.
const TRAIL_R = 72
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}

type Band = { pos: number; len: number; speed: number; rgb: number[]; gap: number }

export function HeroField({ className, trail = true }: { className?: string; trail?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let w = 0
    let h = 0
    let rows = 0
    let cols = 0
    let dashW = DASH_W
    let pitch = COL
    let bands: Band[][] = []
    let vis: Float32Array = new Float32Array(0)
    // Looser mask for cursor highlights so they reach a little into the clear oval.
    let near: Float32Array = new Float32Array(0)
    // Per-dash heat for both mirrored sides: [side * cols * rows + c * rows + r].
    let heat: Float32Array = new Float32Array(0)
    const ptr = { x: 0, y: 0, active: false, movedAt: 0 }
    let raf = 0
    let visible = true
    let start = performance.now()
    let last = start

    const pick = () => {
      const r = Math.random()
      return r < 0.8 ? BLUE : WHITE
    }
    const band = (pos: number): Band => ({
      pos,
      len: 5 + Math.random() * 12,
      speed: 7 + Math.random() * 11,
      rgb: pick(),
      gap: 8 + Math.random() * 26,
    })

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      rows = Math.ceil(h / ROW)
      // Columns per side: about a third of the width on wide screens, fewer on phones.
      // Phones: two thin columns in each side gutter so nothing runs behind the text.
      const narrow = w < 640
      dashW = narrow ? 4 : DASH_W
      pitch = narrow ? 6 : COL
      cols = narrow ? 2 : Math.max(2, Math.floor((w * 0.34) / COL))
      bands = Array.from({ length: cols }, () => {
        const list: Band[] = []
        let y = -Math.random() * rows
        while (y < rows) {
          list.push(band(y))
          y += 18 + Math.random() * 30
        }
        return list
      })
      // Keep an oval around the headline clear; inner columns only show near the top and bottom.
      vis = new Float32Array(cols * rows)
      near = new Float32Array(cols * rows)
      heat = new Float32Array(cols * rows * 2)
      const cx = w / 2
      const cy = h * 0.46
      for (let c = 0; c < cols; c++) {
        const x = c * pitch + 6 + dashW / 2
        for (let r = 0; r < rows; r++) {
          const y = r * ROW
          const d = ((x - cx) / (w * 0.37)) ** 2 + ((y - cy) / (h * 0.56)) ** 2
          vis[c * rows + r] = Math.max(0, Math.min(1, (d - 0.72) / 0.45))
          near[c * rows + r] = Math.max(0, Math.min(1, (d - 0.5) / 0.35))
        }
      }
    }

    // Each column's bands are ordered top to bottom; new ones enter above the top once there's a gap.
    const step = (dt: number) => {
      for (const list of bands) {
        for (const b of list) b.pos += b.speed * dt
        while (list.length && list[list.length - 1]!.pos - list[list.length - 1]!.len > rows) list.pop()
        const top = list[0]
        if (!top || top.pos - top.len > top.gap) list.unshift(band(-1))
      }
    }

    // Trail: lit dashes fade out a little each frame.
    const updatePointer = (dt: number) => {
      const decay = Math.pow(performance.now() - scrolledAt < 400 ? 0.97 : 0.93, dt * 60)
      for (let i = 0; i < heat.length; i++) heat[i]! *= decay
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      const trailing = ptr.active && performance.now() - ptr.movedAt < 120
      for (let c = 0; c < cols; c++) {
        // Intro: each column switches on from the outer edge inward, flashes, then settles.
        const delay = (c / cols) * 0.55
        const on = Math.max(0, Math.min(1, (t - delay) / 0.25))
        const flash = Math.max(0, Math.min(1, 1 - (t - delay - 0.35) / 0.9))
        const edge = 1 - (c / cols) * 0.45
        const level = new Float32Array(rows)
        const tint: (number[] | null)[] = new Array(rows).fill(null)
        for (const b of bands[c]!) {
          const head = Math.floor(b.pos)
          for (let k = 0; k < b.len; k++) {
            const r = head - k
            if (r < 0 || r >= rows) continue
            const a = k < 2 ? 1 : 0.95 * (1 - k / b.len) + 0.2
            if (a > level[r]!) {
              level[r] = a
              tint[r] = b.rgb
            }
          }
        }
        const xl = c * pitch + (w < 640 ? 2 : 6)
        const xr = w - xl - dashW
        for (let r = 0; r < rows; r++) {
          const m = vis[c * rows + r]! * on * edge
          const nm = near[c * rows + r]! * on
          if (m <= 0.01 && nm <= 0.01) continue
          const y = r * ROW + (ROW - DASH_H) / 2
          const lv = level[r]!
          const rgb = tint[r] ?? BLUE
          const base = m > 0.01 ? Math.max(0.06, lv, flash * 0.45) * m : 0
          for (let side = 0; side < 2; side++) {
            const x = side === 0 ? xl : xr
            const i = side * cols * rows + c * rows + r
            const dx = x + dashW / 2
            const dy = y + DASH_H / 2
            if (trailing) {
              const d = Math.hypot(dx - ptr.x, dy - ptr.y)
              if (d < TRAIL_R) heat[i] = Math.max(heat[i]!, 1 - d / TRAIL_R)
            }
            const hv = heat[i]! * nm
            let a = base
            let col = lv > 0 ? rgb : BLUE
            if (hv > 0.02 && hv * 0.95 > base) {
              a = Math.min(1, hv * 1.1)
              col = hash(i + c * 7.3) < 0.2 ? PINK : WHITE
            }
            if (a <= 0.01) continue
            ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`
            ctx.fillRect(x, y, dashW, DASH_H)
          }
        }
      }
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (visible && !document.hidden) {
        step(dt)
        updatePointer(dt)
        draw((now - start) / 1000)
      }
      raf = requestAnimationFrame(loop)
    }

    resize()
    if (reduce) {
      for (let i = 0; i < 120; i++) step(1 / 30)
      draw(10)
    } else {
      start = performance.now()
      last = start
      raf = requestAnimationFrame(loop)
    }

    const ro = new ResizeObserver(() => {
      resize()
      if (reduce) draw(10)
    })
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting)
    })
    io.observe(canvas)

    // The canvas sits behind the hero content, so listen on its section. Mouse only.
    const host = canvas.parentElement
    let client: { x: number; y: number } | null = null
    // Trail from scrolling fades slower, so a fast scroll leaves something to see.
    let scrolledAt = -1e9
    const track = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      const x = clientX - rect.left
      const y = clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        ptr.active = false
        return
      }
      if (!ptr.active || Math.hypot(x - ptr.x, y - ptr.y) > 3) ptr.movedAt = performance.now()
      ptr.x = x
      ptr.y = y
      ptr.active = true
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      client = { x: e.clientX, y: e.clientY }
      track(e.clientX, e.clientY)
    }
    // Scrolling moves the page under a still cursor without a pointermove; keep the trail following it.
    const onScroll = () => {
      if (!client) return
      scrolledAt = performance.now()
      track(client.x, client.y)
    }
    const onDocLeave = () => {
      client = null
      ptr.active = false
    }
    if (!reduce && trail && host) {
      // Page-wide, so a scroll that brings the hero back under a still cursor picks it up.
      window.addEventListener("pointermove", onMove, { passive: true })
      document.documentElement.addEventListener("pointerleave", onDocLeave)
      window.addEventListener("scroll", onScroll, { passive: true })
    }

    return () => {
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onDocLeave)
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [trail])

  return <canvas ref={ref} className={className} aria-hidden />
}
