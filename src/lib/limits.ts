export const MAX_POINTS = 24
export const MIN_EXPORT = 16
export const MAX_EXPORT = 8192

/** [Minimum, Maximum, Standard] je Regler */
export const RANGES = {
  radius: [5, 200, 50],
  warp: [0, 100, 25],
  warpScale: [0, 100, 30],
  noise: [0, 100, 12],
  grainSize: [1, 8, 1],
  brightness: [-100, 100, 0],
  contrast: [-100, 100, 0],
  saturation: [-100, 100, 0],
  quality: [10, 100, 92],
} as const satisfies Record<string, readonly [number, number, number]>

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
