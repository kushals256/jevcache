import type { Frame } from "./path"
import Prepare from "./prepare.worker?worker&inline"
import { CONTEXT, coverScreen, startProgram } from "./program"
import { FRAGMENT, VERTEX } from "./shader"

const SCALARS = ["k", "day", "beam", "fov", "flash", "veil", "busy", "lamp", "hold"] as const

export type Renderer = {
  /** Size of the drawing itself. The page scales it up with hard edges. */
  resize(width: number, height: number): void
  draw(frame: Frame, time: number): void
  /** Resolves once what was drawn last is really there to be shown. */
  drawn(): Promise<void>
}

const nextFrame = () => new Promise((done) => requestAnimationFrame(done))

/**
 * Has a worker build the scene first, so that createRenderer doesn't freeze the page. See prepare.worker.ts.
 * Never fails: where it can't help, or takes too long, createRenderer does all the work itself.
 */
export const prepare = () =>
  new Promise<void>((done) => {
    if (typeof OffscreenCanvas === "undefined") return done()
    let worker: Worker | undefined
    const finish = () => {
      clearTimeout(limit)
      worker?.terminate()
      done()
    }
    const limit = setTimeout(finish, 8000)
    try {
      worker = new Prepare()
      worker.onmessage = worker.onerror = finish
      worker.postMessage({ vertex: VERTEX, fragment: FRAGMENT })
    } catch {
      finish()
    }
  })

/**
 * Compiles off the main thread where the browser can. Rejects if WebGL 2 or the shader isn't available.
 * `define` switches on one of the #ifdef parts of the shader.
 */
export async function createRenderer(canvas: HTMLCanvasElement, options: WebGLContextAttributes = {}, define = ""): Promise<Renderer> {
  const gl = canvas.getContext("webgl2", { ...CONTEXT, ...options })
  if (!gl) throw new Error("WebGL 2 is not available")

  const { program, shaders } = startProgram(gl, VERTEX, define ? FRAGMENT.replace("\n", `\n#define ${define}\n`) : FRAGMENT)
  const parallel = gl.getExtension("KHR_parallel_shader_compile")
  if (parallel) while (!gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await nextFrame()
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(program) || "The scene did not compile")
  }
  coverScreen(gl, program)

  const at = (name: string) => gl.getUniformLocation(program, name)
  const scalars = SCALARS.map((name) => [name, at(name)] as const)
  const [res, t, ro, cam, shift, hush, light, trail] = ["res", "t", "ro", "cam", "shift", "hush", "light", "trail"].map(at)

  return {
    resize(width, height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
      gl.uniform2f(res, width, height)
    },
    draw(frame, time) {
      gl.uniform1f(t, time)
      for (const [name, location] of scalars) gl.uniform1f(location, frame[name])
      gl.uniform3fv(ro, frame.ro)
      gl.uniformMatrix3fv(cam, false, frame.cam)
      gl.uniform2fv(shift, frame.shift)
      gl.uniform4fv(hush, frame.hush)
      gl.uniform4fv(light, frame.light)
      gl.uniform4fv(trail, frame.trail)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    async drawn() {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (!sync) return
      gl.flush()
      const until = performance.now() + 2000
      do await nextFrame()
      while (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() < until)
      gl.deleteSync(sync)
    },
  }
}
