/** Plain text in which `backticks` mark code. The same strings feed the page and its structured data. */
export function Text({ children }: { children: string }) {
  return children.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))
}
