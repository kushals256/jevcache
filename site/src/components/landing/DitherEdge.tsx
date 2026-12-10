import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

/**
 * A pixel-dithered fade between two sections. Drop it between them: it takes no
 * height and draws a strip of square cells in `color` over the neighbouring
 * section, solid at the seam and thinning out away from it (ordered Bayer dither).
 *
 * `into="above"` spreads the color up into the section before the seam;
 * `into="below"` spreads it down into the section after.
 */

const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
]

export function DitherEdge({
  color,
  into,
  height = 72,
  cell = 4,
  opacity = 1,
  className,
}: {
  color: string
  into: "above" | "below"
  height?: number
  cell?: number
  opacity?: number
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = color
      const cols = Math.ceil(w / cell)
      const rows = Math.ceil(h / cell)
      for (let r = 0; r < rows; r++) {
        // Density 1 at the seam, 0 at the far edge, eased so it thins quickly.
        const fromSeam = into === "above" ? (rows - 1 - r) / rows : r / rows
        const t = (1 - fromSeam) ** 1.6
        for (let c = 0; c < cols; c++) {
          if (t > (BAYER[r % 8]![c % 8]! + 0.5) / 64) ctx.fillRect(c * cell, r * cell, cell, cell)
        }
      }
    }

    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [color, into, cell])

  return (
    <div aria-hidden className={cn("pointer-events-none relative z-[1] h-0", className)}>
      <canvas
        ref={ref}
        className={cn("absolute inset-x-0 w-full", into === "above" ? "bottom-0" : "top-0")}
        style={{ height, opacity }}
      />
    </div>
  )
}
