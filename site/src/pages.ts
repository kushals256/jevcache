import type { ComponentType } from "react"

/** Address -> file in ./pages. The build prerenders each one and preloads its script. */
export const PAGE_FILES: Record<string, string> = {
  "/": "Home",
  "/agent-setup": "AgentSetup",
  "/integrations": "Integrations",
  "/benchmark": "Benchmark",
  "/compare": "Compare",
  "/compare/always-call": "compare/AlwaysCall",
  "/compare/exact-cache": "compare/ExactCache",
  "/compare/word-overlap": "compare/WordOverlap",
  "/compare/gptcache": "compare/GPTCache",
  "/compare/litellm-cache": "compare/LiteLLMCache",
  "/compare/redis-semantic-cache": "compare/RedisSemanticCache",
  "/compare/gateway-caches": "compare/GatewayCaches",
  "/guides/semantic-caching": "guides/SemanticCaching",
  "/guides/prompt-caching-vs-response-caching": "guides/PromptVsResponse",
}

const files = import.meta.glob<{ default: ComponentType }>("./pages/**/*.tsx")

export const loadPage = async (path: string) => (await files[`./pages/${PAGE_FILES[path] ?? "NotFound"}.tsx`]()).default

/** "/compare/" and "/compare/index.html" are the same page as "/compare". */
export const cleanPath = (pathname: string) => pathname.replace(/\/index\.html$/, "/").replace(/(.)\/+$/, "$1")
