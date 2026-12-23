import { Children, isValidElement, type ReactElement, type ReactNode } from "react"
import { CopyCode } from "@/components/Copy"
import { Text } from "@/components/Text"
import type { QA } from "@/content/pageFaq"

/** Blue opening shared by every page except the home page. `children` sit under the introduction. */
export function PageHead({ title, lede, up, children }: { title: string; lede: ReactNode; up?: boolean; children?: ReactNode }) {
  return (
    <header className="doc-head" data-ground="blue">
      <div className="in">
        {up && (
          <p className="up">
            <a href="/compare">All comparisons</a>
          </p>
        )}
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        {children}
      </div>
    </header>
  )
}

type Heading = { id: string; children: string }

/** A page to read: introduction, list of its headings, text, sources. */
export function Article({
  title,
  lede,
  up,
  head,
  updated,
  sources,
  children,
}: {
  title: string
  lede: ReactNode
  /** Show the link back to all comparisons. */
  up?: boolean
  /** Goes under the introduction, on blue. */
  head?: ReactNode
  /** ISO date. Keep in step with seo/routes.ts. */
  updated: string
  sources?: { label: string; href: string }[]
  children: ReactNode
}) {
  const headings = Children.toArray(children).filter(
    (child): child is ReactElement<Heading> => isValidElement(child) && child.type === H2,
  )
  const date = new Date(`${updated}T00:00:00Z`).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" })
  return (
    <main id="content">
      <PageHead title={title} lede={lede} up={up}>
        {head}
      </PageHead>
      <div className="doc-body" data-ground="ink">
        <div className="in">
          <nav className="toc" aria-label="On this page">
            <p>On this page</p>
            <ul>
              {headings.map(({ props }) => (
                <li key={props.id}>
                  <a href={`#${props.id}`}>{props.children}</a>
                </li>
              ))}
            </ul>
          </nav>
          <article className="prose">
            {children}
            <footer className="sources">
              {sources && (
                <>
                  <h2 id="sources">Sources</h2>
                  <ul>
                    {sources.map(({ label, href }) => (
                      <li key={href}>
                        <a href={href}>{label}</a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p>
                Last checked <time dateTime={updated}>{date}</time>
              </p>
            </footer>
          </article>
        </div>
      </div>
    </main>
  )
}

/** Every H2 is listed under "On this page", so it takes plain text and an id. */
export function H2({ id, children }: Heading) {
  return <h2 id={id}>{children}</h2>
}

/** Code or a file to copy. `label` says where it goes. */
export function Sample({ label, tall, children }: { label?: string; tall?: boolean; children: string }) {
  return (
    <figure className={tall ? "sample prompt" : "sample"}>
      {label && <figcaption>{label}</figcaption>}
      <pre tabIndex={0}>
        <code>{children}</code>
      </pre>
      <CopyCode text={children} />
    </figure>
  )
}

/**
 * The first cell of each row is its heading. In plain text, `backticks` mark code.
 * On phones each row becomes a small list that repeats the column headings, which is what data-head is for.
 * That layout makes browsers forget it is a table, so the roles say it out loud.
 */
export function Table({ label, head, rows }: { label: string; head: string[]; rows: ReactNode[][] }) {
  const show = (cell: ReactNode) => (typeof cell === "string" ? <Text>{cell}</Text> : cell)
  return (
    <div className="table">
      <table role="table" aria-label={label}>
        <thead role="rowgroup">
          <tr role="row">
            {head.map((h, i) =>
              h ? <th key={i} role="columnheader" scope="col">{h}</th> : <td key={i} role="cell" />,
            )}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row, i) => (
            <tr key={i} role="row">
              {row.map((cell, j) =>
                j ? (
                  <td key={j} role="cell" data-head={head.length > 2 ? head[j] : undefined}>
                    <span>{show(cell)}</span>
                  </td>
                ) : (
                  <th key={j} role="rowheader" scope="row">{show(cell)}</th>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Questions on a page. seo/routes.ts publishes the same list as structured data. */
export function Asked({ items }: { items: QA[] }) {
  return (
    <dl className="asked">
      {items.map(({ q, a }) => (
        <div key={q}>
          <dt>{q}</dt>
          <dd>
            <Text>{a}</Text>
          </dd>
        </div>
      ))}
    </dl>
  )
}
