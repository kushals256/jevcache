import { GITHUB, NPM } from "@/content/links"

const PAGES = [
  ["/agent-setup", "Agent setup"],
  ["/integrations", "Integrations"],
  ["/compare", "Compare"],
  ["/benchmark", "Benchmark"],
  ["/guides/semantic-caching", "Semantic caching guide"],
  ["/guides/prompt-caching-vs-response-caching", "Prompt or response caching"],
] as const
const PROJECT = [
  [GITHUB, "GitHub"],
  [NPM, "npm"],
  [`${GITHUB}/blob/main/CHANGELOG.md`, "Changelog"],
  [`${GITHUB}/blob/main/SECURITY.md`, "Security"],
  [`${GITHUB}/issues`, "Report a problem"],
] as const

/** Every other place to go. It lies over the closing scene, or under it where there's no room. */
export function SiteFooter() {
  return (
    <footer className="foot">
      {([["Pages", PAGES], ["Project", PROJECT]] as const).map(([name, links]) => (
        <nav key={name} aria-label={name}>
          {links.map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
      ))}
    </footer>
  )
}
