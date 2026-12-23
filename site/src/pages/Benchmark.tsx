import { Article, H2, Sample, Table } from "@/components/Article"
import { GITHUB } from "@/content/links"

export default function Benchmark() {
  return (
    <Article
      title="Every number, and where it came from"
      updated="2026-12-23"
      lede="The short version: the judge rarely reuses a wrong answer, it lets a lot of real rewordings through to the model, and a reused answer arrives in about 0.4 seconds instead of 3.7."
      sources={[
        {
          label: "Bitext customer support questions, the public set behind the 680 pairs",
          href: "https://huggingface.co/datasets/bitext/Bitext-customer-support-llm-chatbot-training-dataset",
        },
        { label: "First judge test, September 19, 2026", href: `${GITHUB}/commit/2e81134` },
        { label: "Word overlap results: results/eval.json", href: `${GITHUB}/blob/main/results/eval.json` },
        { label: "Test script: scripts/eval.ts", href: `${GITHUB}/blob/main/scripts/eval.ts` },
      ]}
    >
      <H2 id="pairs">680 pairs of support questions</H2>
      <p>
        The question that matters most is how often a cache mistakes one question for another. On November 26, 2026 we
        gave the default judge 680 pairs of customer questions through the released npm package. 375 pairs asked for
        different things and 305 asked for the same thing in different words. We scored the same pairs with
        all-MiniLM-L6-v2, a small embedding model that many similarity caches use.
      </p>
      <Table
        label="Results on 680 pairs"
        head={["", "Wrongly matched, of 375", "Rightly matched, of 305"]}
        rows={[
          ["Judge at 0.85, the default", "2", "34"],
          ["Judge at 0.75", "6", "73"],
          ["Similarity at 0.85", "26", "22"],
          ["Similarity at 0.75", "85", "57"],
        ]}
      />
      <p>
        Fewer wrong matches come at a price. At its default setting the judge recognized 34 of the 305 real rewordings,
        and the other 271 would have gone to the model as if there were no cache. Lowering the cut-off finds more of
        them and lets more mistakes in. Checking all 680 pairs cost $0.012.
      </p>
      <p>The mistakes are not spread evenly. This is where they came from, at a cut-off of 0.85.</p>
      <Table
        label="Wrong matches by kind of pair"
        head={["Kind of pair", "Pairs", "Judge", "Similarity"]}
        rows={[
          ["Different requests that read alike", "320", "2", "2"],
          ["The same question about another order number or email", "25", "0", "21"],
          ["Look-alikes written by hand, such as “within” and “after”", "30", "0", "3"],
        ]}
      />
      <p>These are the two pairs the judge got wrong. The first is arguably the same question.</p>
      <ul>
        <li>
          “need help seeing when my shipment is gonna arrive” and “I want to see the ETA of my order, could you help me?”
        </li>
        <li>
          “I want support trying to edit my shipping address” and “I want assistance entering my new shipping address”
        </li>
      </ul>
      <aside>
        <p>
          This is a hard test on purpose. We picked the 320 look-alikes by taking each question’s closest match, by
          embedding, among questions that ask for something else. Everyday traffic has fewer pairs like these, so expect
          fewer mistakes than this, and don’t read the table as a promise of none.
        </p>
      </aside>

      <H2 id="one-word-apart">The two pairs on the home page</H2>
      <Table
        label="Scores for the two pairs on the home page"
        head={["Pair", "Shared words", "Similarity", "Judge"]}
        rows={[
          [
            <>
              “Will I be charged a fee to cancel?”
              <br />
              “Is there a cancellation fee?”
            </>,
            "0.18",
            "0.86",
            "0.94",
          ],
          [
            <>
              “Is there a fee to cancel within 2 hours?”
              <br />
              “Is there a fee to cancel after 2 hours?”
            </>,
            "0.80",
            "0.99",
            "0",
          ],
        ]}
      />
      <p>
        The pairs come from our test app, a support bot for a made-up shop where canceling is free for 2 hours and costs
        $5 after that. Shared words is the number of words two questions have in common, divided by all the words they
        use. Similarity is the cosine of their all-MiniLM-L6-v2 embeddings. The judge’s scores were recorded on
        November 26, 2026.
      </p>
      <p>
        In that recording the first question took 1,306 ms with GPT-4o mini behind MorrowCache, and the reworded one came
        back from the cache in 525 ms. With Claude behind it, the same pair took 4,912 ms and 720 ms. Both customers had
        said “The item arrived broken” just before. The same question after a different conversation went to the model,
        as it should.
      </p>

      <H2 id="speed">How fast a saved answer is</H2>
      <p>
        On September 30, 2026 we sent three scripted sessions of questions and rewordings through MorrowCache, to real
        models on OpenRouter. In all, 49 requests: 25 were answered from the cache after the judge agreed, in a median
        of 388 ms. The other 24 went to the model, in a median of 3,742 ms.
      </p>
      <Table
        label="Three recorded sessions"
        head={["Session", "Requests", "From the cache", "Saved answer", "Model call", "Paid to the judge"]}
        rows={[
          ["First", "20", "8", "399 ms", "4,328 ms", "$0.00039"],
          ["Second", "17", "8", "389 ms", "2,702 ms", "$0.00031"],
          ["Third", "12", "9", "369 ms", "5,722 ms", "$0.00020"],
        ]}
      />
      <p>
        We wrote the scripts, so the share answered from the cache says nothing about your traffic. The times are what
        carries over. A word-for-word repeat doesn’t need the judge and comes back in a few milliseconds.
      </p>

      <H2 id="cost">What the judge costs</H2>
      <p>
        About $0.00002 per request in those sessions. That is small, but so is the price of a cheap model: in the first
        session the judge cost $0.00039 and saved $0.00128. Savings grow with the price of your model and the length of
        its answers. A judge on your own machine has no fee.
      </p>

      <H2 id="first-test">The first test</H2>
      <p>
        On September 19, 2026 we gave the judge 100 labeled pairs, half of them real rewordings and half look-alikes. The
        alternative there was word overlap: reuse the answer when two questions share enough words.
      </p>
      <Table
        label="Results on 100 pairs"
        head={["", "Wrongly matched, of 50", "Rightly matched, of 50"]}
        rows={[
          ["Judge", "0", "19"],
          ["Word overlap at 0.35", "24", "12"],
        ]}
      />
      <p>
        We have added three look-alikes since. Word overlap now gets 26 of 53 wrong. You can run that part yourself, for
        free, or add a key and run the judge too.
      </p>
      <Sample label="Terminal">{`git clone https://github.com/kushals256/jevcache
cd jevcache && npm install
npm run eval                                      # word overlap, runs offline
LIVE=1 OPENROUTER_API_KEY=sk-or-... npm run eval  # adds the judge`}</Sample>

      <H2 id="not-measured">What we haven’t measured</H2>
      <ul>
        <li>How often real apps see the same question twice. Your own hit rate is on the stats page.</li>
        <li>Wrong matches in production traffic.</li>
        <li>The judges that run on your own machine, Kev and Laya.</li>
        <li>Many requests at once. MorrowCache is one process with one SQLite file.</li>
      </ul>
      <p>
        If you run MorrowCache on real traffic, <a href={`${GITHUB}/issues`}>tell us what your stats page says</a>. Those
        are the numbers this page is missing.
      </p>
    </Article>
  )
}
