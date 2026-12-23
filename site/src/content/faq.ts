/**
 * Home page questions. The build also writes them out as FAQPage data for search engines,
 * so keep the answers plain text. Backticks mark code.
 *
 * `also` is the same question in other words. The page types them out above the answer.
 */
export type Question = { q: string; also: string[]; a: string; more?: { href: string; label: string } }

export const HOME_FAQ: Question[] = [
  {
    q: "Can it give me a wrong answer?",
    also: ["Could it mix up two questions?", "How often is it wrong?", "Can I trust it?"],
    a: "Yes, though it’s built to avoid it. In our largest test the judge wrongly matched 2 of 375 pairs of questions that meant different things. You can make it stricter with `INTENT_THRESHOLD`, or skip the cache for one request with the header `X-Jevcache-Bypass: 1`. Don’t use it for account balances, secrets or anything else that must never be reused.",
    more: { href: "/benchmark", label: "See all the test results" },
  },
  {
    q: "How many calls will it save me?",
    also: ["Is it worth it?", "What hit rate should I expect?", "How much will it cut my bill?"],
    a: "That depends on how often your questions repeat. Identical requests are answered from the cache until the answer expires. With rewordings the judge is cautious: it accepted 19 of 50 in one test and 34 of 305 in a harder one, and the rest went to the model as usual. Once it’s running, open `/stats` to see your own hit rate and estimated savings.",
    more: { href: "/benchmark#pairs", label: "How we tested it" },
  },
  {
    q: "What does it cost?",
    also: ["Is it free?", "Do I have to pay for it?", "Is there a subscription?"],
    a: "Nothing. MorrowCache is free and open source, under the MIT license. The default judge costs about $0.00002 per question it checks, paid to OpenRouter. A judge on your own machine has no fee. Questions that go through to your model cost what they cost today.",
    more: { href: "/benchmark#cost", label: "What the judge costs" },
  },
  {
    q: "Does it slow down new questions?",
    also: ["Does it add latency?", "Will my users wait longer?", "Is it slow?"],
    a: "A little. If it has saved answers for the same model, instructions and conversation so far, the judge checks up to five of them first. That adds about 0.3 to 0.5 seconds before the question goes on to the model. With nothing saved to compare, there is no check.",
    more: { href: "/benchmark#speed", label: "How fast a saved answer is" },
  },
  {
    q: "Can one customer get another customer’s answer?",
    also: ["Will it mix up my users?", "Can someone else see my answer?", "Is it multi-tenant?"],
    a: "Yes, when both ask the same thing with the same model, instructions and conversation so far. That is how support bots save calls. To keep customers apart, send each one’s ID in the header `X-Jevcache-Tenant`. For anything personal, skip the cache with `X-Jevcache-Bypass: 1`.",
    more: { href: "/integrations#headers", label: "The headers you can send" },
  },
  {
    q: "What leaves my machine?",
    also: ["Where is my data stored?", "Is it private?", "Do I need an account?"],
    a: "Questions that aren’t answered locally go to your model provider, as they do now. The default judge also sends the new question and its possible matches to OpenRouter. Anything that looks like an API key is removed first, though no filter catches everything. Saved answers stay in one file on your machine. There is no MorrowCache account and no MorrowCache server.",
    more: { href: "/integrations#local-models", label: "Keep everything on your machine" },
  },
  {
    q: "How long does it keep an answer?",
    also: ["When does an answer expire?", "Will it serve old answers?", "What about live prices?"],
    a: "One day by default, and 15 minutes for questions about things like the weather or the news. You can change both. Questions about live prices and scores are never answered from the cache.",
  },
  {
    q: "Do streaming, tools and images still work?",
    also: ["Can I still stream?", "Could it replay a tool call?", "What about images?"],
    a: "Yes. A saved answer can be sent back as a stream. Requests that include tools work too: a finished written answer can be saved, but a tool call never is. Requests with images or audio go straight to your model, and nothing is saved.",
  },
  {
    q: "Which models and SDKs does it work with?",
    also: ["Does it work with Claude?", "Can I use LangChain?", "What about my own model?"],
    a: "Models behind an OpenAI-compatible Chat Completions API, and SDKs that let you set a base URL. That covers OpenAI, OpenRouter, Ollama and vLLM, and Claude through OpenRouter. The newer Responses API isn’t supported, so `/v1/responses` returns a 501 error.",
    more: { href: "/integrations", label: "Code for each SDK" },
  },
  {
    q: "Why do only word-for-word repeats match for me?",
    also: ["Why do my reworded questions miss?", "Is the judge even running?", "Why is my hit rate so low?"],
    a: "Check two things. The judge needs an OpenRouter key, or a local judge that is running. And if your app sets a temperature above 0.3, MorrowCache takes that as a wish for varied answers and only reuses exact repeats.",
  },
]
