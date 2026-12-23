import type { ReactNode } from "react"
import { PageHead } from "@/components/Article"
import { LinkList } from "@/components/LinkList"
import { APPROACHES } from "@/content/comparisons"

/** A short comparison with another approach: both sides, then which to pick. */
export function Versus({
  path,
  title,
  lede,
  ours,
  theirsTitle,
  theirs,
  pick,
}: {
  path: string
  title: string
  lede: string
  /** What MorrowCache does better. */
  ours: ReactNode[]
  theirsTitle: string
  theirs: ReactNode[]
  pick: string
}) {
  const list = (items: ReactNode[]) => (
    <ul>
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
  return (
    <main id="content">
      <PageHead title={title} lede={lede} up />
      <div className="doc-body" data-ground="ink">
        <div className="in wide">
          <div className="sides">
            <section>
              <h2>Why use MorrowCache</h2>
              {list(ours)}
            </section>
            <section>
              <h2>{theirsTitle}</h2>
              {list(theirs)}
            </section>
          </div>
          <div className="pick">
            <h2>Which to pick</h2>
            <p>{pick}</p>
          </div>
          <h2>Keep comparing</h2>
          <LinkList
            items={[
              ...APPROACHES.filter(({ href }) => href !== path),
              { href: "/compare", name: "All comparisons", text: "Every approach side by side, then the tools by name." },
            ]}
          />
        </div>
      </div>
    </main>
  )
}
