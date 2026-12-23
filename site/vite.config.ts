import path from "node:path"
import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(root, "./src") } },
  build: {
    target: "es2022",
    // write-routes.mjs reads this to preload each page's own script.
    manifest: !isSsrBuild,
    modulePreload: { polyfill: false },
    outDir: isSsrBuild ? "dist-ssr" : "dist",
    emptyOutDir: true,
  },
}))
