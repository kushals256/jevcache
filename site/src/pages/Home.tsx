import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react"
import { Checks } from "@/components/Checks"
import { Closing } from "@/components/Closing"
import { CopyLine, CopyPrompt } from "@/components/Copy"
import { Faq } from "@/components/Faq"
import { HeroWord } from "@/components/HeroWord"
import { Icon, type IconName } from "@/components/Icon"
import { Meaning } from "@/components/Meaning"
import { Stack } from "@/components/Stack"
import { Stats } from "@/components/Stats"
import { BASE_URL_SNIPPET, INSTALL } from "@/content/agentPrompt"
import { GITHUB } from "@/content/links"
import { BEATS, type Beat, FLIGHT } from "@/world/path"

/** The opening picture for upright screens. The first that fits is used, and scripts/write-routes.mjs loads the same one early. */
const OPENING = [
  ["slim", "(max-aspect-ratio: 99/200)"],
  ["tall", "(max-aspect-ratio: 31/50)"],
  ["tablet", "(orientation: portrait)"],
] as const

/** A caption sits in the page at the point of the flight it belongs to, and stays put while it can be read. */
function Caption({ at, children }: { at: Beat; children: ReactNode }) {
  const [from, to] = BEATS[at]
  const start = Math.max(0, from - 0.05)
  return (
    <section className={`beat ${at}`} data-beat={at} style={{ "--from": start, "--long": to - start + 1.2 } as CSSProperties}>
      <div className="say">{children}</div>
    </section>
  )
}

const FIT: { title: string; items: [IconName, string, string][] }[] = [
  {
    title: "Worth it for",
    items: [
      ["chat", "Support bots and help pages", "People ask the same things in their own words."],
      ["again", "Agents", "They retry steps and run the same jobs again."],
      ["list", "Tests, evals and demos", "They send the same prompts all day."],
    ],
  },
  {
    title: "Not worth it for",
    items: [
      ["fresh", "Questions that never repeat", "With nothing to reuse, it only adds a stop on the way."],
      ["person", "Answers for one person only", "A balance or an order status shouldn’t be reused."],
      ["servers", "Several servers sharing one cache", "MorrowCache is one program with one file."],
    ],
  },
]

const AGENT_DOES = [
  "Installs MorrowCache and starts it",
  "Points your app at it",
  "Asks one question two ways, so you see it work",
  "Keeps your keys in your own .env file",
]
const YOURSELF = [
  { title: "Start it", text: "The first run asks for your OpenRouter key.", code: INSTALL },
  { title: "Point your app at it", text: "This one line is all that changes in your code.", code: BASE_URL_SNIPPET },
  { title: "See it work", text: "It asks one question two ways and shows which answers were reused.", code: `${INSTALL} verify` },
]

/** The two ways to set it up, side by side. Once the prompt is copied, the agent's list ticks itself off. */
function Setup() {
  const [run, setRun] = useState(0)
  return (
    <div className="ways">
      <div data-ground="blue">
        <h3>Let your coding agent do it</h3>
        <p>Paste one prompt into Claude Code, Codex or Cursor. It runs every command for you.</p>
        <CopyPrompt onCopied={() => setRun((n) => n + 1)} />
        <ul className="does-it" key={run} data-run={run > 0}>
          {AGENT_DOES.map((step, i) => (
            <li key={step} style={{ "--turn": i } as CSSProperties}>
              <Icon name="check" size={3} />
              {step}
            </li>
          ))}
        </ul>
      </div>
      <div className="frame">
        <div>
          <h3>Or start it yourself</h3>
          <p>You need Node 22.5 or newer.</p>
        </div>
        <ol>
          {YOURSELF.map(({ title, text, code }) => (
            <li key={title}>
              <b>{title}</b>
              <p>{text}</p>
              <CopyLine text={code} wide />
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

export default function Home() {
  const page = useRef<HTMLElement>(null)
  useEffect(() => {
    // Search engines and link previews read the long title in the HTML. A browser tab only has room for the name.
    document.title = "morrowcache"
  }, [])
  useEffect(() => {
    let stop: (() => void) | undefined
    let left = false
    // The scene is its own download, so the words never wait for it.
    void import("@/world/flight").then(({ startFlight }) => {
      if (!left) stop = startFlight(page.current!)
    })
    return () => {
      left = true
      stop?.()
    }
  }, [])

  return (
    <main className="home" id="top" ref={page}>
      <div className="backdrop" aria-hidden="true">
        <div className="sky">
          <picture>
            {OPENING.map(([shape, media]) => (
              <source key={shape} media={media} srcSet={`/world/hero-${shape}.png`} />
            ))}
            <img className="still" src="/world/hero.png" alt="" width={720} height={300} fetchPriority="high" />
          </picture>
          <canvas />
        </div>
      </div>

      <div className="flight" style={{ "--long": FLIGHT + 1 } as CSSProperties}>
        <Caption at="hero">
          {/* Screen readers get the whole sentence at once, without the typing. */}
          <h1 aria-label="Skip the model when the question is rephrased, retried or the same">
            <span>Skip the model</span> <span>when the question</span>{" "}
            <span>
              is <HeroWord />
            </span>
          </h1>
          <p>
            MorrowCache is a small program that sits between your app and its AI model. When a question comes back, even
            in different words, it returns the answer you already paid for instead of calling the model again.
          </p>
          <div className="row">
            <CopyPrompt />
            <CopyLine />
          </div>
          <Stats />
          <p className="cue">Scroll to see how it works</p>
        </Caption>
        <Caption at="gate">
          <h2>This gate is MorrowCache.</h2>
          <p>It runs on your own machine. Your app sends every question here first.</p>
        </Caption>
        <Caption at="trip">
          <h2>A new question goes on to the model.</h2>
          <p>
            MorrowCache looks through the answers it has saved. Nothing fits yet, so it sends the question to the model:
            the tower ahead.
          </p>
        </Caption>
        <Caption at="paid">
          <h2>You pay for the whole trip.</h2>
          <p>
            The model charges for everything it reads and writes, and your customer waits. On the way back, MorrowCache
            keeps a copy of the answer.
          </p>
        </Caption>
        <Caption at="again">
          <h2>Then the question comes back, reworded.</h2>
          <p>
            An ordinary cache only looks for the exact same text. It finds no match, so you pay for the same trip twice.
          </p>
        </Caption>
        <Caption at="here">
          <h2>This time, the answer is already here.</h2>
          <p>
            A small, fast judge model reads both questions and decides they mean the same thing. The saved answer goes
            out. The big model is never called.
          </p>
        </Caption>
        <Caption at="back">
          <h2>Back in half a second.</h2>
          <p>Your customer barely waits, and you don’t pay for the same answer twice.</p>
        </Caption>
      </div>

      <div className="reading">
        <section id="how" data-ground="blue">
          <div className="in">
            <h2>Four checks between your agent and the bill.</h2>
            <p className="lede">
              The first three answer from what you’ve already paid for. The last one lets a question through when an old
              answer would be wrong.
            </p>
            <Checks />
          </div>
        </section>

        <section id="meaning" data-ground="blue">
          <span id="problem" />
          <span id="benchmark" />
          <div className="in">
            <h2>It reads the meaning, not the words.</h2>
            <p className="lede">
              Most caches that match reworded questions compare how alike they look. MorrowCache has a small judge model
              read both.
            </p>
            <Meaning />
            <p className="more">
              When the judge isn’t sure, the question goes to the model.{" "}
              <a href="/benchmark">See every number and how it was measured</a>
            </p>
          </div>
        </section>

        <section id="works" data-ground="ink">
          <div className="in">
            <h2>Sits in front of what you already use.</h2>
            <p className="lede">
              Your app talks to MorrowCache as if it were the model. Pick what you use to see the one line that changes.
            </p>
            <Stack />
          </div>
        </section>

        <section id="fit" data-ground="ink">
          <div className="in">
            <h2>It pays off when questions repeat.</h2>
            <div className="fit">
              {FIT.map(({ title, items }) => (
                <div key={title}>
                  <h3>{title}</h3>
                  <ul>
                    {items.map(([icon, name, text]) => (
                      <li key={name}>
                        <Icon name={icon} size={4} />
                        <b>{name}</b>
                        <p>{text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="setup" data-ground="ink">
          <span id="agent" />
          <span id="start" />
          <div className="in">
            <h2>Running in minutes.</h2>
            <Setup />
            <p className="more">
              More ways in: <a href="/agent-setup">the full agent guide</a>,{" "}
              <a href="/integrations">code for each SDK</a>, <a href="/integrations#agents">the Claude Code plugin</a>{" "}
              and <a href={`${GITHUB}#readme`}>Docker</a>.
            </p>
          </div>
        </section>

        <section id="questions" data-ground="ink">
          <div className="in">
            <h2>Common questions</h2>
            <Faq />
          </div>
        </section>
      </div>

      <div className="finale">
        <Closing />
      </div>
    </main>
  )
}
