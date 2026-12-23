import { PageHead, Table } from "@/components/Article"
import { LinkList } from "@/components/LinkList"
import { CHOICES, TOOLS } from "@/content/comparisons"

export default function Compare() {
  return (
    <main id="content">
      <PageHead
        title="Four ways to handle a repeated question"
        lede="You can call the model again, keep exact copies, match by similarity, or have a judge read both questions. Here is what each one does when a question comes back."
      />
      <div className="doc-body" data-ground="ink">
        <div className="in wide">
          <h2>The same three questions, four ways</h2>
          <Table
            label="What each approach does with a repeated question"
            head={["", "The same words", "New words, same meaning", "Similar words, different meaning"]}
            rows={[
              ["Call the model", "Pays again", "Pays again", "Asks the model"],
              ["Exact cache", "Saved answer", "Pays again", "Asks the model"],
              ["Similarity cache", "Saved answer", "Saved answer, if the score is above the cut-off", "Wrong answer, if the score is above the cut-off"],
              ["MorrowCache", "Saved answer", "Saved answer, if the judge is confident", "Asks the model. The judge was fooled by 2 of 375 pairs in our test"],
            ]}
          />
          <p>
            <a href="/benchmark">How we tested the judge</a>
          </p>

          <h2>Which one should you use?</h2>
          <LinkList items={CHOICES} />
          <h2>More comparisons</h2>
          <LinkList items={TOOLS} />
        </div>
      </div>
    </main>
  )
}
