import { useEffect, useRef } from "react"
import { typeOut } from "@/world/typing"

const WORDS = ["rephrased", "retried", "same"]

/** The end of the headline. It types each word out, takes it back and moves on to the next. */
export function HeroWord() {
  const root = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = root.current!
    const text = el.firstChild as Text
    return typeOut(el, WORDS, (now, typing) => {
      text.data = now
      // The cursor blinks only while it waits, as in a terminal.
      el.toggleAttribute("data-typing", typing)
    })
  }, [])
  return (
    <span className="word" ref={root}>
      {WORDS[0]}
    </span>
  )
}
