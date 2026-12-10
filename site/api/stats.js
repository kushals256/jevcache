// Live GitHub stars + all-time npm downloads, fetched server-side so visitors
// never hit GitHub's 60-requests-per-hour unauthenticated limit. Cached at the CDN.
const REPO = "kushals256/jevcache"
const PKG = "@kushalicious/jevcache"
const NPM_START = "2026-09-01"

async function stars() {
  const headers = { "User-Agent": "morrowcache-site", Accept: "application/vnd.github+json" }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const r = await fetch(`https://api.github.com/repos/${REPO}`, { headers })
  if (!r.ok) return null
  const j = await r.json()
  return typeof j.stargazers_count === "number" ? j.stargazers_count : null
}

async function downloads() {
  const today = new Date().toISOString().slice(0, 10)
  const ranges = []
  for (let y = Number(NPM_START.slice(0, 4)); `${y}` <= today.slice(0, 4); y++) {
    const start = y === Number(NPM_START.slice(0, 4)) ? NPM_START : `${y}-01-01`
    const end = `${y}-12-31` < today ? `${y}-12-31` : today
    ranges.push([start, end])
  }
  const parts = await Promise.all(
    ranges.map(([a, b]) =>
      fetch(`https://api.npmjs.org/downloads/range/${a}:${b}/${PKG}`).then((r) => (r.ok ? r.json() : null)),
    ),
  )
  if (parts.some((p) => !Array.isArray(p?.downloads))) return null
  return parts.reduce((sum, p) => sum + p.downloads.reduce((s, d) => s + d.downloads, 0), 0)
}

export async function GET() {
  const [s, d] = await Promise.all([stars().catch(() => null), downloads().catch(() => null)])
  const ok = s !== null && d !== null
  return Response.json(
    { stars: s, downloads: d },
    {
      headers: {
        // Fresh for 5 min at the edge, served stale up to a day while it refreshes.
        // Shorter cache if one source failed, so it recovers quickly.
        "Cache-Control": ok
          ? "public, max-age=60, s-maxage=300, stale-while-revalidate=86400"
          : "public, max-age=0, s-maxage=30",
      },
    },
  )
}
