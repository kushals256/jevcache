import { Article, H2, Table } from "@/components/Article"

export default function GatewayCaches() {
  return (
    <Article
      title="MorrowCache vs the cache in your gateway"
      updated="2026-12-23"
      up
      lede="Most AI gateways can cache responses. Helicone and Cloudflare reuse only identical requests. Portkey, Bifrost and Kong can also match by similarity, some of them on enterprise plans. This is what their documentation says."
      sources={[
        { label: "Helicone docs: caching", href: "https://docs.helicone.ai/features/advanced-usage/caching" },
        { label: "Cloudflare AI Gateway docs: caching", href: "https://developers.cloudflare.com/ai-gateway/features/caching/" },
        { label: "Portkey docs: simple and semantic cache", href: "https://portkey.ai/docs/product/ai-gateway/cache-simple-and-semantic" },
        { label: "Bifrost docs: semantic caching", href: "https://docs.getbifrost.ai/features/semantic-caching" },
        { label: "Kong docs: AI Semantic Cache plugin", href: "https://developer.konghq.com/plugins/ai-semantic-cache/" },
      ]}
    >
      <H2 id="table">What each one can match</H2>
      <Table
        label="Caching in five gateways and MorrowCache"
        head={["Gateway", "Matches", "Worth knowing"]}
        rows={[
          ["Helicone", "Identical requests", "Turned on with a header. Keeps answers for 7 days by default. Can save up to 20 answers per question and return one at random"],
          ["Cloudflare AI Gateway", "Identical requests", "Off by default. Semantic matching is planned"],
          ["Portkey", "Identical requests. Similar ones on select Enterprise plans", "Cut-off of 0.95 by default. The semantic cache ignores the system prompt and handles up to 4 messages"],
          ["Bifrost", "Identical requests, then similar ones", "Cut-off of 0.8 and a life of 5 minutes by default. Needs a vector store and a cache key. Skips long conversations and tool calls"],
          ["Kong AI Gateway", "Similar requests, on the Enterprise plan", "Needs Redis, Valkey or Postgres with pgvector"],
          ["MorrowCache", "Identical requests, then ones a judge model agrees mean the same", "Free, on your machine. Never replays tool calls"],
        ]}
      />

      <H2 id="enough">When your gateway’s cache is enough</H2>
      <p>
        A cache that matches only identical requests can’t answer the wrong question. If templates or scripts write your
        prompts, they repeat exactly, and the cache you already have will catch them. Matching by meaning pays off when
        people type, or when an agent words the same request differently each time.
      </p>

      <H2 id="fit">Where MorrowCache fits</H2>
      <ul>
        <li>
          In front of your gateway. Set <code>UPSTREAM_BASE_URL</code> to the gateway’s OpenAI-compatible address, and
          only the questions MorrowCache can’t answer reach it.
        </li>
        <li>On its own, if you don’t need a gateway. It can call OpenRouter, OpenAI or a model on your machine directly.</li>
      </ul>
      <p>
        MorrowCache isn’t a gateway. It has no provider routing, budgets or team dashboards, and it handles Chat
        Completions only. If you want those as well, see <a href="/compare/litellm-cache">how it works with LiteLLM</a>.
      </p>
    </Article>
  )
}
