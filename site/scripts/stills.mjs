/**
 * Draws every still picture of the scene, using the same code that draws it live on the home page:
 *   public/world/*.png   shown before the live scene is ready, and to people who prefer less motion
 *   public/og.png        the picture other sites show when someone shares a link
 *   public/logo.png      favicon.svg as a picture, for phone home screens
 *   public/favicon.ico   the same, small, for browsers and search engines that don't read SVG icons
 *
 * Run it after changing the logo or anything in src/world:  node scripts/stills.mjs
 * It needs Chrome and Playwright. The site doesn't, so install that yourself:  npm i --no-save playwright
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { crc32, deflateSync } from "node:zlib"
import { chromium } from "playwright"
import { createServer } from "vite"

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const out = join(root, "public/world")

/** A good moment to stop at for each caption. "end" is the closing scene. */
const MOMENTS = { hero: 0, gate: 1.4, trip: 3.1, paid: 5.6, again: 8.1, here: 9.95, back: 12.6, end: "finale" }
/** The picture above the four checks, at rest and with everything lit. src/world/board.ts moves things in front of it. */
const BOARDS = [["board", "wide"], ["board-tall", "tall"]].flatMap(([name, view]) => [false, true].map((on) => ({ file: `${name}${on ? "-on" : ""}.png`, board: view, on })))
/** Drawn wider than the screens they're for, so they fill any of them. `view` is the shape they are composed for. */
const SHAPES = [
  { suffix: "", width: 720, height: 300, view: 1.7 },
  { suffix: "-tall", width: 252, height: 420, view: 0.52 },
]
/** The opening scene fades from its still to the live one, so on upright screens it has a closer fit. Home.tsx picks. */
const OPENING = [
  { suffix: "-slim", width: 236, height: 420, view: 0.46 },
  { suffix: "-tablet", width: 344, height: 420, view: 0.74 },
]

/** PNG with a palette. The scene uses few colors, so this is a fraction of the usual size. */
function png({ width, height, palette, pixels }) {
  const bits = palette.length <= 16 ? 4 : 8
  const row = Math.ceil((width * bits) / 8)
  const raw = Buffer.alloc((row + 1) * height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * (row + 1) + 1 + (bits === 4 ? x >> 1 : x)
      raw[at] |= bits === 4 && !(x & 1) ? pixels[y * width + x] << 4 : pixels[y * width + x]
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const [size, sum] = [Buffer.alloc(4), Buffer.alloc(4)]
    size.writeUInt32BE(data.length)
    sum.writeUInt32BE(crc32(body))
    return Buffer.concat([size, body, sum])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([bits, 3, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("PLTE", Buffer.from(palette.flat())),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ])
}

const server = await createServer({ root, logLevel: "error", server: { port: 0 } })
await server.listen()
const base = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.route("**/__stills", (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><canvas></canvas>" }))
await page.goto(`${base}__stills`)

const draw = (jobs, define = "") =>
  page.evaluate(async ([jobs, define]) => {
    const { createRenderer } = await import("/src/world/renderer.ts")
    const { frame, finaleAt } = await import("/src/world/path.ts")
    const { boardFrame, VIEWS } = await import("/src/world/board.ts")
    const canvas = document.createElement("canvas")
    const renderer = await createRenderer(canvas, { preserveDrawingBuffer: true }, define)
    const gl = canvas.getContext("webgl2")
    return jobs.map(({ at, view, board, on, ...size }) => {
      const { width, height } = board ? VIEWS[board] : size
      const shot = { aspect: view, time: 4 }
      renderer.resize(width, height)
      renderer.draw(board ? boardFrame(VIEWS[board], on) : at === "finale" ? frame(finaleAt(1), { ...shot, finale: 1 }) : frame(at, shot), 4)
      const data = new Uint8Array(width * height * 4)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data)
      const known = new Map()
      const pixels = []
      for (let y = height - 1; y >= 0; y--) {
        for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4
          const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]
          if (!known.has(key)) known.set(key, known.size)
          pixels.push(known.get(key))
        }
      }
      return { width, height, pixels, palette: [...known.keys()].map((c) => [c >> 16, (c >> 8) & 255, c & 255]) }
    })
  }, [jobs, define])

mkdirSync(out, { recursive: true })
const jobs = [
  ...SHAPES.flatMap((shape) => Object.entries(MOMENTS).map(([name, at]) => ({ ...shape, at, file: `${name}${shape.suffix}.png` }))),
  ...OPENING.map((shape) => ({ ...shape, at: MOMENTS.hero, file: `hero${shape.suffix}.png` })),
]
const drawn = [...(await draw(jobs)), ...(await draw(BOARDS, "BOARD"))]
drawn.forEach((shot, i) => {
  const file = png(shot)
  const name = [...jobs, ...BOARDS][i].file
  writeFileSync(join(out, name), file)
  console.log(name.padEnd(18), `${(file.length / 1024).toFixed(0)} KB, ${shot.palette.length} colors`)
})

// ---- link preview: the opening scene with its headline. Drawn wide and cut on the right, so the gate clears the words.
const [scene] = await draw([{ at: 0, width: 480, height: 210, view: 480 / 210 }])
const logo = readFileSync(join(root, "public/logo.svg"), "utf8")
await page.setContent(`<!doctype html><base href="${base}"><style>
  @font-face { font-family: Pixel; src: url(/fonts/GeistPixel-Latin.woff2) }
  @font-face { font-family: Geist; src: url(/fonts/Geist-Latin.woff2); font-weight: 400 700 }
  * { margin: 0 }
  body { width: 1200px; height: 630px; color: #f3f3ef; font: 500 74px/1.09 Pixel; letter-spacing: -0.01em; position: relative; overflow: hidden }
  img { position: absolute; top: 0; left: 0; width: 1440px; height: 630px; image-rendering: pixelated }
  div { position: absolute; left: 56px }
  .name { top: 48px; display: flex; gap: 16px; align-items: center; font-size: 34px }
  .name svg { height: 40px }
  h1 { font: inherit; position: absolute; left: 56px; top: 190px; width: 680px }
  p { position: absolute; left: 58px; bottom: 62px; font: 400 27px/1.4 Geist; color: #dcdee4 }
</style><img src="data:image/png;base64,${png(scene).toString("base64")}">
<div class="name">${logo}MorrowCache</div><h1>Skip the model when the question is rephrased</h1>
<p>A free, open-source cache for apps that call AI models</p>`)
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(300)
await page.screenshot({ path: join(root, "public/og.png") })

console.log("og.png")

// ---- icons. Drawn on a canvas: Chrome's transparent screenshots repeat the bottom of the tile.
const tile = readFileSync(join(root, "public/favicon.svg"), "utf8")
const icon = async (size) => {
  const url = await page.evaluate(
    async ([svg, size]) => {
      const img = new Image()
      img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace("<svg ", `<svg width="${size}" height="${size}" `))}`
      await img.decode()
      const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size })
      canvas.getContext("2d").drawImage(img, 0, 0, size, size)
      return canvas.toDataURL("image/png")
    },
    [tile, size],
  )
  return Buffer.from(url.split(",")[1], "base64")
}
writeFileSync(join(root, "public/logo.png"), await icon(512))
console.log("logo.png")

const sizes = [16, 32, 48]
const small = await Promise.all(sizes.map(icon))
const list = Buffer.alloc(6 + 16 * sizes.length)
list.writeUInt16LE(1, 2) // an icon file
list.writeUInt16LE(sizes.length, 4)
let at = list.length
sizes.forEach((size, i) => {
  const entry = 6 + 16 * i
  list.writeUInt8(size, entry)
  list.writeUInt8(size, entry + 1)
  list.writeUInt16LE(1, entry + 4)
  list.writeUInt16LE(32, entry + 6)
  list.writeUInt32LE(small[i].length, entry + 8)
  list.writeUInt32LE(at, entry + 12)
  at += small[i].length
})
writeFileSync(join(root, "public/favicon.ico"), Buffer.concat([list, ...small]))
console.log("favicon.ico")

await browser.close()
await server.close()
