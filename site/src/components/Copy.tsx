import { type ReactNode, useEffect, useRef, useState } from "react"
import { Flood } from "@/components/Flood"
import { Icon } from "@/components/Icon"
import { AGENT_PROMPT, INSTALL } from "@/content/agentPrompt"

type State = "idle" | "copied" | "failed"

async function write(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers, and pages opened without https.
    const area = document.createElement("textarea")
    area.value = text
    area.style.cssText = "position:fixed;opacity:0"
    document.body.append(area)
    area.select()
    const ok = document.execCommand("copy")
    area.remove()
    return ok
  }
}

function useCopy(text: string) {
  const [state, setState] = useState<State>("idle")
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = async () => {
    const ok = await write(text)
    setState(ok ? "copied" : "failed")
    clearTimeout(timer.current)
    if (ok) timer.current = window.setTimeout(() => setState("idle"), 2400)
    return ok
  }
  return { state, copy }
}

/** Labels that take each other's place in the same spot, so the button never changes size. */
function Roll({ state, idle, failed }: { state: State; idle: ReactNode; failed: string }) {
  const labels: [State, ReactNode][] = [
    ["idle", idle],
    ["copied", "Copied"],
  ]
  if (state === "failed") labels.push(["failed", failed])
  return (
    <span className="roll">
      {labels.map(([name, label]) => (
        <span key={name} data-now={name === state} aria-hidden={name !== state}>
          {label}
        </span>
      ))}
    </span>
  )
}

/** The picture beside a label turns from two sheets into a tick. */
function Mark({ state }: { state: State }) {
  return (
    <span className="roll mark-icon">
      <span data-now={state !== "copied"}>
        <Icon name="copy" />
      </span>
      <span data-now={state === "copied"}>
        <Icon name="check" />
      </span>
    </span>
  )
}

/** The part of a copy button that says so. */
function Chip({ state }: { state: State }) {
  return (
    <span className="chip" data-state={state}>
      <Flood hover="bone" done={state === "copied"} />
      <Roll state={state} idle="Copy" failed="Couldn’t copy" />
      <Mark state={state} />
    </span>
  )
}

/** A command or a line of code. Pressing anywhere on it copies it. */
export function CopyLine({ text = INSTALL, wide = false }: { text?: string; wide?: boolean }) {
  const { state, copy } = useCopy(text)
  return (
    <button type="button" className={wide ? "cmd wide" : "cmd"} onClick={copy}>
      <code>{text}</code>
      <Chip state={state} />
      <Said state={state}>Copied</Said>
    </button>
  )
}

/** Small copy control for code samples. */
export function CopyCode({ text }: { text: string }) {
  const { state, copy } = useCopy(text)
  return (
    <button type="button" className="copy-code" onClick={copy}>
      <Chip state={state} />
      <Said state={state}>Copied</Said>
    </button>
  )
}

/** The main button. It answers in place: nothing around it moves. */
export function CopyPrompt({ onCopied }: { onCopied?: () => void }) {
  const { state, copy } = useCopy(AGENT_PROMPT)
  const press = async () => {
    // Some browsers don't let pages copy. Then the button leads to the prompt instead.
    if (state === "failed") return location.assign("/agent-setup#prompt")
    if (await copy()) onCopied?.()
  }
  return (
    <button type="button" className="btn" data-state={state} onClick={press}>
      <Flood done={state === "copied"} />
      <Agents />
      <Roll state={state} idle="Copy setup prompt" failed="Open it instead" />
      <Mark state={state} />
      <Said state={state}>Copied. Paste it into Claude Code, Codex or Cursor.</Said>
    </button>
  )
}

/** For people who can't see the button change. */
function Said({ state, children }: { state: State; children: string }) {
  return (
    <span className="sr" role="status">
      {state === "copied" && children}
      {state === "failed" && "Your browser blocked copying."}
    </span>
  )
}

/** Claude, Codex and Cursor. */
function Agents() {
  return (
    <span className="agents" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2.35"
          d="m12.5 12.5 1-9.5m-1 9.5 6-7.5m-6 7.5 8.5-2m-8.5 2L21 14m-8.5-1.5 7 6m-7-6L17 20m-4.5-7.5-1 8.5m1-8.5L7 20m5.5-7.5L5 17m7.5-4.5L3 12m9.5.5-8-6m8 6L7.5 3"
        />
      </svg>
      <svg viewBox="0 0 24 24">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M8.086.457a6.1 6.1 0 0 1 3.046-.415q2 .23 3.564 1.7a.12.12 0 0 0 .107.029q2.112-.519 4.061.366l.063.03.154.076q2.036 1.055 2.918 3.198a5.6 5.6 0 0 1 .421 2.126 5.7 5.7 0 0 1-.18 1.631.17.17 0 0 0 .04.155 6 6 0 0 1 1.578 2.891q.577 2.852-1.183 5.14l-.182.22a6.06 6.06 0 0 1-2.934 1.851.16.16 0 0 0-.108.102c-.255.736-.511 1.364-.987 1.992-1.199 1.582-2.962 2.462-4.948 2.451q-2.374-.012-4.21-1.736a.14.14 0 0 0-.14-.032c-.518.167-1.04.191-1.604.185a5.9 5.9 0 0 1-2.595-.622 6.06 6.06 0 0 1-2.146-1.781c-.203-.269-.404-.522-.551-.821a8 8 0 0 1-.495-1.283 6.1 6.1 0 0 1-.017-3.064.2.2 0 0 0 .008-.074.1.1 0 0 0-.037-.064 6 6 0 0 1-1.38-2.202 5.2 5.2 0 0 1-.333-1.589 6.9 6.9 0 0 1 .188-2.132q.675-2.226 2.577-3.493.424-.282.802-.438.429-.179.861-.304a.13.13 0 0 0 .087-.087A6 6 0 0 1 5.635 2.31Q6.655 1.04 8.086.457m-.804 7.85a.848.848 0 0 0-1.473.842l1.694 2.965-1.688 2.848a.849.849 0 0 0 1.46.864l1.94-3.272a.85.85 0 0 0 .007-.854zm5.446 6.24a.849.849 0 0 0 0 1.695h4.848a.849.849 0 0 0 0-1.696z"
        />
      </svg>
      <svg viewBox="0 0 24 24">
        <path
          fill="currentColor"
          d="M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23"
        />
      </svg>
    </span>
  )
}
