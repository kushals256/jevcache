import { useStats } from "@/hooks/useStats"
import { GITHUB, NPM } from "@/content/links"

const count = (n: number) => n.toLocaleString("en-US")

export function Stats() {
  const { stars, downloads } = useStats()
  return (
    <p className="count">
      <span>Free and open source. </span>
      <a href={GITHUB}>{count(stars)} stars on GitHub</a>,{" "}
      <a href={NPM}>{count(downloads)} downloads on npm</a>.
    </p>
  )
}
