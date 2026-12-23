import { useEffect, useRef } from "react"
import { colors, createFlood, type Flood as Fill } from "@/world/flood"

const [HOVER, DONE] = [0, 1]

/**
 * Goes inside a button or link and colors its background: `hover` spreads from where the pointer comes in,
 * blue from where it was pressed. Without scripts the plain :hover rules in site.css apply instead.
 */
export function Flood({ hover = "pink", done = false }: { hover?: keyof typeof colors; done?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const fill = useRef<Fill>(undefined)
  const touch = useRef<{ x: number; y: number }>(undefined)

  useEffect(() => {
    const el = canvas.current!
    const button = el.closest<HTMLElement>("a, button")!
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    const flood = createFlood(el, () => calm.matches, [
      { color: colors[hover], time: 340 },
      { color: colors.blue, time: 460 },
    ])
    if (!flood) return
    fill.current = flood
    button.dataset.flood = ""
    const over = (e: PointerEvent) => {
      if (e.pointerType === "mouse") flood.set(HOVER, e.type === "pointerenter", e.clientX, e.clientY)
    }
    // Pressed with the keyboard, a click has no place of its own.
    const press = (e: MouseEvent) => (touch.current = e.detail ? { x: e.clientX, y: e.clientY } : undefined)
    button.addEventListener("pointerenter", over)
    button.addEventListener("pointerleave", over)
    button.addEventListener("click", press, true)
    return () => {
      flood.stop()
      button.removeEventListener("pointerenter", over)
      button.removeEventListener("pointerleave", over)
      button.removeEventListener("click", press, true)
    }
  }, [hover])

  useEffect(() => {
    const face = canvas.current!.getBoundingClientRect()
    const { x, y } = touch.current ?? { x: face.left + face.width / 2, y: face.top + face.height / 2 }
    fill.current?.set(DONE, done, x, y)
  }, [done])

  return <canvas className="flood" ref={canvas} width={1} height={1} aria-hidden="true" />
}
