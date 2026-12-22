import type { ExportSettings, Rect, Size } from '../types'

export const FORMATS = [
  { value: '1920x1080', label: 'Full HD' },
  { value: '2560x1440', label: 'WQHD' },
  { value: '3840x2160', label: '4K' },
  { value: '1080x1920', label: 'Mobil' },
  { value: '1200x630', label: 'Social / OG' },
]

/** Zielgröße des Exports in Pixeln. */
export function exportSize(e: ExportSettings, viewport: Size, dpr: number): Size {
  if (e.format === 'window') {
    return { width: Math.round(viewport.width * dpr), height: Math.round(viewport.height * dpr) }
  }
  if (e.format === 'custom') return { width: e.customWidth, height: e.customHeight }
  const [width = 1920, height = 1080] = e.format.split('x').map(Number)
  return { width, height }
}

/** Verkleinert proportional, falls eine Seite das Limit überschreitet. */
export function limitSize(size: Size, max: number): Size {
  const k = Math.min(1, max / Math.max(size.width, size.height))
  return {
    width: Math.max(1, Math.round(size.width * k)),
    height: Math.max(1, Math.round(size.height * k)),
  }
}

/** Passt den Exportrahmen in den freien Bereich links vom Panel ein. */
export function fitFrame(target: Size, viewport: Size, reservedRight: number, padding: number): Rect {
  const w = Math.max(1, viewport.width - reservedRight - 2 * padding)
  const h = Math.max(1, viewport.height - 2 * padding)
  const k = Math.min(w / target.width, h / target.height)
  const width = target.width * k
  const height = target.height * k
  return { x: padding + (w - width) / 2, y: padding + (h - height) / 2, width, height }
}

export function screenToDoc(px: number, py: number, frame: Rect) {
  return {
    x: (px - frame.x - frame.width / 2) / frame.height,
    y: (py - frame.y - frame.height / 2) / frame.height,
  }
}

export function docToScreen(x: number, y: number, frame: Rect) {
  return {
    x: frame.x + frame.width / 2 + x * frame.height,
    y: frame.y + frame.height / 2 + y * frame.height,
  }
}
