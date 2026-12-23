import { useEffect, useRef, useState } from "react"
import { Icon } from "@/components/Icon"
import type { Board, Check, Place } from "@/world/board"

type Said = [headline: string, text: string]
const PLACES: [Place, string][] = [
  ["app", "Your app"],
  ["gate", "MorrowCache"],
  ["model", "The model"],
]
/** What each check looks at, and what happens in the three places while a question passes it. */
const CHECKS: { id: Check; name: string; title: string; says: Record<Place, Said> }[] = [
  {
    id: "exact",
    name: "Exact",
    title: "The same question again",
    says: {
      app: ["“Will I be charged a fee to cancel?”", "You already paid for an answer to this, word for word."],
      gate: ["Already saved", "The request is identical, so the saved answer goes straight back. It takes a few milliseconds."],
      model: ["Not called", "Nothing to pay."],
    },
  },
  {
    id: "intent",
    name: "Intent",
    title: "The same question, reworded",
    says: {
      app: ["“Is there a cancellation fee?”", "The same question, asked in someone else’s words."],
      gate: ["Same meaning", "A small judge model compares it with the saved question and agrees. That takes about half a second."],
      model: ["Not called", "You pay only for the judge, about $0.00002."],
    },
  },
  {
    id: "job",
    name: "Job",
    title: "Your agent retries a job",
    says: {
      app: ["“Write the release notes.” Attempt 2", "Your agent lost its connection, so it sends the same step again."],
      gate: ["Same job", "The conversation so far is identical and so is the request, so the answer from attempt 1 goes back."],
      model: ["Not called", "It already did this work once."],
    },
  },
  {
    id: "refuse",
    name: "Refuse",
    title: "An old answer would be wrong",
    says: {
      app: ["“What’s the price of Bitcoin right now?”", "Whatever the answer was earlier, it isn’t anymore."],
      gate: ["Not reused", "Live prices, tool calls and anything the judge isn’t sure about always go through."],
      model: ["Answers as usual", "As if MorrowCache weren’t there."],
    },
  },
]

/** The four checks, one at a time, over a picture of a question on its way. They take turns until someone picks one. */
export function Checks() {
  const [check, setCheck] = useState<Check>("exact")
  const [at, setAt] = useState<{ place: Place; answered: boolean }>()
  const picked = useRef(false)
  const turn = useRef(0)
  const root = useRef<HTMLDivElement>(null)
  const board = useRef<Board>(undefined)

  useEffect(() => {
    let left = false
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    void import("@/world/board").then(({ startBoard }) => {
      if (left) return
      const el = root.current!
      board.current = startBoard(el.querySelector(".view")!, () => calm.matches, {
        place: (place, answered) => setAt({ place, answered }),
        time: (part) => el.style.setProperty("--done", part.toFixed(3)),
        end: () => {
          if (picked.current) board.current?.play(CHECKS[turn.current].id)
          else setCheck(CHECKS[(turn.current + 1) % CHECKS.length].id)
        },
      })
    })
    return () => {
      left = true
      board.current?.stop()
    }
  }, [])
  useEffect(() => {
    turn.current = CHECKS.findIndex(({ id }) => id === check)
    board.current?.play(check)
  }, [check])

  const pick = (id: Check) => {
    picked.current = true
    setCheck(id)
  }

  return (
    <div className="checks frame" ref={root}>
      <fieldset className="tabs">
        <legend className="sr">Pick a check to see what it does</legend>
        {CHECKS.map(({ id, name, title }) => (
          <label key={id}>
            <input type="radio" name="check" value={id} checked={id === check} onChange={() => pick(id)} onClick={() => id === check && board.current?.play(id)} />
            <Icon name={id} size={3} />
            <b>{name}</b>
            <span>{title}</span>
          </label>
        ))}
      </fieldset>
      <div className="view" aria-hidden="true">
        <picture>
          <source media="(max-width: 720px)" srcSet="/world/board-tall.png" width={280} height={84} />
          <img src="/world/board.png" alt="" width={560} height={120} loading="lazy" decoding="async" />
        </picture>
        <canvas />
      </div>
      <div className="stack">
        {CHECKS.map(({ id, name, title, says }) => (
          <div key={id} className="cells" data-check={id} role="group" aria-label={`${name}: ${title}`}>
            {PLACES.map(([place, who]) => {
              const here = id === check && at?.place === place
              return (
                <div key={place} data-lit={here ? (at.answered ? "answer" : "question") : undefined}>
                  <p className="who">{who}</p>
                  <h3>{says[place][0]}</h3>
                  <p>{says[place][1]}</p>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
