import type { ReactNode } from "react"
import { Analytics } from "@vercel/analytics/react"
import { Closing } from "@/components/Closing"
import { SiteFooter } from "@/components/SiteFooter"
import { SiteHeader } from "@/components/SiteHeader"

/** What every page shares. The home page flies to its closing scene. The others end on a still of it. */
export function Shell({ path, children }: { path: string; children: ReactNode }) {
  const home = path === "/"
  return (
    <>
      <a className="skip" href={home ? "#how" : "#content"}>
        Skip to content
      </a>
      <SiteHeader home={home} />
      {children}
      {!home && (
        <section className="last-scene" aria-label="Get started">
          <picture aria-hidden="true">
            <source media="(orientation: portrait)" srcSet="/world/end-tall.png" />
            <img className="still" src="/world/end.png" alt="" width={720} height={300} loading="lazy" decoding="async" />
          </picture>
          <Closing />
        </section>
      )}
      <SiteFooter />
      <Analytics />
    </>
  )
}
