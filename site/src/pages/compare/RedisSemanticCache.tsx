import { Article, H2, Table } from "@/components/Article"
import { GITHUB } from "@/content/links"

export default function RedisSemanticCache() {
  return (
    <Article
      title="MorrowCache vs Redis LangCache and RedisVL"
      updated="2026-12-23"
      up
      lede="Redis offers two semantic caches. LangCache is a service with an API, and RedisVL is a Python library. Your code calls either one before and after the model. MorrowCache sits between your app and the model, so your code stays as it is."
      sources={[
        { label: "Redis docs: LangCache", href: "https://redis.io/docs/latest/develop/ai/langcache/" },
        { label: "RedisVL guide: LLM caching", href: "https://docs.redisvl.com/en/latest/user_guide/03_llmcache.html" },
        { label: "MorrowCache README", href: `${GITHUB}#readme` },
      ]}
    >
      <H2 id="at-a-glance">Side by side</H2>
      <Table
        label="Redis LangCache, RedisVL and MorrowCache side by side"
        head={["", "LangCache", "RedisVL", "MorrowCache"]}
        rows={[
          ["What it is", "A caching service with a REST API", "A Python library for Redis", "A program your app talks to"],
          ["Status", "Public preview on Redis Cloud", "Open source, MIT", "Open source, MIT"],
          ["What you change", "Your code asks the cache first and saves afterwards", "The same, with SemanticCache", "One address"],
          ["When it reuses an answer", "Similarity above a cut-off you set", "Distance below a cut-off. Its example uses 0.1", "Identical request, or a judge model agrees"],
          ["Out-of-date answers", "Expiry you can set", "Kept forever unless you set an expiry", "One day by default, less for news and weather, never for live prices"],
          ["Size", "Many servers, one cache", "Many servers, one cache", "One process, one file"],
        ]}
      />

      <H2 id="redis">Why use Redis</H2>
      <ul>
        <li>Many app servers can share one cache. MorrowCache can’t do that.</li>
        <li>RedisVL can filter by fields such as a user ID, so you decide exactly who shares what.</li>
        <li>LangCache looks after the embedding model for you.</li>
        <li>If you run Redis already, there is little new to operate.</li>
      </ul>

      <H2 id="morrowcache">Why use MorrowCache</H2>
      <ul>
        <li>There is no code to write. Any OpenAI-compatible client works once you change its base URL.</li>
        <li>
          A model reads both questions before an answer is reused. With a cut-off alone,{" "}
          <a href="/#meaning">“within 2 hours” and “after 2 hours” look almost identical</a>.
        </li>
        <li>It understands conversations: it matches only when everything said so far is the same, and never replays a tool call.</li>
        <li>It runs on a laptop with nothing else installed except Node or Docker.</li>
      </ul>

      <H2 id="verdict">Which to pick</H2>
      <p>
        For an app on many servers, especially one that uses Redis already, pick LangCache or RedisVL. For a single
        service, a script or an agent, where you want a cache without writing one, MorrowCache is simpler. Whichever you
        choose, <a href="/guides/semantic-caching#measure">measure its wrong matches first</a>.
      </p>
    </Article>
  )
}
