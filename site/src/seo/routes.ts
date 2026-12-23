/**
 * One list drives prerendering, <head> tags, structured data and the sitemap.
 * Change SITE_URL here when the site moves to its own domain.
 */
import type { QA } from "@/content/pageFaq"
import { GPTCACHE_FAQ, INTEGRATIONS_FAQ, LITELLM_FAQ, PROMPT_VS_RESPONSE_FAQ, SEMANTIC_CACHE_FAQ } from "@/content/pageFaq"

export const SITE_URL = "https://morrowcache.vercel.app"
export const SITE_NAME = "MorrowCache"
export const NPM_PACKAGE = "@kushalicious/jevcache"
export const NPM_URL = "https://www.npmjs.com/package/@kushalicious/jevcache"
export const GITHUB_URL = "https://github.com/kushals256/jevcache"
export const VERSION = "2.1.0"

export type RouteMeta = {
  path: string
  /** <title>, also og:title. Lead with the words people search for. */
  title: string
  /** meta description, also og:description. ~150 characters. */
  description: string
  /** Visible <h1>; the build fails if the prerendered page lacks it. */
  heading: string
  /** Breadcrumb label. Omitted for the home page. */
  crumb?: string
  /** Parent path for breadcrumbs, when not the home page. */
  parent?: string
  /** ISO date of the last meaningful content change, for sitemap lastmod. */
  updated: string
  /** The questions shown on the page, published as FAQPage data. */
  faq?: QA[]
  /** Publish TechArticle data (guides and explainers). */
  article?: boolean
}

const CHECKED = "2026-12-23"

export const ROUTES: RouteMeta[] = [
  {
    path: "/",
    title: "MorrowCache: open-source semantic cache for OpenAI-compatible LLM apps",
    description:
      "MorrowCache sits between your app and its AI model. When a question comes back, even reworded, it returns the saved answer instead of calling the model again.",
    heading: "Skip the model when the question is rephrased",
    updated: CHECKED,
  },
  {
    path: "/agent-setup",
    title: "Add an LLM response cache with one prompt in Claude Code, Codex or Cursor · MorrowCache",
    description:
      "Paste one prompt and your coding agent installs MorrowCache, points your app at it and shows a saved answer coming back. What it does, and how to undo it.",
    heading: "Let your coding agent set it up",
    crumb: "Agent setup",
    updated: CHECKED,
  },
  {
    path: "/integrations",
    title: "Cache OpenAI SDK, Vercel AI SDK and LangChain calls with one base URL · MorrowCache",
    description:
      "Copy-paste examples for the OpenAI Node and Python SDKs, Vercel AI SDK, LangChain, curl, Ollama and vLLM. Change one line and repeated questions stop costing you.",
    heading: "Point your SDK at MorrowCache",
    crumb: "Integrations",
    updated: CHECKED,
    faq: INTEGRATIONS_FAQ,
    article: true,
  },
  {
    path: "/benchmark",
    title: "Semantic cache benchmark: wrong matches, speed and cost · MorrowCache",
    description:
      "An LLM judge against embedding similarity on 680 pairs of support questions: 2 wrong matches against 26. Response times, judge cost, and what we haven’t measured.",
    heading: "Every number, and where it came from",
    crumb: "Benchmark",
    updated: CHECKED,
    article: true,
  },
  {
    path: "/compare",
    title: "Semantic cache comparisons: GPTCache, LiteLLM, Redis, exact caches · MorrowCache",
    description:
      "Call the model again, keep exact copies, match by similarity or ask a judge. What each one does when a question comes back, and which one suits you.",
    heading: "Four ways to handle a repeated question",
    crumb: "Compare",
    updated: CHECKED,
  },
  {
    path: "/compare/always-call",
    title: "Should you cache LLM responses or always call the model? · MorrowCache",
    description:
      "Calling the model every time is simple and always fresh. A response cache skips repeated questions, reworded ones included. When each one makes sense.",
    heading: "MorrowCache or calling the model every time",
    crumb: "Calling the model every time",
    parent: "/compare",
    updated: CHECKED,
  },
  {
    path: "/compare/exact-cache",
    title: "Semantic cache vs exact-match LLM cache · MorrowCache",
    description:
      "An exact cache never confuses two questions, and pays again for every rewording. MorrowCache checks for exact repeats first, then asks a judge about the rest.",
    heading: "MorrowCache or an exact cache",
    crumb: "Exact cache",
    parent: "/compare",
    updated: CHECKED,
  },
  {
    path: "/compare/word-overlap",
    title: "Word overlap (Jaccard) for LLM caching, tested · MorrowCache",
    description:
      "Matching questions by shared words is quick and free. In our test it wrongly matched 26 of 53 look-alikes and found only 12 of 50 real rewordings.",
    heading: "MorrowCache or matching by shared words",
    crumb: "Shared words",
    parent: "/compare",
    updated: CHECKED,
  },
  {
    path: "/compare/gptcache",
    title: "MorrowCache vs GPTCache: a GPTCache alternative for any language",
    description:
      "GPTCache is a Python library that matches questions by similarity. MorrowCache works from any language and has a judge model read both questions first.",
    heading: "MorrowCache vs GPTCache",
    crumb: "GPTCache",
    parent: "/compare",
    updated: CHECKED,
    faq: GPTCACHE_FAQ,
  },
  {
    path: "/compare/litellm-cache",
    title: "MorrowCache vs LiteLLM caching, and how to use both",
    description:
      "LiteLLM’s docs advise against semantic caching for agents. How MorrowCache handles agent steps and tool calls, and how to run it in front of a LiteLLM proxy.",
    heading: "MorrowCache vs LiteLLM caching",
    crumb: "LiteLLM",
    parent: "/compare",
    updated: CHECKED,
    faq: LITELLM_FAQ,
  },
  {
    path: "/compare/redis-semantic-cache",
    title: "MorrowCache vs Redis LangCache and RedisVL SemanticCache",
    description:
      "LangCache and RedisVL share one semantic cache between many servers, and your code calls them. MorrowCache needs one changed address and runs as one process.",
    heading: "MorrowCache vs Redis LangCache and RedisVL",
    crumb: "Redis LangCache and RedisVL",
    parent: "/compare",
    updated: CHECKED,
  },
  {
    path: "/compare/gateway-caches",
    title: "LLM gateway caching compared: Helicone, Cloudflare, Portkey, Bifrost, Kong · MorrowCache",
    description:
      "Which AI gateways reuse only identical requests, which match by similarity, their default cut-offs and which plan you need, taken from their documentation.",
    heading: "MorrowCache vs the cache in your gateway",
    crumb: "Gateway caches",
    parent: "/compare",
    updated: CHECKED,
  },
  {
    path: "/guides/semantic-caching",
    title: "Semantic caching for LLMs: how it works and where it goes wrong · MorrowCache",
    description:
      "How a semantic cache decides that two questions match, four ways it returns the wrong answer, and how to test one on your own questions before you trust it.",
    heading: "Semantic caching for LLMs, and where it goes wrong",
    crumb: "Semantic caching",
    updated: CHECKED,
    faq: SEMANTIC_CACHE_FAQ,
    article: true,
  },
  {
    path: "/guides/prompt-caching-vs-response-caching",
    title: "Prompt caching vs response caching for OpenAI and Anthropic · MorrowCache",
    description:
      "Prompt caching makes the start of your prompt cheaper to read again, and the model still runs. Response caching skips the call. How they differ and how to use both.",
    heading: "Prompt caching vs response caching",
    crumb: "Prompt caching vs response caching",
    updated: CHECKED,
    faq: PROMPT_VS_RESPONSE_FAQ,
    article: true,
  },
]

/** What an unknown address gets. Search engines are told not to list it. */
export const MISSING = {
  title: "Page not found · MorrowCache",
  description: "There is no page at this address.",
}
