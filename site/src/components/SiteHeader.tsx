import { useEffect, useRef } from "react"
import { Logo } from "@/components/Logo"
import { GITHUB } from "@/content/links"

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#setup", label: "Set up" },
  { href: "/compare", label: "Compare" },
  { href: "/benchmark", label: "Benchmark" },
  { href: "/#questions", label: "Questions" },
]

export function SiteHeader({ home }: { home: boolean }) {
  const bar = useRef<HTMLElement>(null)
  const menu = useRef<HTMLDialogElement>(null)

  // The bar takes the colour of whatever section is behind it, so it never looks like a strip laid on top.
  useEffect(() => {
    const el = bar.current!
    const areas = [...document.querySelectorAll<HTMLElement>("[data-ground]")]
    const update = () => {
      const middle = el.offsetHeight / 2
      const under = areas.find((area) => {
        const box = area.getBoundingClientRect()
        return box.top <= middle && box.bottom > middle
      })
      el.dataset.on = under?.dataset.ground ?? "scene"
    }
    update()
    addEventListener("scroll", update, { passive: true })
    addEventListener("resize", update)
    return () => {
      removeEventListener("scroll", update)
      removeEventListener("resize", update)
    }
  }, [])

  const link = ({ href, label }: { href: string; label: string }) => (
    // On the home page these are places on the same page, so leave out the path.
    <a key={href} href={home ? href.replace(/^\/#/, "#") : href} onClick={() => menu.current?.close()}>
      {label}
    </a>
  )

  return (
    <header className="bar" ref={bar} data-on={home ? "scene" : "blue"}>
      <Logo />
      <nav aria-label="Main">
        {LINKS.map(link)}
        <a href={GITHUB}>GitHub</a>
      </nav>
      <button type="button" className="open-menu" onClick={() => menu.current?.showModal()}>
        Menu
      </button>
      <dialog className="menu" ref={menu} aria-label="Menu">
        <button type="button" onClick={() => menu.current?.close()}>
          Close
        </button>
        <nav aria-label="Main">
          {LINKS.map(link)}
          <a href="/agent-setup">Agent setup</a>
          <a href="/integrations">Integrations</a>
          <a href={GITHUB}>GitHub</a>
        </nav>
      </dialog>
    </header>
  )
}
