import type { FileType, GradientDoc, Size } from '../types'
import { Renderer } from './renderer'
import { limitSize } from './view'

const MIME: Record<FileType, string> = { png: 'image/png', jpg: 'image/jpeg' }

/** Zeichnet das Dokument in voller Größe auf eine eigene Canvas. */
export async function renderToBlob(
  doc: GradientDoc,
  target: Size,
  type: FileType,
  quality: number,
): Promise<{ blob: Blob; size: Size }> {
  const canvas = document.createElement('canvas')
  const renderer = new Renderer(canvas, { preserveDrawingBuffer: true })
  try {
    const size = limitSize(target, renderer.maxSize)
    renderer.render(doc, size, { x: 0, y: 0, ...size })
    const gl = canvas.getContext('webgl2')!
    // Bei zu wenig Speicher liefert der Browser still eine kleinere Fläche.
    if (gl.isContextLost() || gl.drawingBufferWidth !== size.width || gl.drawingBufferHeight !== size.height) {
      throw new Error('Diese Größe ist für die Grafikkarte zu groß. Wähle ein kleineres Format.')
    }
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, MIME[type], quality / 100))
    if (!blob || blob.type !== MIME[type]) throw new Error('Das Bild konnte nicht erzeugt werden.')
    return { blob, size }
  } finally {
    renderer.dispose()
  }
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
