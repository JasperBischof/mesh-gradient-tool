/** Position in Dokumentkoordinaten: Ursprung = Rahmenmitte, 1 = Rahmenhöhe, y zeigt nach unten. */
export interface GradientPoint {
  id: string
  x: number
  y: number
  color: string
  /** Prozent der Rahmenhöhe */
  radius: number
}

export interface Settings {
  background: string
  warp: number
  warpScale: number
  seed: number
  noise: number
  grainSize: number
  grainColor: boolean
  brightness: number
  contrast: number
  saturation: number
}

export interface GradientDoc {
  points: GradientPoint[]
  settings: Settings
}

export type FileType = 'png' | 'jpg'

export interface ExportSettings {
  /** 'window', 'custom' oder 'BREITExHÖHE' */
  format: string
  customWidth: number
  customHeight: number
  type: FileType
  quality: number
}

export interface Size {
  width: number
  height: number
}

export interface Rect extends Size {
  x: number
  y: number
}
