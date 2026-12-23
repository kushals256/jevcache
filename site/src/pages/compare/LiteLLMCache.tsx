import { Article, Asked, H2, Sample, Table } from "@/components/Article"
import { GITHUB } from "@/content/links"
import { LITELLM_FAQ } from "@/content/pageFaq"

export default function LiteLLMCache() {
  return (
    <Article
      title="MorrowCache vs LiteLLM caching"
      updated="2026-12-23"
      up
      lede="LiteLLM is a gateway: one OpenAI-style API in front of many model providers, with routing, budgets and keys. Caching is one of its features. MorrowCache only decides whether a call is needed, and it can sit in front of LiteLLM."
      sources={[
        { label: "LiteLLM docs: caching", href: "https://docs.litellm.ai/docs/proxy/caching" },
        { label: "LiteLLM docs: semantic caching", href: "https://docs.litellm.ai/docs/proxy/caching_semantic" },
        { label: "MorrowCache README", href: `${GITHUB}#readme` },
      ]}
    >
      <H2 id="at-a-glance">Side by side</H2>
      <Table
        label="LiteLLM caching and MorrowCache side by side"
        head={["", "LiteLLM", "MorrowCache"]}
        rows={[
          ["What it is", "A gateway that includes caching", "A cache"],
          ["Where answers live", "Exact: memory, Redis, S3 or GCS. Semantic: Redis, Valkey or Qdrant", "One SQLite file"],
          ["When it reuses a reworded answer", "When similarity is above a cut-off. Its examples use 0.8", "When a judge model agrees that both questions mean the same"],
          ["For agents", "Its docs say to leave semantic caching off, or use an exact cache", "Matches only when the conversation so far is the same"],
          ["Tool calls", "Not part of what the semantic cache compares", "Never saved or replayed"],
          ["Separate caches per customer", "`semantic_cache_scope: end_user`", "The `X-Jevcache-Tenant` header"],
          ["APIs", "Chat Completions, Responses, Anthropic Messages and more", "Chat Completions"],
        ]}
      />

      <H2 id="agents">Why agents are hard</H2>
      <p>
        LiteLLM’s documentation is candid about this. It says semantic caching is designed for single questions, and that
        on agent traffic it will replay old responses. One step of a conversation looks about 99% similar to the next, so
        raising the cut-off doesn’t reliably help, and the tool calls in between aren’t compared at all.
      </p>
      <p>
        MorrowCache compares only the latest request, and only with saved ones whose earlier conversation is identical. A
        reply that contains a tool call is passed on and never saved, so a step that does something always does it.
      </p>

      <H2 id="litellm">Why use LiteLLM</H2>
      <ul>
        <li>It connects you to over 100 providers, with fallbacks, budgets, keys and spend tracking. MorrowCache does none of that.</li>
        <li>Its caches can live in Redis or Qdrant and serve many copies of the gateway. MorrowCache is one process.</li>
        <li>It supports the Responses API and Anthropic’s Messages API.</li>
        <li>A semantic match is a quick lookup, with no judge to wait for.</li>
      </ul>

      <H2 id="together">Use both</H2>
      <p>
        Your app talks to MorrowCache, and questions it can’t answer go on to LiteLLM, which picks the provider as usual.
      </p>
      <Sample label=".env for MorrowCache">{`UPSTREAM_BASE_URL=http://127.0.0.1:4000/v1   # your LiteLLM proxy
UPSTREAM_API_KEY=sk-your-litellm-key
OPENROUTER_API_KEY=sk-or-...                 # for the default judge`}</Sample>
      <aside>
        <p>
          Use the model names from your LiteLLM settings. Both speak Chat Completions, so this should work, but we
          haven’t published a test of the two together.
        </p>
      </aside>

      <H2 id="verdict">Which to pick</H2>
      <p>
        If you need a gateway, use LiteLLM, and keep its cache exact for agents as its docs advise. If you want reworded
        questions and repeated agent steps to reuse an answer, put MorrowCache in front of it. For other gateways, see{" "}
        <a href="/compare/gateway-caches">Helicone, Cloudflare, Portkey, Bifrost and Kong</a>.
      </p>

      <H2 id="faq">Questions</H2>
      <Asked items={LITELLM_FAQ} />
    </Article>
  )
}
