import { CopyPrompt } from "@/components/Copy"
import { Flood } from "@/components/Flood"
import { Icon } from "@/components/Icon"
import { GITHUB } from "@/content/links"

/** The last thing to do on every page, in front of the scene. */
export function Closing() {
  return (
    <div className="closing" id="end">
      <h2>Skip the model.</h2>
      <div className="row">
        <CopyPrompt />
        <a className="btn star" href={GITHUB}>
          <Flood />
          <Icon name="star" />
          Star on GitHub
        </a>
      </div>
    </div>
  )
}
