/**
 * Last step of the build. Turns each page into a finished HTML file with its own title, description,
 * structured data and scripts, then writes the sitemap and the "page not found" page.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import {
  GITHUB_URL,
  HOME_FAQ,
  MISSING,
  NPM_PACKAGE,
  NPM_URL,
  PAGE_FILES,
  ROUTES,
  SITE_NAME,
  SITE_URL,
  VERSION,
  renderRoute,
} from "../dist-ssr/prerender.js"

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dist = join(root, "dist")
const manifest = JSON.parse(readFileSync(join(dist, ".vite/manifest.json"), "utf8"))
const shell = readFileSync(join(dist, "index.html"), "utf8")
if (shell.includes('rel="canonical"')) throw new Error("dist/index.html is already finished. Run the full `npm run build`.")

const attr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
const text = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const urlFor = (path) => `${SITE_URL}${path}`

/** Replaces exactly one thing, and stops the build if index.html no longer has it. */
function swap(html, find, value) {
  if (html.split(find).length !== 2) throw new Error(`index.html should contain this once: ${find}`)
  return html.replace(find, () => value)
}

/** The page's own scripts, so the browser asks for them straight away. The entry's are in the shell already. */
function preloads(file) {
  const found = new Set()
  const visit = (key) => {
    const item = manifest[key]
    if (!item || item.isEntry || found.has(item.file)) return
    found.add(item.file)
    item.imports?.forEach(visit)
  }
  if (!manifest[file]) throw new Error(`${file} is missing from the build`)
  visit(file)
  return [...found].filter((f) => !shell.includes(f)).map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`)
}

const person = { "@type": "Person", name: "Kushal S", url: "https://github.com/kushals256" }

function structured(route) {
  const url = urlFor(route.path)
  const home = route.path === "/"
  const graph = []
  if (home) {
    graph.push(
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: SITE_NAME,
        alternateName: [NPM_PACKAGE, "jevcache"],
        url,
        description: route.description,
        applicationCategory: "DeveloperApplication",
        applicationSubCategory: "LLM response cache",
        operatingSystem: "macOS, Linux, Windows",
        softwareVersion: VERSION,
        softwareRequirements: "Node.js 22.5 or later, or Docker",
        downloadUrl: NPM_URL,
        installUrl: `${SITE_URL}/agent-setup`,
        license: "https://opensource.org/licenses/MIT",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        author: person,
        sameAs: [
          GITHUB_URL,
          NPM_URL,
          "https://github.com/kushals256/jevcache/pkgs/container/jevcache",
          "https://www.producthunt.com/products/morrowcache",
          "https://sourceforge.net/projects/morrowcache/",
        ],
      },
      {
        "@type": "SoftwareSourceCode",
        name: SITE_NAME,
        codeRepository: GITHUB_URL,
        programmingLanguage: "TypeScript",
        runtimePlatform: "Node.js",
        license: "https://opensource.org/licenses/MIT",
        author: person,
        targetProduct: { "@id": `${SITE_URL}/#software` },
      },
    )
  }
  graph.push({
    "@type": route.article ? "TechArticle" : "WebPage",
    "@id": `${url}#page`,
    url,
    name: route.title,
    ...(route.article && { headline: route.heading, author: person }),
    description: route.description,
    dateModified: route.updated,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#software` },
    inLanguage: "en",
  })
  if (!home) {
    const parent = ROUTES.find((r) => r.path === route.parent)
    const trail = [{ crumb: SITE_NAME, path: "/" }, ...(parent ? [parent] : []), route]
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: trail.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.crumb, item: urlFor(r.path) })),
    })
  }
  const questions = home ? HOME_FAQ : route.faq
  if (questions) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: questions.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a.replaceAll("`", "") },
      })),
    })
  }
  // Keep "</script>" out of the page.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")
}

async function write(file, path, { title, description }, head) {
  // React puts image preloads inside the body. The home page's own is added to the head below.
  const body = (await renderRoute(path)).replace(/<link rel="preload" as="image"[^>]*>/g, "")
  let html = shell
  html = swap(html, "<title>MorrowCache</title>", `<title>${text(title)}</title>`)
  html = swap(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${attr(description)}" />`)
  html = swap(html, '<meta property="og:title" content="MorrowCache" />', `<meta property="og:title" content="${attr(title)}" />`)
  html = swap(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${attr(description)}" />`)
  html = swap(html, "</head>", `${head.map((line) => `  ${line}\n  `).join("")}</head>`)
  html = swap(html, '<div id="root"></div>', `<div id="root">${body}</div>`)
  mkdirSync(dirname(join(dist, file)), { recursive: true })
  writeFileSync(join(dist, file), html)
  return body
}

const forgotten = Object.keys(PAGE_FILES).filter((path) => !ROUTES.some((route) => route.path === path))
if (forgotten.length) throw new Error(`Add ${forgotten.join(", ")} to src/seo/routes.ts`)

for (const route of ROUTES) {
  const url = urlFor(route.path)
  const head = [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    ...preloads(`src/pages/${PAGE_FILES[route.path]}.tsx`),
    `<script type="application/ld+json">${structured(route)}</script>`,
  ]
  if (route.path === "/") {
    head.unshift(
      '<link rel="preload" as="image" href="/world/hero.png" media="(orientation: landscape)" fetchpriority="high" />',
      '<link rel="preload" as="image" href="/world/hero-tall.png" media="(orientation: portrait)" fetchpriority="high" />',
      ...preloads("src/world/flight.ts"),
    )
  }
  const body = await write(join(route.path, "index.html"), route.path, route, head)
  const shown = body.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]+>/g, "")
  if (shown !== text(route.heading)) throw new Error(`${route.path} should show "${route.heading}" as its heading, not "${shown}"`)
}
await write("404.html", "/404", MISSING, ['<meta name="robots" content="noindex" />', ...preloads("src/pages/NotFound.tsx")])

const pages = ROUTES.map((r) => `  <url><loc>${urlFor(r.path)}</loc><lastmod>${r.updated}</lastmod></url>`)
writeFileSync(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.join("\n")}
</urlset>
`,
)
writeFileSync(join(dist, "robots.txt"), readFileSync(join(root, "public/robots.txt"), "utf8").replace(/Sitemap: .*/, `Sitemap: ${SITE_URL}/sitemap.xml`))
console.log(`Wrote ${ROUTES.length} pages, 404.html, sitemap.xml and robots.txt`)
