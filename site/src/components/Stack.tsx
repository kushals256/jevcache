import { type CSSProperties, Fragment, useState } from "react"
import { CopyLine } from "@/components/Copy"
import { Icon } from "@/components/Icon"
import { Arch } from "@/components/Logo"
import { Mosaic } from "@/components/Mosaic"

const HERE = "http://127.0.0.1:8080/v1"
type Option = { name: string; note?: string }

/** What your app is built with, and the one line that changes. The first and last lines are only there to show where. */
const APPS: (Option & { code: [string, string, string] })[] = [
  { name: "OpenAI for Node", code: ["const client = new OpenAI({", `baseURL: "${HERE}",`, "})"] },
  { name: "OpenAI for Python", code: ["client = OpenAI(", `base_url="${HERE}",`, ")"] },
  { name: "Vercel AI SDK", code: ["const openai = createOpenAI({", `baseURL: "${HERE}",`, "})"] },
  { name: "LangChain", code: ["const llm = new ChatOpenAI({ configuration: {", `baseURL: "${HERE}",`, "} })"] },
  { name: "Anything with a base URL", code: ["# in your app’s settings", `OPENAI_BASE_URL=${HERE}`, ""] },
]
/** Who compares a new question with the saved ones. */
const JUDGES: (Option & { env: string; so: string; local: boolean })[] = [
  { name: "Jev", note: "in the cloud, the default", env: "OPENROUTER_API_KEY=your-key", so: "The judge runs in the cloud, through OpenRouter, for about $0.00002 a question.", local: false },
  { name: "Kev", note: "on your machine", env: "ADJUDICATOR=kev", so: "The judge runs on your machine too, for free.", local: true },
  { name: "Laya", note: "on your machine", env: "ADJUDICATOR=laya", so: "The judge runs on your machine too, for free.", local: true },
  { name: "Your own", note: "any System One server", env: "ADJUDICATOR=systemone\nADJUDICATOR_URL=http://127.0.0.1:9000\nADJUDICATOR_MODEL=your-model", so: "The judge is yours, wherever you run it.", local: false },
  { name: "No judge", note: "exact repeats only", env: "ADJUDICATOR=none", so: "Without a judge, only word-for-word repeats are reused.", local: true },
]
/** Where questions go that MorrowCache can't answer. */
const MODELS: (Option & { env?: string; so: string; local?: boolean })[] = [
  { name: "OpenRouter", note: "the default", so: "New questions go to OpenRouter, with your own key." },
  { name: "OpenAI", env: "UPSTREAM_BASE_URL=https://api.openai.com/v1", so: "New questions go to OpenAI, with your own key." },
  { name: "Claude", note: "through OpenRouter", so: "New questions go to Claude through OpenRouter, with your own key." },
  { name: "Ollama", note: "on your machine", env: "UPSTREAM_BASE_URL=http://127.0.0.1:11434/v1", so: "New questions go to Ollama.", local: true },
  { name: "Another server", note: "vLLM, llama.cpp", env: "UPSTREAM_BASE_URL=https://your-server/v1", so: "New questions go to any server that speaks the Chat Completions API." },
]

/** Pick what you use on each side and see where MorrowCache sits, and the settings that put it there. */
export function Stack() {
  const [app, setApp] = useState(0)
  const [judge, setJudge] = useState(0)
  const [model, setModel] = useState(0)
  const places = [
    { id: "app", who: "Your app", ask: "What is it built with?", sign: <Icon name="app" size={3} />, options: APPS as Option[], at: app, pick: setApp },
    { id: "judge", who: "MorrowCache", ask: "Who decides if questions match?", sign: <Arch />, options: JUDGES as Option[], at: judge, pick: setJudge },
    { id: "model", who: "Your model", ask: "Who answers new questions?", sign: <Icon name="tower" size={3} />, options: MODELS as Option[], at: model, pick: setModel },
  ]
  const route = places.map(({ at }) => at).join()
  const [before, line, after] = APPS[app].code
  const env = [MODELS[model].env, JUDGES[judge].env].filter(Boolean).join("\n")
  return (
    <div className="patch">
      <Mosaic />
      <div className="places">
        {places.map(({ id, who, ask, sign, options, at, pick }, n) => (
          <Fragment key={id}>
            {n > 0 && (
              <div className="wire" style={{ "--a": places[n - 1].at, "--b": at } as CSSProperties} data-turn={n} aria-hidden="true">
                <i />
                {/* A new choice sends the question off again, along the new route. */}
                <b key={`question ${route}`} />
                <b key={`answer ${route}`} />
              </div>
            )}
            <fieldset className={id}>
              <legend className="sr">
                {who}. {ask}
              </legend>
              <div className="who" aria-hidden="true">
                {sign}
                <h3>{who}</h3>
                <p>{ask}</p>
              </div>
              <div className="list">
                {options.map(({ name, note }, i) => (
                  <label key={name}>
                    <input type="radio" name={id} checked={i === at} onChange={() => pick(i)} />
                    <b>{name}</b>
                    {note && <span>{note}</span>}
                  </label>
                ))}
              </div>
            </fieldset>
          </Fragment>
        ))}
      </div>
      <div className="result">
        <div>
          <h3>One line in your app</h3>
          <div className="code">
            <code>{before}</code>
            <CopyLine text={line} wide />
            {after && <code>{after}</code>}
          </div>
        </div>
        <div>
          <h3>And in MorrowCache’s .env file</h3>
          <div className="code">
            <CopyLine text={env} wide />
            <p role="status">
              {MODELS[model].so} {JUDGES[judge].so}
              {MODELS[model].local && JUDGES[judge].local && " Nothing leaves your machine."}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
