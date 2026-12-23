# MorrowCache

<p align="center">
  <img src="docs/github-social-preview.png" alt="MorrowCache: a local cache that skips the model on repeated and reworded questions" width="100%" />
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@kushalicious/jevcache"><img src="https://img.shields.io/npm/v/@kushalicious/jevcache.svg?style=for-the-badge" alt="npm version" /></a>
  <a href="https://github.com/kushals256/jevcache/pkgs/container/jevcache"><img src="https://img.shields.io/badge/docker-ghcr.io-blue?style=for-the-badge&logo=docker&logoColor=white" alt="Docker container" /></a>
  <a href="https://www.npmjs.com/package/@kushalicious/jevcache"><img src="https://img.shields.io/npm/dt/@kushalicious/jevcache.svg?label=npm%20downloads&style=for-the-badge&logo=npm&logoColor=white&color=2ea44f" alt="npm downloads, all time" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-yellow?style=for-the-badge" alt="MIT License" /></a>
  <a href="https://morrowcache.vercel.app"><img src="https://img.shields.io/badge/site-morrowcache-blueviolet?style=for-the-badge" alt="Website" /></a>
</p>

<p align="center">
  <strong>Routers pick a model. MorrowCache decides whether to call one.</strong>
</p>

MorrowCache is a local proxy for OpenAI-compatible chat APIs. Change your client's `baseURL` to it. When the same question comes back, in the same or different words, or an agent retries the same step, it answers from a local cache instead of paying for another model call. Everything else goes to your provider unchanged.

- **Package and CLI:** `@kushalicious/jevcache` / `jevcache`
- **Site:** [morrowcache.vercel.app](https://morrowcache.vercel.app)
- **For agents:** [morrowcache.vercel.app/llms.txt](https://morrowcache.vercel.app/llms.txt)

---

## Benchmark

<p align="center">
  <img src="docs/benchmark-card.png" alt="Benchmark: 8.2x faster on a reworded hit (3,244 ms to 394 ms); 0.00 false-hit rate on one live run of 100 pairs versus 0.48 for word overlap; tool calls are never replayed" width="100%" />
</p>

```text
call 1  "Explain mutexes simply please"   →  MISS  3,244 ms  (calls the model, stores the answer)
call 2  "Please explain mutexes simply"   →  HIT     394 ms  (judge: same intent 0.93 · same reply)
```

- **Faster:** in one verified run on a real app, a reworded question came back in 394 ms instead of 3,244 ms, about 8× faster, with the same cached reply.
- **Careful:** on a live judge run of 100 labelled pairs, the false-hit rate was **0.00**, against **0.48** for a plain word-overlap cutoff. That's one run, not a guarantee. The offline suite in [`results/eval.json`](./results/eval.json) has 103 pairs, where word overlap scores 0.49. Re-run it with `LIVE=1 npm run eval`.
- **Tools still run:** only final text is stored. A response with `tool_calls` is returned to you but never stored or replayed, so agent actions always really happen.

---

## How it works

<p align="center">
  <img src="docs/architecture-arch.png" alt="Architecture: requests enter the proxy; a hit jumps over the model to the stored answer, a miss goes through the model; final text is stored, tool calls are returned but never stored" width="100%" />
</p>

Every request takes one of two paths:

1. **Blue path (HIT).** The request matches a stored one exactly, or a judge model confirms the stored answer fully answers this new question. The stored answer comes back without calling your provider.
2. **Pink path (MISS).** Anything new, anything the judge isn't sure about, or anything when the judge is unreachable goes to your provider as normal. If the reply is final text, it's stored for next time. If it's a tool call, it's returned and never stored.

<p align="center">
  <img src="docs/how-it-works.png" alt="Four behaviours: exact cache, intent adjudicator, agent turn cache, and refusals for freshness, tool calls and judge timeouts" width="100%" />
</p>

### The request pipeline

```text
  Your app or agent  (OpenAI SDK, LangChain, Vercel AI SDK, Cursor, …)
          │  baseURL: http://127.0.0.1:8080/v1
          ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ MorrowCache (local)                                                     │
│                                                                         │
│  1. Policy        live questions, forced tools, logprobs, n>1 → BYPASS  │
│  2. Namespace     tenant + model + system prompt + tools + history      │
│  3. Exact key     sha-256 of the cleaned request ────────────► HIT      │
│  4. Shortlist     recent entries + word overlap, up to 5               │
│  5. Judge         same intent and still fresh? ──────────────► HIT      │
│                   unsure, error or timeout → continue (fails open)      │
└─────────────────────────────────────┬───────────────────────────────────┘
                                      ▼  MISS
  Your provider  (OpenRouter, OpenAI, or any OpenAI-compatible API)
          │
          ├── final text   → returned, and stored for next time
          └── tool_calls   → returned, never stored, never replayed
```

Requests only match inside their own namespace. Different customers, models, system prompts, tools or conversation histories never share answers.

---

## Why a judge, not similarity

<p align="center">
  <img src="docs/propose-admit.png" alt="Propose then admit: a shortlist proposes candidates, a judge admits only the same intent, or it misses" width="100%" />
</p>

Most semantic caches serve a stored answer when two prompts look similar enough. But "enable X" and "disable X" look almost identical. MorrowCache uses similarity only to pick a few candidates. A judge model then has to say the stored answer fully answers the new question.

| Approach | Rephrased question | "Explain mutexes" vs "Explain semaphores" | False-hit rate |
| :--- | :--- | :--- | :--- |
| Exact cache only | misses | misses (correct) | 0.00, but no paraphrase hits |
| Word overlap at 0.35 | often hits | can serve the wrong answer | 0.48 (live run, n=100) |
| **MorrowCache** (shortlist + judge) | hits when the judge agrees | misses | **0.00** (same live run) |

---

## Agent Turn Cache (2.0)

<p align="center">
  <img src="docs/split-final-vs-tools.png" alt="Final assistant text can hit; tool calls are never stored" width="100%" />
</p>

Agents retry the same step often. MorrowCache 2.0 reuses the final answer when the earlier conversation is identical and the latest ask means the same thing. It never reuses a tool call.

| Situation | Result |
| --- | --- |
| Same earlier conversation + reworded last message | **HIT** (`turn_exact` or `turn_jev`) |
| Different tool history | No intent hit across different histories |
| `X-Jevcache-Job-Id` header | Labels a job. Doesn't match across histories unless `JOB_CROSS_PRIOR=on` |
| Streaming request for an answer already stored | **HIT**, sent as a stream. The first stream is still a MISS |
| Model replies with `tool_calls` | **MISS** (reason `tool_calls`). Returned, never stored |
| `TURN_CACHE=off` | 1.x behaviour: streams, tools and tool history bypass the cache |

---

## Judge backends

Use the cloud judge, or run one locally with no OpenRouter key.

| Judge | Set | OpenRouter key needed? | Notes |
| :--- | :--- | :---: | :--- |
| **Jev** (default) | leave `ADJUDICATOR` unset | yes, `OPENROUTER_API_KEY` | TypeSafe Jev via OpenRouter Decisions |
| **Kev** (local) | `ADJUDICATOR=kev` | no | Default `http://127.0.0.1:8008`, model `kev-latest` |
| **Laya** (local) | `ADJUDICATOR=laya` | no | Default `http://127.0.0.1:8000`, model `laya-latest` |
| **Laya MLX** | `ADJUDICATOR=laya-mlx` | no | Local, Apple Silicon |
| **Any System One server** | `ADJUDICATOR=systemone` | no | Also set `ADJUDICATOR_URL` and `ADJUDICATOR_MODEL` |
| **None** (exact only) | `ADJUDICATOR=none` | no | Exact matches only; reworded questions miss |

```bash
# Local Kev: paraphrase hits without a cloud key
ADJUDICATOR=kev npx @kushalicious/jevcache@latest start
```

Local judges are tuned by whoever runs them, so their accuracy can differ from Jev's.

---

## 30-second quickstart

```bash
npx @kushalicious/jevcache@latest start --demo
```

<p align="center">
  <img src="docs/terminal-demo.png" alt="start --demo output: MISS in 3244 ms, then HIT (jev) in 394 ms" width="100%" />
</p>

This starts the proxy and makes two calls: a MISS, then a reworded HIT. It needs Node 22.5+ and an upstream key; it asks for anything missing.

| What | Where |
| --- | --- |
| Proxy | `http://127.0.0.1:8080/v1` |
| Stats dashboard | [http://127.0.0.1:8080/stats](http://127.0.0.1:8080/stats) (`jevcache open`) |
| npm | [`@kushalicious/jevcache`](https://www.npmjs.com/package/@kushalicious/jevcache) |
| Docker | `ghcr.io/kushals256/jevcache:latest` |

---

## Wire Your Application (1-Line Change)

Automate `.env` configuration:
```bash
npx @kushalicious/jevcache init
```

Or configure your client directly:

### OpenAI Node / TypeScript SDK
```typescript
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "http://127.0.0.1:8080/v1", // ← point to MorrowCache
});
```

### Python / Environment Variables
```bash
export OPENAI_BASE_URL="http://127.0.0.1:8080/v1"
export OPENAI_API_KEY="$OPENROUTER_API_KEY"
```

---

## Claude Code Plugin

Install the official MorrowCache plugin for [Claude Code](https://github.com/anthropics/claude-code):

```bash
/plugin marketplace add kushals256/jevcache
/plugin install morrowcache@morrowcache
```

* Run `/morrowcache:setup` in your project: Claude inspects your code, configures the base URL, and runs `jevcache verify`.
* Run `/morrowcache:stats` to view live hit rates and token savings.

---

## Cursor / Coding Agent Setup

Copy and paste the prompt below into a new Cursor or Windsurf chat. The agent will configure everything end-to-end:

<details>
<summary><strong>Click to expand Agent Setup Prompt</strong></summary>

```text
You are setting up MorrowCache (npm: @kushalicious/jevcache) for me in this project.

Goal: run MorrowCache, a local OpenAI-compatible proxy. It skips the model when a same-intent adjudicator admits a paraphrase (not cosine), and when an agent retries the same job (same prior + same-intent latest ask). It stores final text only, including a later stream of that answer. It never stores tool_calls. Default judge = cloud TypeSafe Jev; local Kev / Laya / Laya MLX / any System One also supported. Set TURN_CACHE=off to restore 1.x stream/tools bypass.

Repo: https://github.com/kushals256/jevcache
npm: npx @kushalicious/jevcache@latest
Site: https://morrowcache.vercel.app/agent-setup

Do ALL of the following without asking me to run terminal commands myself (you run them):

1. Check Node.js >= 22.5. If missing, tell me how to install it in one step for my OS.
2. Prefer the easiest install that works:
   a) Try: npx --yes @kushalicious/jevcache@latest doctor
      (fallback: npx --yes github:kushals256/jevcache doctor)
   b) If that fails, use Docker with ghcr.io/kushals256/jevcache:latest on port 8080
   c) Or clone into ../jevcache, npm install, npm run build.
3. Ask me ONCE which adjudicator path I want:
   A) Cloud Jev (default) — need OPENROUTER_API_KEY for same-intent admits
   B) Local Kev / Laya / Laya MLX / System One — set ADJUDICATOR=kev|laya|laya-mlx|systemone;
      no OpenRouter key required for admits. For systemone also set ADJUDICATOR_URL + ADJUDICATOR_MODEL.
   If neither path is ready, warn that the proxy will run EXACT-ONLY (paraphrases will MISS).
4. Ask for an upstream chat API key if needed for real completions, or use MOCK_UPSTREAM=1 for a synthetic demo.
   Save secrets to .env (never commit; ensure .gitignore has .env).
5. Run: npx @kushalicious/jevcache init  (writes OPENAI_BASE_URL into .env)
6. Start MorrowCache in the background on http://127.0.0.1:8080 (or PORT if set). Verify GET /healthz.
   Prefer: npx @kushalicious/jevcache doctor --live
7. Wire THIS app so OpenAI-compatible clients use baseURL "http://127.0.0.1:8080/v1".
8. Add SETUP_JEVCACHE.md with start command, ADJUDICATOR kind, baseURL, and /stats link.
9. Optionally add .cursor/rules/jevcache.mdc so future agents keep that baseURL.
10. Prove it: while the proxy runs, run npx @kushalicious/jevcache@latest verify and show me the output.
    It asks a question (expect MISS), rewords it (HIT if the judge is confident), then repeats it exactly (expect HIT).
    Final text may HIT, including a later stream of the same answer. tool_calls are never stored. Optional header X-Jevcache-Job-Id groups a job without crossing priors unless JOB_CROSS_PRIOR=on. Chat Completions only; /v1/responses is 501.

Do not commit secrets. If install fails, try the next method (npx → docker → clone).

When done, tell me: start command, ADJUDICATOR kind, baseURL, key locations (not values), whether verify passed, stats URL.
```
</details>

---

## CLI Reference

```bash
npx @kushalicious/jevcache init              # Write .env + OPENAI_BASE_URL
npx @kushalicious/jevcache doctor            # Check API keys and configuration
npx @kushalicious/jevcache doctor --live     # Check /healthz, Jev admit, & upstream
npx @kushalicious/jevcache start             # Start the local proxy
npx @kushalicious/jevcache start --demo      # Run live MISS → HIT demo
npx @kushalicious/jevcache status            # View running status, hit rate & savings
npx @kushalicious/jevcache verify --model=openai/gpt-4o-mini   # MISS → reworded → exact HIT
npx @kushalicious/jevcache open              # Open the /stats dashboard in your browser
```

### Response Headers

| Header | Meaning |
| :--- | :--- |
| `X-Jevcache` | `HIT`, `MISS`, or `BYPASS` |
| `X-Jevcache-Tier` | `exact`, `jev`, `turn_exact`, or `turn_jev` |
| `X-Jevcache-Reason` | Detail on why a request missed or bypassed (`tool_calls`, `freshness_stale`, `freshness_live`, etc.) |
| `X-Jevcache-Job-Id` | Optional job label to group turns |
| `X-Jevcache-Bypass: 1` | Pass in request to skip cache and force upstream execution |
| `X-Jevcache-Tenant` | Tenant isolation key |

---

## Docker

Run MorrowCache in Docker without modifying local Node dependencies:

```bash
docker run --rm -p 8080:8080 \
  -e OPENROUTER_API_KEY=$OPENROUTER_API_KEY \
  -e UPSTREAM_API_KEY=$OPENROUTER_API_KEY \
  ghcr.io/kushals256/jevcache:latest
```

*(Note: SQLite is single-process; run a single replica per database volume).*

---

## Verification & Honesty

- **Measured, not promised:** one live Jev run (n=100) had a 0.00 false-hit rate against 0.48 for word overlap at 0.35. It is one run, not a guarantee. `npm run eval` runs the offline suite; `LIVE=1 npm run eval` re-runs the judge.
- **Zero Native SQLite Compiles:** Powered by Node.js built-in `node:sqlite` (Node ≥ 22.5).
- **Fails open:** if the judge times out, errors or is misconfigured, the request goes to your provider as normal.

---

## Links & Community

* **Web:** [morrowcache.vercel.app](https://morrowcache.vercel.app)
* **npm:** [@kushalicious/jevcache](https://www.npmjs.com/package/@kushalicious/jevcache)
* **Agent Setup Guide:** [`AGENT_SETUP.md`](./AGENT_SETUP.md)
* **Security & Privacy:** [`SECURITY.md`](./SECURITY.md)
* **Contributing:** [`CONTRIBUTING.md`](./CONTRIBUTING.md)
* **Changelog:** [`CHANGELOG.md`](./CHANGELOG.md)

---

## License

[MIT](./LICENSE)
