import { StrictMode } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import { cleanPath, loadPage } from "./pages"
import { Shell } from "./Shell"
import "./site.css"

const root = document.getElementById("root")!
const path = cleanPath(location.pathname)
const Page = await loadPage(path)
const app = (
  <StrictMode>
    <Shell path={path}>
      <Page />
    </Shell>
  </StrictMode>
)

// Built pages arrive as finished HTML. The dev server sends an empty root.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
