import { Article, Asked, H2, Sample, Table } from "@/components/Article"
import { INTEGRATIONS_FAQ } from "@/content/pageFaq"
import { GITHUB } from "@/content/links"

export default function Integrations() {
  return (
    <Article
      title="Point your SDK at MorrowCache"
      updated="2026-12-23"
      lede="MorrowCache speaks the OpenAI Chat Completions API. If your client lets you set a base URL, that is the only line you change."
      sources={[
        { label: "MorrowCache README", href: `${GITHUB}#readme` },
        { label: "AI SDK: OpenAI provider", href: "https://ai-sdk.dev/providers/ai-sdk-providers/openai" },
        { label: "Ollama: OpenAI compatibility", href: "https://docs.ollama.com/api/openai-compatibility" },
      ]}
    >
      <H2 id="start">Start MorrowCache</H2>
      <Sample label="Terminal">{`npx @kushalicious/jevcache@latest init    # writes OPENAI_BASE_URL into .env
npx @kushalicious/jevcache@latest start   # serves http://127.0.0.1:8080/v1`}</Sample>
      <p>
        You need Node 22.5 or newer, or Docker. New questions go to OpenRouter unless you say otherwise, so the examples
        use OpenRouter’s model names, such as <code>openai/gpt-4o-mini</code>. To use OpenAI directly, add{" "}
        <code>UPSTREAM_BASE_URL=https://api.openai.com/v1</code> to your <code>.env</code> file, and use OpenAI’s own
        model names and key.
      </p>

      <H2 id="openai-node">OpenAI for Node</H2>
      <Sample label="app.mjs">{`import OpenAI from "openai"

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "http://127.0.0.1:8080/v1", // was https://openrouter.ai/api/v1
})

const r = await client.chat.completions.create({
  model: "openai/gpt-4o-mini",
  messages: [{ role: "user", content: "Is there a cancellation fee?" }],
})
console.log(r.choices[0].message.content)`}</Sample>

      <H2 id="openai-python">OpenAI for Python</H2>
      <Sample label="app.py">{`import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["OPENROUTER_API_KEY"],
    base_url="http://127.0.0.1:8080/v1",
)

r = client.chat.completions.create(
    model="openai/gpt-4o-mini",
    messages=[{"role": "user", "content": "Is there a cancellation fee?"}],
)
print(r.choices[0].message.content)`}</Sample>
      <p>
        Both OpenAI SDKs also read <code>OPENAI_BASE_URL</code> from the environment, which is what <code>init</code>{" "}
        writes. If your app loads <code>.env</code> already, you may not need to touch the code.
      </p>

      <H2 id="vercel-ai-sdk">Vercel AI SDK</H2>
      <Sample label="app.ts">{`import { createOpenAI } from "@ai-sdk/openai"
import { generateText } from "ai"

const openai = createOpenAI({
  baseURL: "http://127.0.0.1:8080/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
})

const { text } = await generateText({
  model: openai.chat("openai/gpt-4o-mini"), // .chat = Chat Completions
  prompt: "Is there a cancellation fee?",
})`}</Sample>
      <aside>
        Use <code>openai.chat(…)</code>. On its own, <code>openai(…)</code> calls the newer Responses API, which
        MorrowCache answers with a 501 error.
      </aside>

      <H2 id="langchain">LangChain</H2>
      <Sample label="JavaScript">{`import { ChatOpenAI } from "@langchain/openai"

const llm = new ChatOpenAI({
  model: "openai/gpt-4o-mini",
  apiKey: process.env.OPENROUTER_API_KEY,
  configuration: { baseURL: "http://127.0.0.1:8080/v1" },
})`}</Sample>
      <Sample label="Python">{`import os
from langchain_openai import ChatOpenAI

llm = ChatOpenAI(
    model="openai/gpt-4o-mini",
    api_key=os.environ["OPENROUTER_API_KEY"],
    base_url="http://127.0.0.1:8080/v1",
)`}</Sample>

      <H2 id="curl">curl</H2>
      <Sample label="Terminal">{`curl -si http://127.0.0.1:8080/v1/chat/completions \\
  -H "Authorization: Bearer $OPENROUTER_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"openai/gpt-4o-mini","messages":[{"role":"user","content":"Is there a cancellation fee?"}]}' \\
  | grep -i x-jevcache`}</Sample>
      <p>Run it twice. The first prints MISS and the second prints HIT.</p>

      <H2 id="local-models">Models on your own machine</H2>
      <p>
        MorrowCache can send new questions to any server that speaks the same API. Run the judge on your machine too, with{" "}
        <code>ADJUDICATOR=kev</code> or <code>laya</code>, and nothing leaves it.
      </p>
      <Sample label=".env">{`UPSTREAM_BASE_URL=http://127.0.0.1:11434/v1   # Ollama
# UPSTREAM_BASE_URL=http://127.0.0.1:8000/v1  # vLLM (Laya uses port 8000 too)
# llama.cpp's server uses port 8080, like MorrowCache, so move one of them:
# PORT=8090`}</Sample>

      <H2 id="agents">Coding agents</H2>
      <p>
        Claude Code has a plugin. Run <code>/morrowcache:setup</code> in your project and it finds where your app calls a
        model, starts MorrowCache, changes the base URL and shows you a saved answer coming back. Later,{" "}
        <code>/morrowcache:stats</code> explains your numbers.
      </p>
      <Sample label="Claude Code">{`/plugin marketplace add kushals256/jevcache
/plugin install morrowcache@morrowcache`}</Sample>
      <p>
        In Codex, Cursor and other agents, paste <a href="/agent-setup">the setup prompt</a>. Either way it caches the
        calls your app makes. The agent’s own calls aren’t touched.
      </p>

      <H2 id="headers">Headers</H2>
      <p>You don’t need any of these to start. They tell you what happened, and let one request behave differently.</p>
      <Table
        label="Headers on every response"
        head={["On the response", "What it tells you"]}
        rows={[
          ["`X-Jevcache`", "HIT, MISS or BYPASS"],
          [
            "`X-Jevcache-Tier`",
            "How it matched. `exact` means word for word and `jev` means the judge agreed. A `turn_` in front means it was in the middle of a conversation",
          ],
          ["`X-Jevcache-Intent`", "The judge’s score, from 0 to 1, when the judge decided"],
          ["`X-Jevcache-Reason`", "Why a request went to the model, when there is a specific reason"],
        ]}
      />
      <Table
        label="Headers you can send"
        head={["On your request", "What it does"]}
        rows={[
          ["`X-Jevcache-Bypass: 1`", "Skips the cache for this request"],
          ["`X-Jevcache-Max-Age-Seconds: 3600`", "Ignores saved answers older than this"],
          [
            "`X-Jevcache-Tenant: customer-42`",
            "Gives this customer a separate cache. Without it, requests that use the same API key share one",
          ],
        ]}
      />

      <H2 id="faq">Questions</H2>
      <Asked items={INTEGRATIONS_FAQ} />
    </Article>
  )
}
