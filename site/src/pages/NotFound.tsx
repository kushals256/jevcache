import { useEffect, useRef, useState } from "react"
import { type Game, startGame } from "@/world/game"

export default function NotFound() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef<Game>(null)
  const [skipped, setSkipped] = useState(0)
  const [over, setOver] = useState(false)

  useEffect(() => {
    const made = startGame(canvas.current!, matchMedia("(prefers-reduced-motion: reduce)").matches, (count, ended) => {
      setSkipped(count)
      setOver(ended)
    })
    game.current = made
    const key = (e: KeyboardEvent) => {
      // Leave the space bar alone while someone is on a link or button.
      if (e.code !== "Space" || e.repeat || (e.target as HTMLElement).closest("a, button")) return
      e.preventDefault()
      made.press()
    }
    addEventListener("keydown", key)
    return () => {
      made.stop()
      removeEventListener("keydown", key)
    }
  }, [])

  const score = `${skipped} ${skipped === 1 ? "model" : "models"} skipped`
  return (
    <main className="missing" id="content">
      <div className="text" data-ground="blue">
        <h1>There’s no page here</h1>
        <p className="lede">
          The address may be old or mistyped. Try <a href="/">the home page</a>, <a href="/agent-setup">agent setup</a> or{" "}
          <a href="/compare">the comparisons</a>. Or stay, and jump over a few models.
        </p>
      </div>
      <button type="button" className="game" onPointerDown={() => game.current?.press()} onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault()
          game.current?.press()
        }
      }}>
        <canvas ref={canvas} aria-hidden="true" />
        <span role="status">{over ? `${score}. Tap or press space to go again.` : skipped ? score : "Tap or press space to jump"}</span>
      </button>
    </main>
  )
}
