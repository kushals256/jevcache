import { useEffect, useRef, useState } from "react"
import { Text } from "@/components/Text"
import { HOME_FAQ } from "@/content/faq"
import { typeOut } from "@/world/typing"

/**
 * The questions, and the product in miniature: the open one keeps getting asked in other words, and the
 * answer stays the same. Every answer is in the page, so all of it works without scripts too.
 */
export function Faq() {
  const [at, setAt] = useState(0)
  const [closed, setClosed] = useState(false)
  const { also } = HOME_FAQ[at]

  const typed = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = typed.current!
    el.textContent = also[0]
    return typeOut(el, also, (text, typing) => {
      el.textContent = text
      el.toggleAttribute("data-typing", typing)
    })
  }, [also])

  return (
    <div className="faq frame">
      <p className="asking" aria-hidden="true">
        <span>However you ask it</span>
        <span className="word" ref={typed}>
          {HOME_FAQ[0].also[0]}
        </span>
      </p>
      <div className="answers">
        {HOME_FAQ.map(({ q, also, a, more }, i) => (
          <details key={q} name="faq" open={i === at && !closed}>
            <summary
              onClick={(e) => {
                e.preventDefault()
                // Beside the list, one answer always shows. On a phone, pressing it again closes it.
                setClosed(i === at && !closed && matchMedia("(max-width: 860px)").matches)
                setAt(i)
              }}
            >
              {q}
            </summary>
            <div>
              <p className="again" aria-hidden="true">
                {q}
              </p>
              <p>
                <Text>{a}</Text>
              </p>
              {more && (
                <p>
                  <a href={more.href}>{more.label}</a>
                </p>
              )}
              <p className="sr">Also asked as: {also.join(" ")}</p>
            </div>
          </details>
        ))}
      </div>
    </div>
  )
}
