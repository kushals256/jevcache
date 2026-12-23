import { useEffect, useRef } from "react"
import { clamp, packed } from "@/world/pixels"

const BLUES = [0x7397e0, 0x83a6ee, 0x94b8ff, 0xa9c6ff, 0xbfd4ff].map(packed)
/** Milliseconds between two drawings. The tiles drift slowly, so ten a second is plenty. */
const BEAT = 100
/** How fast a ripple spreads, in tiles a second, and for how long. */
const [SPREAD, LASTS] = [34, 1300]

/**
 * A field of blue tiles that drift like light on water, and ripple when something on them is picked.
 * One canvas pixel is one tile. --across in the CSS says how many fit side by side.
 */
export function Mosaic() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const field = canvas.parentElement!
    const g = canvas.getContext("2d")
    if (!g) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    let image = g.createImageData(1, 1)
    let tile = 1
    let ripple = { x: 0, y: 0, began: -LASTS }
    let timer = 0
    let frame = 0

    const draw = (now: number) => {
      const { width, height } = image
      const px = new Uint32Array(image.data.buffer)
      const t = calm.matches ? 4.2 : now / 1400
      const far = ((now - ripple.began) / 1000) * SPREAD
      const strong = calm.matches ? 0 : clamp(1 - (now - ripple.began) / LASTS)
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const own = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
          const v =
            Math.sin(x * 0.33 + t * 0.7 + Math.sin(y * 0.21 + t * 0.4) * 1.4) * 0.45 +
            Math.sin(y * 0.27 - t * 0.5 + x * 0.11) * 0.35 +
            Math.sin((own - Math.floor(own)) * 6.283 + t * 1.3) * 0.2 +
            strong * 1.6 * clamp(1 - Math.abs(Math.hypot(x - ripple.x, y - ripple.y) - far) / 2.5)
          px[y * width + x] = BLUES[clamp(Math.floor((v + 1) * 2.5), 0, 4)]
        }
      }
      g.putImageData(image, 0, 0)
      if (strong) frame = requestAnimationFrame(draw)
    }

    const fit = new ResizeObserver(() => {
      const across = Number(getComputedStyle(canvas).getPropertyValue("--across"))
      tile = field.clientWidth / across
      const down = Math.ceil(field.clientHeight / tile - 0.01)
      canvas.width = across
      canvas.height = down
      canvas.style.height = `${down * tile}px`
      image = g.createImageData(across, down)
      draw(performance.now())
    })
    fit.observe(field)
    // It drifts only while it's on the screen.
    const watch = new IntersectionObserver(([entry]) => {
      clearInterval(timer)
      if (entry.isIntersecting) timer = window.setInterval(() => calm.matches || draw(performance.now()), BEAT)
    })
    watch.observe(canvas)
    const pick = (e: Event) => {
      const [from, face] = [(e.target as HTMLElement).getBoundingClientRect(), field.getBoundingClientRect()]
      ripple = { x: (from.left + from.width / 2 - face.left) / tile, y: (from.top + from.height / 2 - face.top) / tile, began: performance.now() }
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    }
    field.addEventListener("change", pick)
    return () => {
      clearInterval(timer)
      cancelAnimationFrame(frame)
      fit.disconnect()
      watch.disconnect()
      field.removeEventListener("change", pick)
    }
  }, [])

  return <canvas className="mosaic" ref={ref} width={1} height={1} aria-hidden="true" />
}
