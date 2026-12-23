/** Used by the page and by the worker that prepares the scene for it, so both build exactly the same thing. */
export const CONTEXT: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" }

export function startProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  gl.linkProgram(program)
  return { program, shaders }
}

/** Call once the program has linked. Leaves one triangle, big enough to cover the screen, ready to draw. */
export function coverScreen(gl: WebGL2RenderingContext, program: WebGLProgram) {
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
}
