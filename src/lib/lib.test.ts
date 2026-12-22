import { describe, expect, it } from 'vitest'
import { hexToOklab, oklabToHex, parseHex } from './color'
import { History } from './history'
import { MAX_POINTS } from './limits'
import { defaultDoc } from './palettes'
import { defaultExport, parseStored } from './storage'
import { docToScreen, exportSize, fitFrame, limitSize, screenToDoc } from './view'

describe('Farben', () => {
  it('liest Hex-Schreibweisen', () => {
    expect(parseHex(' #ABC ')).toBe('#aabbcc')
    expect(parseHex('12ef90')).toBe('#12ef90')
    expect(parseHex('#12')).toBeNull()
    expect(parseHex('zzzzzz')).toBeNull()
  })
  it('rechnet verlustfrei nach OKLab und zurück', () => {
    for (const c of ['#000000', '#ffffff', '#ff7a59', '#0b7a8c', '#00ff00']) expect(oklabToHex(hexToOklab(c))).toBe(c)
  })
})

describe('Ansicht', () => {
  const viewport = { width: 1400, height: 900 }
  it('rechnet Koordinaten hin und zurück', () => {
    const frame = fitFrame({ width: 1080, height: 1920 }, viewport, 312, 40)
    const s = docToScreen(0.3, -0.2, frame)
    const d = screenToDoc(s.x, s.y, frame)
    expect(d.x).toBeCloseTo(0.3)
    expect(d.y).toBeCloseTo(-0.2)
  })
  it('passt den Rahmen neben das Panel und behält das Seitenverhältnis', () => {
    const f = fitFrame({ width: 3840, height: 2160 }, viewport, 312, 40)
    expect(f.width / f.height).toBeCloseTo(16 / 9)
    expect(f.x).toBeGreaterThanOrEqual(40)
    expect(f.x + f.width).toBeLessThanOrEqual(1400 - 312 - 40 + 0.001)
  })
  it('bestimmt und begrenzt die Exportgröße', () => {
    const e = defaultExport()
    expect(exportSize(e, viewport, 2)).toEqual({ width: 2800, height: 1800 })
    expect(exportSize({ ...e, format: '1080x1920' }, viewport, 2)).toEqual({ width: 1080, height: 1920 })
    expect(limitSize({ width: 8000, height: 4000 }, 4000)).toEqual({ width: 4000, height: 2000 })
  })
})

describe('History', () => {
  it('fasst Änderungen bis zum commit zu einem Schritt zusammen', () => {
    const state = { v: 0 }
    const h = new History(state)
    for (let i = 1; i <= 50; i++) state.v = i
    h.commit(state)
    expect(h.undo()).toEqual({ v: 0 })
    expect(h.canUndo).toBe(false)
    expect(h.redo()).toEqual({ v: 50 })
  })
  it('ignoriert leere commits und verwirft Redo nach neuer Änderung', () => {
    const h = new History({ v: 0 })
    expect(h.commit({ v: 0 })).toBe(false)
    h.commit({ v: 1 })
    h.undo()
    h.commit({ v: 2 })
    expect(h.canRedo).toBe(false)
  })
})

describe('Gespeicherter Stand', () => {
  const wrap = (doc: unknown, version = 1) => JSON.stringify({ version, doc })
  it('nutzt den Startzustand bei defekten Daten', () => {
    const count = defaultDoc().points.length
    for (const raw of [null, '{kaputt', '[]', wrap(null), wrap({ points: 3 }), wrap({ points: [], settings: {} }, 99)]) {
      expect(parseStored(raw).doc.points).toHaveLength(count)
    }
  })
  it('behält gültige Werte und begrenzt ungültige', () => {
    const point = { x: 0.1, y: 0.2, color: '#ff0000', radius: 9999 }
    const { doc } = parseStored(
      wrap({ points: [point, { x: 'a' }, ...Array(40).fill(point)], settings: { noise: -5, background: 'rot' } }),
    )
    expect(doc.points).toHaveLength(MAX_POINTS)
    expect(doc.points[0]).toMatchObject({ x: 0.1, y: 0.2, color: '#ff0000', radius: 200 })
    expect(doc.settings.noise).toBe(0)
    expect(doc.settings.background).toMatch(/^#/)
  })
  it('behält eine bewusst leere Fläche', () => {
    expect(parseStored(wrap({ points: [], settings: {} })).doc.points).toHaveLength(0)
  })
})
