import { type CSSProperties, useEffect, useRef } from "react"
import { Icon } from "@/components/Icon"

/**
 * Two real pairs of questions, then 375 more. Similarity is all-MiniLM-L6-v2 and the judge is Jev 1.13,
 * both at a cut-off of 0.85: 0.86 and 0.99 against 0.94 and 0. Explained at /benchmark#one-word-apart.
 */
const PAIRS = [
  {
    ask: ["Will I be charged a fee to cancel?", "Is there a cancellation fee?"],
    so: "Different words, same answer",
    similar: { right: true, does: "Reuses the answer", so: "Good. It’s the same question." },
    judge: { does: "Reuses the answer", so: "Good. It’s the same question." },
  },
  {
    ask: ["Is there a fee to cancel within 2 hours?", "Is there a fee to cancel after 2 hours?"],
    so: "One word apart, opposite answers",
    similar: { right: false, does: "Reuses the answer", so: "The customer is told it’s free. It costs $5." },
    judge: { does: "Asks the model", so: "The customer hears about the $5." },
  },
]
const TESTED = 375
const [COLUMNS, ROWS] = [25, 15]

/** Which windows are lit. Always the same ones, so the built page and the browser agree. */
const lit = (() => {
  let n = 11
  const order = Array.from({ length: TESTED }, (_, i) => i)
  for (let i = TESTED - 1; i > 0; i--) {
    n = (n * 16807) % 2147483647
    const j = n % (i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
})()

/** A building with one window for each pair tested. Lit windows are wrong matches. */
function Building({ wrong }: { wrong: number }) {
  const at = (i: number) => [4 + (i % COLUMNS) * 3, 9 + Math.floor(i / COLUMNS) * 3]
  const [w, h] = [COLUMNS * 3 + 7, ROWS * 3 + 9]
  return (
    <svg className="building" viewBox={`0 0 ${w} ${h}`} width={w * 3} height={h * 3} shapeRendering="crispEdges" aria-hidden="true">
      <path className="walls" d={`M2 ${h}V6h6V3h3V0h1v3h3v3h${w - 17}V${h}z`} />
      <path className="dark" d={Array.from({ length: TESTED }, (_, i) => `M${at(i).join(" ")}h2v2h-2z`).join("")} />
      {lit.slice(0, wrong).map((i, turn) => (
        <rect key={i} x={at(i)[0]} y={at(i)[1]} width={2} height={2} style={{ "--turn": turn } as CSSProperties} />
      ))}
    </svg>
  )
}

export function Meaning() {
  const root = useRef<HTMLDivElement>(null)
  // The wrong matches light up one by one when people get here. Without scripts they are simply on.
  useEffect(() => {
    const el = root.current!
    const test = el.querySelector(".test")!
    if (test.getBoundingClientRect().top < innerHeight) return
    el.dataset.lights = "off"
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && (el.dataset.lights = "on"), { threshold: 0.6 })
    watch.observe(test)
    return () => watch.disconnect()
  }, [])

  const verdict = (who: string, right: boolean, does: string, so: string) => (
    <div role="cell" data-head={who} data-right={right}>
      <p className="does">
        <Icon name={right ? "check" : "cross"} size={3} />
        {does}
      </p>
      <p>{so}</p>
    </div>
  )
  return (
    <div className="meaning frame" role="table" aria-label="A similarity cache and MorrowCache on the same questions" ref={root}>
      <div className="trow" role="row">
        <span role="columnheader">Two questions</span>
        <span role="columnheader">A similarity cache</span>
        <span role="columnheader">MorrowCache</span>
      </div>
      {PAIRS.map(({ ask, so, similar, judge }) => (
        <div className="trow" role="row" key={so}>
          <div role="rowheader">
            <p className="ask">{ask[0]}</p>
            <p className="ask">{ask[1]}</p>
            <p>{so}</p>
          </div>
          {verdict("A similarity cache", similar.right, similar.does, similar.so)}
          {verdict("MorrowCache", true, judge.does, judge.so)}
        </div>
      ))}
      <div className="trow test" role="row">
        <div role="rowheader">
          <p className="ask">Then we tried {TESTED} pairs that look alike and mean different things.</p>
          <p>Every window is one pair. The lit ones got a wrong answer.</p>
        </div>
        {([["A similarity cache", 26], ["MorrowCache", 2]] as const).map(([who, wrong]) => (
          <div role="cell" className="wrong" key={who} data-head={who}>
            <p data-who={who}>
              <b>{wrong}</b> wrong
            </p>
            <Building wrong={wrong} />
          </div>
        ))}
      </div>
    </div>
  )
}
