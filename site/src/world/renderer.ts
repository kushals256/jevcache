import type { Frame } from "./path"
import { FRAGMENT, VERTEX } from "./shader"

const SCALARS = ["k", "day", "beam", "fov", "flash", "veil", "busy", "lamp", "hold"] as const

export type Renderer = {
  /** Size of the drawing itself. The page scales it up with hard edges. */
  resize(width: number, height: number): void
  draw(frame: Frame, time: number): void
}

const nextFrame = () => new Promise((done) => requestAnimationFrame(done))

/**
 * Compiles off the main thread where the browser can. Rejects if WebGL 2 or the shader isn't available.
 * `define` switches on one of the #ifdef parts of the shader.
 */
export async function createRenderer(canvas: HTMLCanvasElement, options: WebGLContextAttributes = {}, define = ""): Promise<Renderer> {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", ...options })
  if (!gl) throw new Error("WebGL 2 is not available")

  const program = gl.createProgram()
  const fragment = define ? FRAGMENT.replace("\n", `\n#define ${define}\n`) : FRAGMENT
  const shaders = ([[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  gl.linkProgram(program)
  const parallel = gl.getExtension("KHR_parallel_shader_compile")
  if (parallel) while (!gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await nextFrame()
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(program) || "The scene did not compile")
  }
  gl.useProgram(program)

  // One triangle that covers the screen.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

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
  }
}
