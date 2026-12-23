import { Article, Asked, H2, Table } from "@/components/Article"
import { GITHUB } from "@/content/links"
import { GPTCACHE_FAQ } from "@/content/pageFaq"

export default function GPTCache() {
  return (
    <Article
      title="MorrowCache vs GPTCache"
      updated="2026-12-23"
      up
      lede="GPTCache is the best-known open-source semantic cache: a Python library that reuses an answer when a new question scores close enough to an old one. MorrowCache runs beside your app, in any language, and has a judge model read both questions first."
      sources={[
        { label: "GPTCache on GitHub", href: "https://github.com/zilliztech/GPTCache" },
        {
          label: "GPTCache’s default cut-off: gptcache/config.py",
          href: "https://github.com/zilliztech/GPTCache/blob/main/gptcache/config.py",
        },
        {
          label: "Thoughtworks Technology Radar: GPTCache, September 2023",
          href: "https://www.thoughtworks.com/radar/languages-and-frameworks/gptcache",
        },
        { label: "MorrowCache README", href: `${GITHUB}#readme` },
      ]}
    >
      <H2 id="at-a-glance">Side by side</H2>
      <Table
        label="GPTCache and MorrowCache side by side"
        head={["", "GPTCache", "MorrowCache"]}
        rows={[
          ["What it is", "A Python library", "A program your app talks to, run with npx or Docker"],
          ["Works from", "Python. Other languages go through its server", "Any client that can set an OpenAI base URL"],
          ["When it reuses an answer", "When similarity is above a cut-off, 0.8 by default", "When the request is identical, or a judge model agrees that both questions mean the same"],
          ["Where answers live", "Your choice: SQLite, MySQL, Postgres, and vector stores such as Milvus or FAISS", "One SQLite file"],
          ["Out-of-date answers", "You set the rules for removing them", "One day by default, 15 minutes for news and weather, never for live prices"],
          ["Tool calls", "Not covered in its docs", "Never saved or replayed"],
          ["Cost of a check", "A local embedding", "About $0.00002 with the default judge, nothing with one on your machine"],
          ["Latest release", "0.1.44, August 2024", "2.1.0, December 2026"],
          ["License", "MIT", "MIT"],
        ]}
      />

      <H2 id="gptcache">Why use GPTCache</H2>
      <ul>
        <li>It runs inside your Python process, so a check costs an embedding and a lookup, with no network call.</li>
        <li>You can choose the embedding model and the storage, including vector databases that several machines share.</li>
        <li>It has more users, about 8,200 stars on GitHub, and years of examples.</li>
      </ul>

      <H2 id="morrowcache">Why use MorrowCache</H2>
      <ul>
        <li>
          It isn’t part of your code. Node, Python, Go, curl or a coding agent can all use it by changing one address.
        </li>
        <li>
          Similarity only suggests what to compare. A judge decides, which is meant for the false matches that
          Thoughtworks warned about when it reviewed GPTCache. <a href="/benchmark">Here is how that tested</a>.
        </li>
        <li>It never replays a tool call, and never answers a question about a live price or score from memory.</li>
        <li>It can stream a saved answer, so your app doesn’t need a special case.</li>
      </ul>

      <H2 id="verdict">Which to pick</H2>
      <p>
        Pick GPTCache if you work in Python, want the cache inside your process, and are happy to tune a cut-off. Pick
        MorrowCache if you want to add a cache without changing your code, or if a wrong answer would cost you more than
        the half second a judge takes. If you’re new to this, start with{" "}
        <a href="/guides/semantic-caching">how semantic caches go wrong</a>.
      </p>

      <H2 id="faq">Questions</H2>
      <Asked items={GPTCACHE_FAQ} />
    </Article>
  )
}
