import { Article, Asked, H2, Table } from "@/components/Article"
import { SEMANTIC_CACHE_FAQ } from "@/content/pageFaq"

export default function SemanticCaching() {
  return (
    <Article
      title="Semantic caching for LLMs, and where it goes wrong"
      updated="2026-12-23"
      lede="A semantic cache reuses a saved model answer when a new question means the same as an old one. That can save you money and seconds. It can also give someone a confident answer to a question they didn’t ask."
      sources={[
        { label: "vCache: Verified Semantic Prompt Caching, ICLR 2026", href: "https://arxiv.org/abs/2502.03771" },
        {
          label: "Krites: Asynchronous Verified Semantic Caching for Tiered LLM Architectures",
          href: "https://arxiv.org/abs/2602.13165",
        },
        { label: "LiteLLM docs: semantic caching", href: "https://docs.litellm.ai/docs/proxy/caching_semantic" },
        { label: "Portkey docs: simple and semantic cache", href: "https://portkey.ai/docs/product/ai-gateway/cache-simple-and-semantic" },
        { label: "Bifrost docs: semantic caching", href: "https://docs.getbifrost.ai/features/semantic-caching" },
        { label: "GPTCache’s default cut-off: gptcache/config.py", href: "https://github.com/zilliztech/GPTCache/blob/main/gptcache/config.py" },
      ]}
    >
      <H2 id="exact-vs-semantic">Exact and semantic caching</H2>
      <p>
        An exact cache saves each request with its answer, and reuses the answer when the same request comes in again. It
        can’t get a question wrong. It also treats “Will I be charged a fee to cancel?” and “Is there a cancellation
        fee?” as unrelated, and pays for both.
      </p>
      <p>
        A semantic cache tries to catch the second one. Most turn each question into an embedding, a list of numbers that
        places similar texts close together. If a new question lands close enough to a saved one, its answer is reused.
        “Close enough” is a cut-off that somebody has to choose.
      </p>
      <Table
        label="How different caches decide"
        head={["Tool", "How it decides", "Documented cut-off"]}
        rows={[
          ["GPTCache", "Similarity, with an evaluator you can swap", "0.8 by default"],
          ["Portkey", "An exact match, then similarity", "0.95 by default"],
          ["Bifrost", "An exact match, then similarity", "0.8 by default"],
          ["LiteLLM", "Similarity", "0.8 in its examples"],
          ["MorrowCache", "An exact match, then a judge model reads both questions", "The judge’s score, 0.85 by default"],
        ]}
      />

      <H2 id="failure-modes">Four ways it goes wrong</H2>
      <h3>One cut-off can’t fit every question</h3>
      <p>
        “Is there a fee to cancel within 2 hours?” and “…after 2 hours?” score 0.99 out of 1 on a popular embedding
        model. A real rewording of the first can score 0.86. <a href="/#meaning">No cut-off handles both</a>. The authors
        of vCache, a paper accepted at ICLR 2026, found that fixed cut-offs give no guarantee of correctness and lead to
        unexpected error rates. They learn a separate one for each saved question.
      </p>
      <h3>Agents repeat themselves without repeating the question</h3>
      <p>
        An agent sends its whole conversation with each step, so one step looks almost the same as the next. LiteLLM’s
        documentation puts it at about 0.99, says that a higher cut-off doesn’t reliably fix it, and advises against
        semantic caching for agents.
      </p>
      <h3>A saved tool call runs again</h3>
      <p>
        If a saved reply contains a tool call, reusing it repeats the action, perhaps with details from someone else’s
        request. Bifrost leaves these replies out by default. MorrowCache never saves them.
      </p>
      <h3>The meaning stays the same and the answer changes</h3>
      <p>
        “What’s the price of Bitcoin?” means the same tomorrow and has a different answer. “Where is my order?” has a
        different answer for every customer. A cache needs to know how long an answer lasts and who may see it. A
        similarity score can’t tell it either.
      </p>

      <H2 id="measure">How to test one before you trust it</H2>
      <p>Vendors lead with the hit rate. Look at wrong matches first.</p>
      <ul>
        <li>Collect pairs of real questions. Include rewordings, and questions that look alike but need different answers.</li>
        <li>Count both kinds of result: the rewordings it found and the look-alikes it fell for.</li>
        <li>Replay a day of real questions and read what it would have reused before you let it answer anyone.</li>
        <li>Keep a record of which saved question each reused answer came from, so you can trace a complaint.</li>
      </ul>
      <p>
        <a href="/benchmark">Our own results are here</a>, including the pairs we got wrong.
      </p>

      <H2 id="judge">Asking a judge instead</H2>
      <p>
        Similarity is good at finding questions worth comparing. It’s the final decision it gets wrong, so another
        approach is to hand that decision to a model that can read. The Krites paper does this in the background, after
        answering, and reports up to 3.9 times more requests served with approved answers in its simulations.
      </p>
      <p>
        MorrowCache asks before it answers. It picks up to five saved questions, and a small judge model says whether one
        of them asks for the same thing. If the judge says no, isn’t sure or can’t be reached, the question goes to your
        model.
      </p>
      <p>
        That costs about $0.00002 per request with the default judge, and makes a reworded match take about 0.4 seconds
        where a similarity lookup takes a few milliseconds. Whether it’s worth it depends on what a wrong answer costs
        you.
      </p>
      <p>
        If you’re choosing a tool, see how MorrowCache compares with <a href="/compare/gptcache">GPTCache</a>,{" "}
        <a href="/compare/litellm-cache">LiteLLM</a>, <a href="/compare/redis-semantic-cache">Redis</a> and{" "}
        <a href="/compare/gateway-caches">the cache in your gateway</a>.
      </p>

      <H2 id="faq">Questions</H2>
      <Asked items={SEMANTIC_CACHE_FAQ} />
    </Article>
  )
}
