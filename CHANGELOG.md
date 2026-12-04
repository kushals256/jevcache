# Changelog

## 2.1.0 — 2026-12-04
- **Fix: judged hits respect the answer contract.** A reworded request could be served an answer produced under a different `response_format`, `max_tokens`, `stop`, `top_p` or other answer-shaping field (for example cached prose for a JSON-mode request). The namespace now includes a contract hash. It is deny-by-default: only the conversation, model, `temperature` (bucketed separately), `seed`, `user`, tool fields (hashed separately) and transport fields are neutral; any other field, including ones the proxy does not know, splits the namespace.
- **Cold cache:** namespaces and exact keys change with this release, so existing entries stop matching. Pin the previous version to keep them.
- **Fix: upstream failures return OpenAI-shaped JSON.** A network error or timeout produced a plain-text `500 Internal Server Error`. The upstream layer no longer throws: unreachable → `502 upstream_unreachable`, timeout → `504 upstream_timeout`, on the cached, streaming, bypass and `/v1/models` paths. A last-resort error handler covers anything else.
- **Streaming misses stream.** A stream miss was buffered until the model finished, so the client saw nothing until the end. It is now passed through as it arrives while a copy is assembled and stored on completion. `X-Jevcache-Reason` on a stream miss is only set when known before the body (for example `freshness_stale`).
- **Coalescing shares stored answers only.** Concurrent identical requests still make one upstream call, including streams; the follower gets an exact `HIT`. A response that was not stored (tool calls, refusal, truncation, an unfinished stream) is never handed to a second caller: each makes its own call.
- **Truncated replies are not stored.** `finish_reason: "length"` is returned with `X-Jevcache-Reason: truncated` and never stored, so a retry after a cut-off answer reaches the model.
- **Fix: placeholder keys counted as configured.** `jevcache init` in a fresh project copied `sk-or-v1-...` from `.env.example`, and `doctor` reported every key as passing while every judge call failed. The template now has empty keys; values containing an ellipsis or wrapped in `<>` are treated as unset everywhere; `doctor` names any placeholder it finds.
- **Fix: saving the key at the `start` prompt overwrote `.env`.** It now merges, like `init`.
- **Rate limiting** keys on the socket address. `X-Forwarded-For` is used only with `TRUST_PROXY=on`, since a client can set it to anything. Idle buckets are swept.
- **Stats:** `requests` counts only well-formed chat requests; coalesced followers count as hits, not misses.

## 2.0.2 — 2026-11-04
- **Fix:** `jevcache init` no longer blanks keys already in `.env`. It now reads the existing file first, so `OPENAI_API_KEY`, `PORT`, `UPSTREAM_BASE_URL` and other values are kept.
- **New:** `jevcache verify` sends a question, a reworded version and an exact repeat through the running proxy and prints only the `X-Jevcache` headers. Reads the key from `.env` (`--key-env=VAR`) and never prints it. `--model=<id>` picks the model.
- **New:** `ADJUDICATOR=none` (or `off`) runs exact-only on purpose, even when `OPENROUTER_API_KEY` is set. No warning on start; `doctor` reports it as off by choice.

## 2.0.1 — 2026-11-04
- No runtime changes. npm description, keywords and README links updated for search; README links to the new integrations, benchmark and comparison pages on the site.

## 2.0.0 — 2026-10-03
- **Agent Turn Cache.** Same-job final text can HIT, including tool history and streaming finals. `tool_calls` responses are never stored or replayed (`X-Jevcache: MISS`, reason `tool_calls`).
- **Breaking:** with `TURN_CACHE=on` (default), non-empty `tools`, tool-role history, and `stream: true` are eligible. Set `TURN_CACHE=off` to restore 1.x bypasses. Existing SQLite namespaces do not match the new turn suffix (cold cache).
- **Namespace:** prior digest stays in the key. `X-Jevcache-Job-Id` labels a job without crossing priors unless `JOB_CROSS_PRIOR=on`.
- **Rollback:** `TURN_CACHE=off`, or pin `@kushalicious/jevcache@0.3.2` / the matching image tag. Do not rely only on `:latest`.

## 0.3.2 — 2026-10-01
- **Empty `tools: []` / `functions: []`:** no longer false-bypass; only non-empty tool defs or active `tool_choice` / `function_call` (not `"none"`) bypass. `toolsHash` treats empty arrays like omit.
- **Stats:** `hit_rate_eligible` (hits / hits+misses) and `bypass_share` alongside overall `hit_rate`. `/stats` and `jevcache status` show both.
- **Candidate propose:** `CANDIDATE_PROPOSE=hybrid` (default) — recency floor + Jaccard fill over `RECENT_N` before the adjudicator; `=recency` restores legacy newest-K. Similarity still never admits.

## 2.1.0 — 2026-12-04
- **Product name:** MorrowCache. npm package and CLI remain `@kushalicious/jevcache` / `jevcache`. Marketing site in `site/`.

## 0.3.1 — 2026-09-25
- Republish of **0.3.0** (System One backends). npm staged `0.3.0` without promoting to the public registry; `0.3.1` is the installable release.

## 0.3.0 — 2026-09-25
- **Local System One backends:** `ADJUDICATOR=kev|laya|laya-mlx|systemone|local` via `/v1/systemone`. Defaults: Kev `:8008`/`kev-latest`, Laya `:8000`/`laya-latest`. Optional `ADJUDICATOR_URL`, `ADJUDICATOR_MODEL`, `ADJUDICATOR_API_KEY`, `ADJUDICATOR_TIMEOUT_MS`.
- **Admit gate fix:** semantic path uses `adjudicatorReady` — local Kev/Laya work **without** `OPENROUTER_API_KEY`. Unknown kinds no longer silently fall back to Jev.
- **Doctor / healthz / banners** report adjudicator kind + ready; doctor probes via `createAdjudicator`. HTTP_PROXY tip for localhost.
- **Schema:** System One noul questions use `criteria: {true,false}`; choice labels use truncated candidate text; soft-cap 7 candidates.
- Default **Jev Decisions** path unchanged. Metric keys stay `hits_jev` (dashboard label: intent/adj).
- Includes 0.2.0 surface (factory, freshness reasons, server tests) if that tag was never published separately.

## 0.2.0 — 2026-09-23
- **Docs:** clearer product story (chat generation gate, fail-open, freshness). Same package name `@kushalicious/jevcache` (no rename).
- **Pivot-ready adjudicator:** `IntentAdjudicator` factory (`src/adjudicator/`). Default **Jev**; `mock` via `MOCK_JEV` / `ADJUDICATOR=mock`. `JEV_*` env unchanged; optional `ADJUDICATOR` / `ADJUDICATOR_URL`. Laya/Kev **not shipped** — don’t set them yet.
- **Freshness visibility:** MISS after stale refuse may set `X-Jevcache-Reason: freshness_stale` (or `freshness_reuse_refused`); `/stats` still tracks `freshness_rejects`.
- **Tests:** server integration (fail-open, shadow, tenant, stream/tools bypass, freshness refuse) + adjudicator factory.
- Docs: principles, when-not-to-use, claim discipline, single-replica SQLite, kill criteria.

## 0.1.6 — 2026-09-21
- **Temporal freshness (admit-v2):** precision-first classes (`live` / `short` / `stable` / `durable`), class TTLs + jitter, hard age filter on exact + Jev candidates, same-call `reuse_fresh` when candidate age ≥ `FRESHNESS_JEV_MIN_AGE_MS` (default 5m — demos stay HIT).
- Live requests bypass (wins over high-temperature `exact_only`). Rollback: `FRESHNESS_MODE=off` restores legacy volatile regex + single `TTL_SECONDS`.
- Store columns `freshness_class` / `as_of`; stats `freshness_rejects`; headers `X-Jevcache-Freshness`, optional `X-Jevcache-Max-Age-Seconds`.
- Fix: `X-Jevcache-Bypass` now uses the request `Authorization` key (not only `UPSTREAM_API_KEY`).
- Fix: stream bypass respects `MOCK_UPSTREAM` (no real network in mock/demo).

## 0.1.5 — 2026-09-19
- **No native SQLite compile** — `node:sqlite` (Node ≥ 22.5); `npx` bin enables `--experimental-sqlite`.
- `jevcache init` writes `OPENAI_BASE_URL` (and related) into the app `.env`.
- `jevcache status` — running? hit rate / est. $ saved.
- Clear **EXACT-ONLY vs Jev** banner when OpenRouter key is missing.
- README: verified real-app MISS→HIT numbers, demo SVG, OG image under `docs/`.
- Release workflow: npm publish with provenance + `id-token` (Trusted Publishing ready).
- Docker image on Node 22; drop g++/python build deps.

## 0.1.4 — 2026-09-19
- Session summary on Ctrl+C / SIGTERM: requests · hits · ~$ saved · stats URL.
- TTY colors: green HIT, dim MISS (`JEVCACHE_NO_COLOR=1` / `NO_COLOR` to disable).
- `jevcache doctor --live` probes `/healthz`, Jev Decisions, and upstream `/models`.
- `jevcache open` opens `/stats` in the default browser.
- README npm downloads badge.

## 0.1.3 — 2026-09-19
- Console HIT lines with estimated $ saved and running total (`JEVCACHE_QUIET=1` to hide).
- `jevcache init` / start banner print OpenAI SDK, LangChain, and `OPENAI_BASE_URL` wiring snippets.
- `jevcache start --demo` (or `JEVCACHE_DEMO=1`) runs a live MISS → HIT paraphrase demo after boot.
- Published to npm as `@kushalicious/jevcache` (`npx @kushalicious/jevcache@latest`). Unscoped `jevcache` was blocked (too similar to `decache`).
- CLI bin via `bin/jevcache.js` wrapper.

## 0.1.2 — 2026-09-19
- Fix Docker release: copy `tsconfig` + `src` before `npm install` so `prepare`/`tsc` succeeds.
- `prepare` skips build when sources are absent.

## 0.1.1 — 2026-09-19
- One-command CLI: `init` / `doctor` / interactive OpenRouter key, clearer DX.

## 0.1.0 — 2026-09-19
- Initial release: exact cache + Jev same-intent admit, OpenAI-compatible `/v1/chat/completions`, `/stats`, admin flush, Docker.
