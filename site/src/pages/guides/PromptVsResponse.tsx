import { Article, Asked, H2, Table } from "@/components/Article"
import { PROMPT_VS_RESPONSE_FAQ } from "@/content/pageFaq"

export default function PromptVsResponse() {
  return (
    <Article
      title="Prompt caching vs response caching"
      updated="2026-12-23"
      lede="Caching means two different things here. Prompt caching, from OpenAI and Anthropic, makes the start of your prompt cheaper to read again. Response caching skips the model and returns an answer you already paid for."
      sources={[
        { label: "OpenAI docs: prompt caching", href: "https://developers.openai.com/api/docs/guides/prompt-caching" },
        { label: "Anthropic docs: prompt caching", href: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching" },
        {
          label: "Vercel AI Gateway docs: automatic caching",
          href: "https://vercel.com/docs/ai-gateway/models-and-providers/automatic-caching",
        },
      ]}
    >
      <H2 id="prompt-caching">What prompt caching does</H2>
      <p>
        Many requests start with the same long text: a system prompt, tool definitions, a block of code. Your provider can
        keep the work it did on that part and reuse it. OpenAI does this by default, and its newer models need at least
        1,024 tokens of prompt for it. With Anthropic you switch it on, using <code>cache_control</code>.
      </p>
      <p>
        The model still runs. Both companies say that prompt caching has no effect on how the answer is written. You pay
        less for the part of the prompt that was cached, and the full price for the answer.
      </p>

      <H2 id="response-caching">What response caching does</H2>
      <p>
        A response cache sits in front of the model and keeps finished answers. When a question it has seen comes back, it
        returns the saved answer and the model is never called. There are no tokens to pay for, and the reply takes
        milliseconds, or a few tenths of a second if the question was reworded.
      </p>
      <Table
        label="Prompt caching and response caching side by side"
        head={["", "Prompt caching", "Response caching"]}
        rows={[
          ["Who runs it", "Your model provider", "You, in your app or in front of it"],
          ["Does the model run?", "Yes", "Not when there’s a match"],
          ["What you save", "Part of the cost of reading the prompt", "The whole call, and the wait"],
          ["When it helps", "Many calls start with the same long text", "The same question or job comes back"],
          ["What can go wrong", "Nothing that affects the answer", "A bad match returns the wrong answer"],
          ["Examples", "OpenAI, Anthropic, Vercel AI Gateway’s automatic caching", "MorrowCache, GPTCache, LiteLLM, Helicone"],
        ]}
      />
      <aside>
        <p>
          The names are easy to mix up. Vercel AI Gateway’s <code>caching: 'auto'</code> turns on your provider’s prompt
          caching. It doesn’t save responses.
        </p>
      </aside>

      <H2 id="together">Use both</H2>
      <p>
        They work on different calls. Think of a support bot with a long system prompt. Prompt caching makes every call
        cheaper, because they all start with that prompt. A response cache removes the calls where somebody asks what a
        customer already asked this morning.
      </p>
      <p>
        <a href="/">MorrowCache</a> does the second part for any app that uses the OpenAI Chat Completions API. Questions
        it can’t answer still go to your provider, with prompt caching as usual. If you’re choosing a response cache,
        read <a href="/guides/semantic-caching">where semantic caching goes wrong</a> first.
      </p>

      <H2 id="faq">Questions</H2>
      <Asked items={PROMPT_VS_RESPONSE_FAQ} />
    </Article>
  )
}
