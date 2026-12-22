import type { GradientDoc, GradientPoint, Settings } from '../types'
import { oklchToHex } from './color'
import { RANGES } from './limits'

export interface Palette {
  name: string
  background: string
  colors: string[]
}

export const PALETTES: Palette[] = [
  { name: 'Abendrot', background: '#f3b7a3', colors: ['#ff7a59', '#ffc27a', '#d1498b', '#5b3fa8', '#ff9e9e'] },
  { name: 'Lagune', background: '#9fd8d6', colors: ['#0b7a8c', '#4cc9b0', '#d8f3dc', '#1d4e89', '#7bdff2'] },
  { name: 'Nordlicht', background: '#0d1b2a', colors: ['#1fce9b', '#3a86c8', '#6a4fd8', '#0b3b4f', '#a6f0c6'] },
  { name: 'Pfirsich', background: '#fff0e5', colors: ['#ffc9b0', '#ffe1c4', '#f7a6a0', '#fbd3e0', '#ffdf9e'] },
  { name: 'Mitternacht', background: '#0a0b1e', colors: ['#2a2f8f', '#5b2a86', '#0f4c81', '#b13e8a', '#14163a'] },
  { name: 'Wiese', background: '#dfeec2', colors: ['#7fb069', '#e6d85c', '#2f7d5b', '#b8dbd0', '#f6f0c0'] },
  { name: 'Neon', background: '#3d0fd6', colors: ['#ff2e93', '#ff9a00', '#00d1ff', '#8a2be2', '#ff5e62'] },
  { name: 'Nebel', background: '#dfe3ea', colors: ['#b9c4d6', '#f4f1ee', '#9aa8bf', '#d9cfdc', '#c4d7d9'] },
]

export const newId = () => Math.random().toString(36).slice(2, 10)

const between = (min: number, max: number) => min + Math.random() * (max - min)

export const randomColor = () => oklchToHex(between(0.6, 0.85), between(0.1, 0.19), between(0, 360))

export function defaultSettings(): Settings {
  return {
    background: '#f3b7a3',
    warp: RANGES.warp[2],
    warpScale: RANGES.warpScale[2],
    seed: 7,
    noise: RANGES.noise[2],
    grainSize: RANGES.grainSize[2],
    grainColor: false,
    brightness: 0,
    contrast: 0,
    saturation: 0,
  }
}

export function defaultDoc(): GradientDoc {
  const p = (x: number, y: number, color: string, radius: number): GradientPoint => ({ id: newId(), x, y, color, radius })
  return {
    points: [
      p(-0.6, -0.3, '#ff7a59', 60),
      p(0.1, -0.38, '#ffc27a', 50),
      p(-0.45, 0.32, '#5b3fa8', 65),
      p(0.12, 0.26, '#d1498b', 50),
      p(0.38, -0.06, '#ff9e9e', 45),
    ],
    settings: defaultSettings(),
  }
}

/** Zufällige Punkte, je einer pro Rasterzelle, damit sie sich nicht häufen. */
export function randomPoints(aspect: number, colors: string[]): GradientPoint[] {
  const cols = aspect >= 1 ? 3 : 2
  const rows = aspect >= 1 ? 2 : 3
  return Array.from({ length: cols * rows }, (_, i) => ({
    id: newId(),
    x: (((i % cols) + between(0.15, 0.85)) / cols - 0.5) * aspect,
    y: (Math.floor(i / cols) + between(0.15, 0.85)) / rows - 0.5,
    color: colors[i % colors.length]!,
    radius: Math.round(between(35, 75)),
  }))
}

/** Harmonische Farben: ein Farbton-Bereich plus ein Akzent. */
export function randomPalette(): Omit<Palette, 'name'> {
  const hue = between(0, 360)
  const spread = between(25, 60)
  const base = between(0.55, 0.8)
  const colors = [0, 1, 2, 3].map((i) =>
    oklchToHex(base + between(-0.15, 0.13), between(0.08, 0.19), hue + (i - 1.5) * spread),
  )
  colors.push(oklchToHex(between(0.7, 0.88), between(0.1, 0.17), hue + 180 + between(-30, 30)))
  return { background: oklchToHex(base, between(0.04, 0.12), hue), colors }
}
