/** SPDX-License-Identifier: MIT */

/**
 * Upstream transport. Every function here is total: network failures, timeouts and client
 * aborts come back as an `ok: false` result with an OpenAI-shaped error body and a gateway
 * status. Nothing in this module throws into the request path.
 */

export type UpstreamFailure = { ok: false; status: number; body: unknown; raw: string };

export type UpstreamResult =
  | { ok: true; status: number; body: Record<string, unknown>; raw: string }
  | UpstreamFailure;

export type UpstreamStream =
  | {
      ok: true;
      status: number;
      contentType: string;
      body: ReadableStream<Uint8Array>;
      /** Release the timeout and abort listener. Call once the body is fully consumed or dropped. */
      done: () => void;
    }
  | UpstreamFailure;

type RequestOpts = {
  url: string;
  apiKey: string;
  body?: unknown;
  timeoutMs: number;
  signal?: AbortSignal;
};

/** OpenAI-style error envelope so SDKs surface a readable message. */
export function upstreamError(status: number, code: string, message: string): UpstreamFailure {
  const body = { error: { message, type: "upstream_error", code } };
  return { ok: false, status, body, raw: JSON.stringify(body) };
}

type Opened =
  | { ok: true; res: Response; done: () => void; failure: (e: unknown) => UpstreamFailure }
  | UpstreamFailure;

/**
 * One place that owns the abort controller, the timeout and the client-abort link.
 * `failure` classifies an error thrown later while reading the body, using the same flags.
 */
async function open(opts: RequestOpts): Promise<Opened> {
  const controller = new AbortController();
  let timedOut = false;
  let clientGone = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs);
  const onAbort = () => {
    clientGone = true;
    controller.abort();
  };
  if (opts.signal?.aborted) onAbort();
  else opts.signal?.addEventListener("abort", onAbort, { once: true });
  const done = () => {
    clearTimeout(timer);
    opts.signal?.removeEventListener("abort", onAbort);
  };
  const failure = (e: unknown): UpstreamFailure => {
    if (timedOut) return upstreamError(504, "upstream_timeout", `upstream did not finish within ${opts.timeoutMs} ms`);
    if (clientGone) return upstreamError(499, "client_closed_request", "client closed the request");
    const detail = e instanceof Error ? (e.cause instanceof Error ? e.cause.message : e.message) : String(e);
    return upstreamError(502, "upstream_unreachable", `upstream request failed: ${detail}`);
  };
  try {
    const res = await fetch(opts.url, {
      method: opts.body === undefined ? "GET" : "POST",
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        ...(opts.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: controller.signal,
    });
    return { ok: true, res, done, failure };
  } catch (e) {
    done();
    return failure(e);
  }
}

function parseMaybeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/** Request with a JSON response body, read in full. */
async function requestJson(opts: RequestOpts): Promise<UpstreamResult> {
  const opened = await open(opts);
  if (!opened.ok) return opened;
  try {
    const raw = await opened.res.text();
    const parsed = parseMaybeJson(raw);
    if (!opened.res.ok) return { ok: false, status: opened.res.status, body: parsed, raw };
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return upstreamError(502, "upstream_bad_response", "upstream returned a non-JSON body");
    }
    return { ok: true, status: opened.res.status, body: parsed as Record<string, unknown>, raw };
  } catch (e) {
    return opened.failure(e);
  } finally {
    opened.done();
  }
}

function mockAnswer(body: unknown): { model: string; content: string } {
  const b = body as { model?: string; messages?: { role: string; content?: unknown }[] };
  const last = [...(b.messages ?? [])].reverse().find((m) => m.role === "user");
  return { model: String(b.model ?? "mock"), content: typeof last?.content === "string" ? last.content : "ok" };
}

function mockCompletion(body: unknown): Record<string, unknown> {
  const { model, content } = mockAnswer(body);
  const created = Math.floor(Date.now() / 1000);
  const usage = { prompt_tokens: 12, completion_tokens: 8, total_tokens: 20 };
  if (content.includes("FORCE_TOOL_CALLS")) {
    return {
      id: "chatcmpl-mock",
      object: "chat.completion",
      created,
      model,
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: null,
            tool_calls: [{ id: "call_mock", type: "function", function: { name: "demo", arguments: "{}" } }],
          },
          finish_reason: "tool_calls",
        },
      ],
      usage,
    };
  }
  return {
    id: "chatcmpl-mock",
    object: "chat.completion",
    created,
    model,
    choices: [{ index: 0, message: { role: "assistant", content: `MOCK_ANSWER:${content}` }, finish_reason: "stop" }],
    usage,
  };
}

function mockSse(body: unknown): string {
  const { model, content } = mockAnswer(body);
  const base = { id: "chatcmpl-mock", object: "chat.completion.chunk", created: Math.floor(Date.now() / 1000), model };
  const delta = content.includes("FORCE_TOOL_CALLS")
    ? { role: "assistant", tool_calls: [{ index: 0, id: "call_mock", type: "function", function: { name: "demo", arguments: "{}" } }] }
    : { role: "assistant", content: `MOCK_ANSWER:${content}` };
  const chunk = { ...base, choices: [{ index: 0, delta, finish_reason: null }] };
  const stop = {
    ...base,
    choices: [{ index: 0, delta: {}, finish_reason: content.includes("FORCE_TOOL_CALLS") ? "tool_calls" : "stop" }],
  };
  return `data: ${JSON.stringify(chunk)}\n\ndata: ${JSON.stringify(stop)}\n\ndata: [DONE]\n\n`;
}

function isMock(flag?: boolean): boolean {
  return !!flag || process.env.MOCK_UPSTREAM === "1";
}

export async function forwardChatCompletions(opts: {
  baseUrl: string;
  apiKey: string;
  body: unknown;
  timeoutMs: number;
  signal?: AbortSignal;
  mock?: boolean;
}): Promise<UpstreamResult> {
  if (isMock(opts.mock)) {
    const body = mockCompletion(opts.body);
    return { ok: true, status: 200, body, raw: JSON.stringify(body) };
  }
  return requestJson({ url: `${opts.baseUrl}/chat/completions`, ...opts });
}

/**
 * Open a streaming chat completion. On success the caller owns `body` and must call `done()`
 * when it has finished with it. A non-2xx upstream response is read in full and returned as a failure.
 */
export async function openChatStream(opts: {
  baseUrl: string;
  apiKey: string;
  body: unknown;
  timeoutMs: number;
  signal?: AbortSignal;
  mock?: boolean;
}): Promise<UpstreamStream> {
  if (isMock(opts.mock)) {
    const bytes = new TextEncoder().encode(mockSse(opts.body));
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      },
    });
    return { ok: true, status: 200, contentType: "text/event-stream", body, done: () => {} };
  }
  const opened = await open({ url: `${opts.baseUrl}/chat/completions`, ...opts });
  if (!opened.ok) return opened;
  const { res } = opened;
  if (!res.ok || !res.body) {
    try {
      const raw = await res.text();
      return { ok: false, status: res.ok ? 502 : res.status, body: parseMaybeJson(raw), raw };
    } catch (e) {
      return opened.failure(e);
    } finally {
      opened.done();
    }
  }
  return {
    ok: true,
    status: res.status,
    contentType: res.headers.get("Content-Type") ?? "text/event-stream",
    body: res.body,
    done: opened.done,
  };
}

/** Pass a stream through unchanged, calling `onEnd` exactly once when it finishes, errors or is cancelled. */
export function withCleanup(stream: ReadableStream<Uint8Array>, onEnd: () => void): ReadableStream<Uint8Array> {
  let ended = false;
  const end = () => {
    if (!ended) {
      ended = true;
      onEnd();
    }
  };
  const reader = stream.getReader();
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          end();
          controller.close();
          return;
        }
        controller.enqueue(value);
      } catch (e) {
        end();
        controller.error(e);
      }
    },
    cancel(reason) {
      end();
      return reader.cancel(reason);
    },
  });
}

export async function forwardModels(opts: {
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
}): Promise<UpstreamResult> {
  return requestJson({ url: `${opts.baseUrl}/models`, apiKey: opts.apiKey, timeoutMs: opts.timeoutMs });
}

export function usageFromBody(body: Record<string, unknown>): {
  prompt: number;
  completion: number;
} {
  const u = (body.usage ?? {}) as Record<string, unknown>;
  return {
    prompt: Number(u.prompt_tokens ?? u.input_tokens ?? 0),
    completion: Number(u.completion_tokens ?? u.output_tokens ?? 0),
  };
}
