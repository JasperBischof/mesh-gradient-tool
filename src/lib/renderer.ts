import type { GradientDoc, Rect, Size } from '../types'
import { hexToOklab } from './color'
import { MAX_EXPORT, MAX_POINTS } from './limits'
import { FRAGMENT, VERTEX } from './shaders'

export class Renderer {
  private readonly gl: WebGL2RenderingContext
  private program!: WebGLProgram
  private locations = new Map<string, WebGLUniformLocation | null>()

  constructor(
    private readonly canvas: HTMLCanvasElement,
    options: WebGLContextAttributes = {},
  ) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, ...options })
    if (!gl) throw new Error('WebGL2 ist nicht verfügbar.')
    this.gl = gl
    this.init()
  }

  /** Größte Kantenlänge, die diese GPU zeichnen kann. */
  get maxSize(): number {
    const { gl } = this
    const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | null
    return Math.min(
      MAX_EXPORT,
      (gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number | null) ?? MAX_EXPORT,
      viewport?.[0] ?? MAX_EXPORT,
      viewport?.[1] ?? MAX_EXPORT,
    )
  }

  /** Baut das Programm auf; auch nach einem Kontextverlust nötig. */
  init() {
    const { gl } = this
    const program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type)
      if (!shader) throw new Error('WebGL-Kontext verloren.')
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(`Shader-Fehler: ${gl.getShaderInfoLog(shader)}`)
      }
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Shader-Fehler: ${gl.getProgramInfoLog(program)}`)
    }
    this.program = program
    this.locations.clear()
  }

  private loc(name: string) {
    if (!this.locations.has(name)) this.locations.set(name, this.gl.getUniformLocation(this.program, name))
    return this.locations.get(name)!
  }

  /** Größe und Rahmen in echten Pixeln. */
  render(doc: GradientDoc, size: Size, frame: Rect) {
    const { gl, canvas } = this
    if (gl.isContextLost()) return
    if (canvas.width !== size.width) canvas.width = size.width
    if (canvas.height !== size.height) canvas.height = size.height

    const points = doc.points.slice(0, MAX_POINTS)
    const pos = new Float32Array(MAX_POINTS * 2)
    const color = new Float32Array(MAX_POINTS * 4)
    points.forEach((p, i) => {
      pos.set([p.x, p.y], i * 2)
      color.set([...hexToOklab(p.color), p.radius / 100], i * 4)
    })

    const s = doc.settings
    gl.viewport(0, 0, size.width, size.height)
    gl.useProgram(this.program)
    gl.uniform1f(this.loc('uHeight'), size.height)
    gl.uniform4f(this.loc('uFrame'), Math.round(frame.x), Math.round(frame.y), frame.width, frame.height)
    gl.uniform1i(this.loc('uCount'), points.length)
    gl.uniform2fv(this.loc('uPos'), pos)
    gl.uniform4fv(this.loc('uColor'), color)
    gl.uniform3fv(this.loc('uBackground'), hexToOklab(s.background))
    gl.uniform1f(this.loc('uWarp'), (s.warp / 100) * 0.6)
    gl.uniform1f(this.loc('uWarpScale'), 0.4 + (s.warpScale / 100) * 3.6)
    gl.uniform1f(this.loc('uSeed'), s.seed)
    gl.uniform1f(this.loc('uNoise'), s.noise / 100)
    // Bezug: 1080 Pixel Bildhöhe. Ganze Pixel, sonst entsteht ein sichtbares Raster.
    gl.uniform1f(this.loc('uGrain'), Math.max(1, Math.round((s.grainSize * frame.height) / 1080)))
    gl.uniform1i(this.loc('uGrainColor'), s.grainColor ? 1 : 0)
    gl.uniform3f(this.loc('uAdjust'), s.brightness / 100, s.contrast / 100, s.saturation / 100)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
