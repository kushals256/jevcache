/** Milliseconds: how long a text stays, then per letter typed and deleted, then the gap before the next. */
const [HOLD, TYPE, DELETE, GAP] = [2000, 85, 45, 220]

/**
 * Types the texts out one after another, starting with the first one complete. It rests while `el` is out
 * of sight, and does nothing for people who prefer less motion.
 */
export function typeOut(el: Element, texts: readonly string[], show: (text: string, typing: boolean) => void) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  let [at, letters, back, timer, seen] = [0, texts[0].length, false, 0, false]
  const step = () => {
    timer = 0
    if (!seen || document.hidden) return
    const text = texts[at]
    let wait = back ? DELETE : TYPE
    if (!back && letters === text.length) {
      back = true
      wait = HOLD
    } else if (back && letters === 0) {
      back = false
      at = (at + 1) % texts.length
      wait = GAP
    } else {
      letters += back ? -1 : 1
    }
    show(texts[at].slice(0, letters), wait < GAP)
    timer = window.setTimeout(step, wait)
  }
  const wake = () => {
    if (!timer) step()
  }
  const watch = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting
    wake()
  })
  watch.observe(el)
  document.addEventListener("visibilitychange", wake)
  return () => {
    clearTimeout(timer)
    watch.disconnect()
    document.removeEventListener("visibilitychange", wake)
  }
}
