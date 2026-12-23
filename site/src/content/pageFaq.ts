/**
 * Questions shown at the end of guides and comparisons. seo/routes.ts publishes the same lists
 * as FAQPage data, so what search engines read always matches the page. Plain text; backticks mark code.
 */
export type QA = { q: string; a: string }

export const SEMANTIC_CACHE_FAQ: QA[] = [
  {
    q: "What is a semantic cache?",
    a: "A cache that reuses a saved model answer when a new question means the same thing as an earlier one, even if the words differ. An exact cache only reuses an answer when the request is identical.",
  },
  {
    q: "Why do semantic caches give wrong answers?",
    a: "Most of them compare one similarity score with one cut-off. Two questions can share nearly every word and still differ in the detail that matters, such as “within” and “after”, or one order number and another. A cut-off low enough to catch real rewordings lets some of those through too.",
  },
  {
    q: "Is semantic caching safe for AI agents?",
    a: "Only with extra rules. Consecutive steps of an agent look almost identical to a similarity score, and replaying a saved tool call can run an action with the wrong details. Match only when the conversation so far is the same, never replay tool calls, and ask the model when unsure.",
  },
  {
    q: "How do I measure a semantic cache?",
    a: "Count wrong matches first, then hits. A cache with a high hit rate and a few percent wrong answers can cost you more in bad replies than it saves in tokens.",
  },
]

export const PROMPT_VS_RESPONSE_FAQ: QA[] = [
  {
    q: "Is OpenAI’s prompt caching the same as caching responses?",
    a: "No. Prompt caching reuses work on the start of your prompt, so those input tokens cost less. The model still writes a new answer and you pay for every output token. A response cache skips the model and returns an answer it already has.",
  },
  {
    q: "Can I use both?",
    a: "Yes. A response cache removes repeated calls. Prompt caching makes the calls that still go through cheaper when they start with the same long text.",
  },
  {
    q: "Which one saves more?",
    a: "It depends on your traffic. Prompt caching helps every call that starts with the same long text, such as a big system prompt. A response cache helps only when the same question or job comes back, but then it saves the whole call, including the wait.",
  },
]

export const GPTCACHE_FAQ: QA[] = [
  {
    q: "Is there a GPTCache alternative for Node.js, or for any language?",
    a: "MorrowCache runs as a separate program and speaks the OpenAI Chat Completions API, so any language or SDK that lets you set a base URL can use it. GPTCache is a Python library.",
  },
  {
    q: "Is GPTCache still maintained?",
    a: "Its last tagged release is 0.1.44, from August 2024, and its README says it no longer adds support for new APIs or models.",
  },
]

export const LITELLM_FAQ: QA[] = [
  {
    q: "Can I use MorrowCache with LiteLLM?",
    a: "Yes. LiteLLM’s proxy speaks the OpenAI API, so set MorrowCache’s `UPSTREAM_BASE_URL` to your LiteLLM proxy. LiteLLM keeps handling routing, budgets and keys for the questions that go through.",
  },
  {
    q: "Does LiteLLM’s semantic cache work for agents?",
    a: "Its own documentation says to keep it for single questions. For agent traffic it suggests leaving semantic caching off, or using an exact cache.",
  },
]

export const INTEGRATIONS_FAQ: QA[] = [
  {
    q: "Why does the Vercel AI SDK get a 501 error?",
    a: "Recent versions call OpenAI’s Responses API by default, and MorrowCache only supports Chat Completions. Create the model with `openai.chat('model-id')` instead of `openai('model-id')`.",
  },
  {
    q: "Which API key does my app send?",
    a: "The one it uses today. MorrowCache passes your key on to your provider. If your app sends none, it uses `UPSTREAM_API_KEY` from its own settings.",
  },
  {
    q: "Can I use a model on my own machine?",
    a: "Yes. Set `UPSTREAM_BASE_URL` to any server that speaks the Chat Completions API, such as Ollama, vLLM or llama.cpp.",
  },
  {
    q: "Are images and audio cached?",
    a: "No. Requests with images or audio go straight to your provider and come back as normal.",
  },
]
