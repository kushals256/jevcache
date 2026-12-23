import { StrictMode } from "react"
import { renderToString } from "react-dom/server"
import { loadPage } from "./pages"
import { Shell } from "./Shell"

export async function renderRoute(path: string) {
  const Page = await loadPage(path)
  return renderToString(
    <StrictMode>
      <Shell path={path}>
        <Page />
      </Shell>
    </StrictMode>,
  )
}

export { PAGE_FILES } from "./pages"
export { MISSING, ROUTES, SITE_URL, SITE_NAME, NPM_PACKAGE, NPM_URL, GITHUB_URL, VERSION } from "./seo/routes"
export { HOME_FAQ } from "./content/faq"
