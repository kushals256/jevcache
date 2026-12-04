/** SPDX-License-Identifier: MIT */
/**
 * Regression tests that run the proxy against a real local HTTP upstream (not MOCK_UPSTREAM):
 * failure envelopes, answer-contract isolation, truncation, true stream passthrough, and
 * request coalescing.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { isPlaceholderSecret, loadConfig, type Config } from "../src/config.js";
import { createApp } from "../src/server.js";
import { RateLimiter } from "../src/rate_limit.js";

beforeAll(() => {
  delete process.env.MOCK_UPSTREAM;
  delete process.env.MOCK_JEV;
});

type Upstream = { url: string; calls: () => number; bodies: Record<string, unknown>[]; close: () => Promise<void> };
type Handler = (body: Record<string, unknown>, res: http.ServerResponse) => void;

const servers: Upstream[] = [];
const apps: ReturnType<typeof createApp>[] = [];
afterEach(async () => {
  while (apps.length) apps.pop()!.close();
  while (servers.length) await servers.pop()!.close();
});

async function upstream(handler: Handler): Promise<Upstream> {
  let calls = 0;
  const bodies: Record<string, unknown>[] = [];
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      calls += 1;
      const body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      bodies.push(body);
      handler(body, res);
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  const u: Upstream = {
    url: `http://127.0.0.1:${port}/v1`,
    calls: () => calls,
    bodies,
    close: () =>
      new Promise((r) => {
        server.closeAllConnections();
        server.close(() => r());
      }),
  };
  servers.push(u);
  return u;
}

function lastUser(body: Record<string, unknown>): string {
  const msgs = (body.messages ?? []) as { role: string; content?: unknown }[];
  return String([...msgs].reverse().find((m) => m.role === "user")?.content ?? "");
}

function completion(content: string | null, finish = "stop", extra: Record<string, unknown> = {}) {
  return {
    id: "chatcmpl-up",
    object: "chat.completion",
    created: 1,
    model: "m",
    choices: [{ index: 0, message: { role: "assistant", content, ...extra }, finish_reason: finish }],
    usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
  };
}

/** Answers with the user text echoed back, like a deterministic model. */
const echo: Handler = (body, res) => {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(completion(`ANSWER:${lastUser(body)}`)));
};

function sse(content: string): string[] {
  const base = { id: "chatcmpl-up", object: "chat.completion.chunk", created: 1, model: "m" };
  return [
    `data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: { role: "assistant", content }, finish_reason: null }] })}\n\n`,
    `data: ${JSON.stringify({ ...base, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] })}\n\n`,
    "data: [DONE]\n\n",
  ];
}

function cfgFor(up: string, over: Partial<Config> = {}): Config {
  return {
    ...loadConfig(),
    dataDir: fs.mkdtempSync(path.join(os.tmpdir(), "jev-robust-")),
    upstreamBaseUrl: up,
    upstreamApiKey: "test",
    mockUpstream: false,
    mockJev: true,
    adjudicator: "mock",
    openrouterApiKey: "",
    intentThreshold: 0.5,
    freshnessMode: "on",
    upstreamTimeoutMs: 5_000,
    shadow: false,
    ...over,
  };
}

function boot(cfg: Config) {
  const a = createApp(cfg);
  apps.push(a);
  return a;
}

function post(app: ReturnType<typeof createApp>["app"], body: Record<string, unknown>, headers: Record<string, string> = {}) {
  return app.request("http://test/v1/chat/completions", {
    method: "POST",
    headers: { "content-type": "application/json", Authorization: "Bearer t", ...headers },
    body: JSON.stringify({ model: "m", ...body }),
  });
}

const ask = (content: string, extra: Record<string, unknown> = {}) => ({
  messages: [{ role: "user", content }],
  ...extra,
});

async function waitFor(cond: () => boolean, ms = 2000) {
  const end = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > end) throw new Error("timed out waiting");
    await new Promise((r) => setTimeout(r, 10));
  }
}

describe("upstream failures return OpenAI-shaped errors, never a bare 500", () => {
  const dead = "http://127.0.0.1:1/v1";

  it("unreachable upstream → 502 JSON on the cached path", async () => {
    const { app, stats } = boot(cfgFor(dead));
    const r = await post(app, ask("hello there"));
    expect(r.status).toBe(502);
    const j = (await r.json()) as { error: { code: string; message: string } };
    expect(j.error.code).toBe("upstream_unreachable");
    expect(stats.upstream_errors).toBe(1);
  });

  it("unreachable upstream → 502 JSON on stream, bypass and /v1/models", async () => {
    const { app } = boot(cfgFor(dead));
    const stream = await post(app, ask("hi", { stream: true }));
    const bypass = await post(app, ask("hi"), { "X-Jevcache-Bypass": "1" });
    const bypassStream = await post(app, ask("hi", { stream: true }), { "X-Jevcache-Bypass": "1" });
    const models = await app.request("http://test/v1/models", { headers: { Authorization: "Bearer t" } });
    for (const r of [stream, bypass, bypassStream, models]) {
      expect(r.status).toBe(502);
      expect(((await r.json()) as { error: { code: string } }).error.code).toBe("upstream_unreachable");
    }
  });

  it("slow upstream → 504 upstream_timeout", async () => {
    const up = await upstream(() => {
      /* never answers */
    });
    const { app } = boot(cfgFor(up.url, { upstreamTimeoutMs: 150 }));
    const r = await post(app, ask("slow one"));
    expect(r.status).toBe(504);
    expect(((await r.json()) as { error: { code: string } }).error.code).toBe("upstream_timeout");
  });

  it("upstream HTTP errors pass through with their status and body", async () => {
    const up = await upstream((_b, res) => {
      res.writeHead(429, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: "slow down" } }));
    });
    const { app } = boot(cfgFor(up.url));
    const r = await post(app, ask("x"));
    expect(r.status).toBe(429);
    expect(((await r.json()) as { error: { message: string } }).error.message).toBe("slow down");
  });
});

describe("answer contract", () => {
  it("a paraphrase never reuses an answer made under a different response_format or max_tokens", async () => {
    const up = await upstream(echo);
    const { app } = boot(cfgFor(up.url));
    await post(app, ask("Explain mutexes simply please"));
    const json = await post(app, ask("Please explain mutexes simply", { response_format: { type: "json_object" } }));
    const short = await post(app, ask("Please explain mutexes simply", { max_tokens: 5 }));
    expect(json.headers.get("x-jevcache")).toBe("MISS");
    expect(short.headers.get("x-jevcache")).toBe("MISS");
    // Same contract still hits.
    const same = await post(app, ask("Please explain mutexes simply"));
    expect(same.headers.get("x-jevcache")).toBe("HIT");
    expect(same.headers.get("x-jevcache-tier")).toBe("jev");
  });

  it("a truncated reply (finish_reason length) is returned but not stored", async () => {
    const up = await upstream((_b, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(completion("cut off mid-", "length")));
    });
    const { app } = boot(cfgFor(up.url));
    const first = await post(app, ask("write a long essay"));
    expect(first.headers.get("x-jevcache-reason")).toBe("truncated");
    const retry = await post(app, ask("write a long essay"));
    expect(retry.headers.get("x-jevcache")).toBe("MISS");
    expect(up.calls()).toBe(2);
  });
});

describe("streaming misses pass through as they arrive", () => {
  it("client gets the first chunk before the upstream finishes; the answer is stored after", async () => {
    let finish!: () => void;
    const up = await upstream((body, res) => {
      const [first, ...rest] = sse(`ANSWER:${lastUser(body)}`);
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write(first);
      finish = () => {
        for (const part of rest) res.write(part);
        res.end();
      };
    });
    const { app, stats } = boot(cfgFor(up.url));
    const r = await post(app, ask("stream this", { stream: true }));
    expect(r.headers.get("x-jevcache")).toBe("MISS");
    const reader = r.body!.getReader();
    const firstRead = await reader.read();
    // The upstream has not finished yet, and the client already has content.
    expect(new TextDecoder().decode(firstRead.value)).toContain("ANSWER:stream this");
    expect(stats.misses).toBe(0);
    finish();
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      text += new TextDecoder().decode(value);
    }
    expect(text).toContain("[DONE]");
    await waitFor(() => stats.misses === 1);
    const hit = await post(app, ask("stream this", { stream: true }));
    expect(hit.headers.get("x-jevcache")).toBe("HIT");
    expect(await hit.text()).toContain("ANSWER:stream this");
    expect(up.calls()).toBe(1);
  });

  it("a stream that ends without [DONE] is not stored", async () => {
    const up = await upstream((_b, res) => {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.end(sse("partial")[0]);
    });
    const { app, stats } = boot(cfgFor(up.url));
    await (await post(app, ask("q", { stream: true }))).text();
    await waitFor(() => stats.stream_incomplete === 1);
    const again = await post(app, ask("q", { stream: true }));
    expect(again.headers.get("x-jevcache")).toBe("MISS");
  });
});

describe("coalescing shares stored answers only", () => {
  it("concurrent identical requests make one upstream call; the follower is an exact HIT", async () => {
    const up = await upstream((body, res) => setTimeout(() => echo(body, res), 100));
    const { app, stats } = boot(cfgFor(up.url));
    const [a, b] = await Promise.all([post(app, ask("same q")), post(app, ask("same q"))]);
    const marks = [a.headers.get("x-jevcache"), b.headers.get("x-jevcache")].sort();
    expect(marks).toEqual(["HIT", "MISS"]);
    expect(up.calls()).toBe(1);
    expect(stats.coalesced).toBe(1);
    expect(stats.misses).toBe(1);
    expect(stats.hits_exact).toBe(1);
  });

  it("a concurrent stream follower joins the leader's stream and gets a HIT", async () => {
    const up = await upstream((body, res) => {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      const parts = sse(`ANSWER:${lastUser(body)}`);
      setTimeout(() => {
        for (const p of parts) res.write(p);
        res.end();
      }, 100);
    });
    const { app } = boot(cfgFor(up.url));
    const [a, b] = await Promise.all([post(app, ask("s", { stream: true })), post(app, ask("s", { stream: true }))]);
    const [ta, tb] = await Promise.all([a.text(), b.text()]);
    expect([a.headers.get("x-jevcache"), b.headers.get("x-jevcache")].sort()).toEqual(["HIT", "MISS"]);
    expect(ta).toContain("ANSWER:s");
    expect(tb).toContain("ANSWER:s");
    expect(up.calls()).toBe(1);
  });

  it("a tool_calls response is never handed to a concurrent caller; each makes its own call", async () => {
    const up = await upstream((_b, res) => {
      setTimeout(() => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify(
            completion(null, "tool_calls", {
              tool_calls: [{ id: "call_1", type: "function", function: { name: "f", arguments: "{}" } }],
            }),
          ),
        );
      }, 100);
    });
    const { app } = boot(cfgFor(up.url));
    const tools = [{ type: "function", function: { name: "f", parameters: {} } }];
    const [a, b] = await Promise.all([post(app, ask("run f", { tools })), post(app, ask("run f", { tools }))]);
    expect(a.headers.get("x-jevcache")).toBe("MISS");
    expect(b.headers.get("x-jevcache")).toBe("MISS");
    expect(up.calls()).toBe(2);
  });
});

describe("accounting and limits", () => {
  it("invalid requests do not count toward the hit rate", async () => {
    const up = await upstream(echo);
    const { app, stats } = boot(cfgFor(up.url));
    await app.request("http://test/v1/chat/completions", { method: "POST", body: "{not json" });
    await post(app, { messages: [] });
    expect(stats.requests).toBe(0);
  });

  it("rate limiter forgets idle clients", () => {
    const rl = new RateLimiter(60, 1_000_000);
    const t = 1_000_000;
    for (let i = 0; i < 500; i++) rl.allow(`ip-${i}`, t);
    expect(rl.size()).toBe(500);
    rl.sweep(t + 60_000);
    expect(rl.size()).toBe(0);
  });

  it("rate limiter ignores X-Forwarded-For unless TRUST_PROXY is on", async () => {
    const up = await upstream(echo);
    const { app } = boot(cfgFor(up.url, { rateLimitRpm: 1, trustProxy: false }));
    const a = await post(app, ask("a"), { "x-forwarded-for": "1.1.1.1" });
    const b = await post(app, ask("b"), { "x-forwarded-for": "2.2.2.2" });
    expect(a.status).toBe(200);
    expect(b.status).toBe(429); // same socket, spoofed header does not buy a new bucket

    const trusted = boot(cfgFor(up.url, { rateLimitRpm: 1, trustProxy: true }));
    const c = await post(trusted.app, ask("a"), { "x-forwarded-for": "1.1.1.1" });
    const d = await post(trusted.app, ask("b"), { "x-forwarded-for": "2.2.2.2" });
    expect([c.status, d.status]).toEqual([200, 200]);
  });
});

describe("placeholder secrets", () => {
  it("template values count as unset everywhere", () => {
    for (const v of ["sk-or-v1-...", "sk-…", "<your-key>", " sk-or-v1-... "]) expect(isPlaceholderSecret(v)).toBe(true);
    for (const v of ["", "sk-or-v1-abc123", "dev-admin"]) expect(isPlaceholderSecret(v)).toBe(false);

    const saved = { ...process.env };
    try {
      process.env.OPENROUTER_API_KEY = "sk-or-v1-...";
      process.env.UPSTREAM_API_KEY = "sk-or-v1-...";
      process.env.JEVCACHE_ADMIN_TOKEN = "<token>";
      const cfg = loadConfig();
      expect(cfg.openrouterApiKey).toBe("");
      expect(cfg.upstreamApiKey).toBe("");
      expect(cfg.adminToken).toBe("");
    } finally {
      process.env = saved;
    }
  });
});
