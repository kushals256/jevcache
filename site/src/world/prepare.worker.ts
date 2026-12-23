/**
 * Builds the scene once, away from the page. The first build on a computer takes a quarter of a second or more, and
 * in Safari the whole page stands still for it. The graphics driver keeps the result, so the page's own build is quick.
 */
import { CONTEXT, coverScreen, startProgram } from "./program"

self.onmessage = ({ data }: MessageEvent<{ vertex: string; fragment: string }>) => {
  try {
    const gl = new OffscreenCanvas(8, 8).getContext("webgl2", CONTEXT)
    if (gl) {
      const { program } = startProgram(gl, data.vertex, data.fragment)
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
        // Drivers leave part of the work until something is drawn, and reading a pixel waits for it.
        coverScreen(gl, program)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      }
    }
  } finally {
    self.postMessage("done")
  }
}
