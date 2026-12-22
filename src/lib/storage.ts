import type { ExportSettings, GradientDoc, GradientPoint } from '../types'
import { parseHex } from './color'
import { clamp, MAX_EXPORT, MAX_POINTS, MIN_EXPORT, RANGES } from './limits'
import { defaultDoc, defaultSettings, newId } from './palettes'
import { FORMATS } from './view'

const KEY = 'mesh-gradient'
const VERSION = 1

export interface Stored {
  doc: GradientDoc
  exportSettings: ExportSettings
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fallback
const ranged = (v: unknown, key: keyof typeof RANGES) => {
  const [min, max, fallback] = RANGES[key]
  return num(v, min, max, fallback)
}
const hex = (v: unknown) => (typeof v === 'string' ? parseHex(v) : null)

export function defaultExport(): ExportSettings {
  return { format: 'window', customWidth: 1600, customHeight: 900, type: 'png', quality: RANGES.quality[2] }
}

function readPoint(v: unknown): GradientPoint | null {
  if (!isObj(v)) return null
  const color = hex(v.color)
  if (!color || typeof v.x !== 'number' || typeof v.y !== 'number') return null
  return { id: newId(), x: num(v.x, -20, 20, 0), y: num(v.y, -20, 20, 0), color, radius: ranged(v.radius, 'radius') }
}

/** Prüft gespeicherte Daten; alles Ungültige fällt auf Standardwerte zurück. */
export function parseStored(raw: string | null): Stored {
  const fallback = { doc: defaultDoc(), exportSettings: defaultExport() }
  let data: unknown
  try {
    data = JSON.parse(raw ?? 'null')
  } catch {
    return fallback
  }
  if (!isObj(data) || data.version !== VERSION || !isObj(data.doc)) return fallback
  const { points, settings } = data.doc
  if (!Array.isArray(points) || !isObj(settings)) return fallback

  const base = defaultSettings()
  const e = isObj(data.exportSettings) ? data.exportSettings : {}
  const formats = ['window', 'custom', ...FORMATS.map((f) => f.value)]
  const px = (v: unknown, d: number) => Math.round(num(v, MIN_EXPORT, MAX_EXPORT, d))
  const baseExport = fallback.exportSettings
  return {
    doc: {
      points: points.map(readPoint).filter((p) => p !== null).slice(0, MAX_POINTS),
      settings: {
        background: hex(settings.background) ?? base.background,
        warp: ranged(settings.warp, 'warp'),
        warpScale: ranged(settings.warpScale, 'warpScale'),
        seed: num(settings.seed, 0, 1000, base.seed),
        noise: ranged(settings.noise, 'noise'),
        grainSize: ranged(settings.grainSize, 'grainSize'),
        grainColor: settings.grainColor === true,
        brightness: ranged(settings.brightness, 'brightness'),
        contrast: ranged(settings.contrast, 'contrast'),
        saturation: ranged(settings.saturation, 'saturation'),
      },
    },
    exportSettings: {
      format: typeof e.format === 'string' && formats.includes(e.format) ? e.format : baseExport.format,
      customWidth: px(e.customWidth, baseExport.customWidth),
      customHeight: px(e.customHeight, baseExport.customHeight),
      type: e.type === 'jpg' ? 'jpg' : 'png',
      quality: ranged(e.quality, 'quality'),
    },
  }
}

export function load(): Stored {
  try {
    return parseStored(localStorage.getItem(KEY))
  } catch {
    return parseStored(null) // Speicher gesperrt, z. B. im privaten Modus
  }
}

export function save(state: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...state }))
  } catch {
    // Ohne Speicher läuft das Tool weiter, nur ohne Wiederherstellung.
  }
}
