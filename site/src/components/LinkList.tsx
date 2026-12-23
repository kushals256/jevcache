type Item = { href: string; name: string; text: string }

/** Pages to read next, one per line. */
export function LinkList({ items }: { items: readonly Item[] }) {
  return (
    <ul className="index">
      {items.map(({ href, name, text }) => (
        <li key={href}>
          <a href={href}>
            <b>{name}</b>
            <span>{text}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
