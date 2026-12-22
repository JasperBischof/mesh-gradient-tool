import { computed, reactive, ref, watch } from 'vue'
import { History } from '../lib/history'
import { clamp, MAX_POINTS, RANGES } from '../lib/limits'
import { newId, randomColor, randomPalette, randomPoints, type Palette } from '../lib/palettes'
import { load, save } from '../lib/storage'
import type { GradientDoc } from '../types'

const stored = load()
const doc = ref<GradientDoc>(stored.doc)
const exportSettings = reactive(stored.exportSettings)
const selectedId = ref<string | null>(null)
const selected = computed(() => doc.value.points.find((p) => p.id === selectedId.value) ?? null)

const history = new History<GradientDoc>(doc.value)
const canUndo = ref(false)
const canRedo = ref(false)

const message = ref('')
let messageTimer = 0
function notify(text: string) {
  message.value = text
  clearTimeout(messageTimer)
  messageTimer = window.setTimeout(() => (message.value = ''), 3500)
}

let saveTimer = 0
const saveNow = () => {
  clearTimeout(saveTimer)
  save({ doc: doc.value, exportSettings })
}
watch(
  [doc, exportSettings],
  () => {
    clearTimeout(saveTimer)
    saveTimer = window.setTimeout(saveNow, 250)
  },
  { deep: true },
)
window.addEventListener('pagehide', saveNow)

function syncHistory() {
  canUndo.value = history.canUndo
  canRedo.value = history.canRedo
}

/** Am Ende jeder Interaktion aufrufen: fasst alles seit dem letzten Aufruf zu einem Undo-Schritt zusammen. */
function commit() {
  history.commit(doc.value)
  syncHistory()
}

function travel(direction: 'undo' | 'redo') {
  commit()
  const state = history[direction]()
  if (state) doc.value = state
  syncHistory()
}

/** Setzt und wählt einen Punkt; ohne commit, weil er direkt weitergezogen werden kann. */
function addPoint(x: number, y: number): boolean {
  if (doc.value.points.length >= MAX_POINTS) {
    notify(`Mehr als ${MAX_POINTS} Punkte sind nicht möglich. Lösche zuerst einen.`)
    return false
  }
  const point = { id: newId(), x, y, color: randomColor(), radius: RANGES.radius[2] }
  doc.value.points.push(point)
  selectedId.value = point.id
  return true
}

function movePoint(id: string, x: number, y: number) {
  const point = doc.value.points.find((p) => p.id === id)
  if (!point) return
  point.x = clamp(x, -20, 20)
  point.y = clamp(y, -20, 20)
}

function removeSelected() {
  if (!selected.value) return
  doc.value.points = doc.value.points.filter((p) => p.id !== selectedId.value)
  selectedId.value = null
  commit()
}

function applyPalette(palette: Palette, aspect: number) {
  doc.value.settings.background = palette.background
  if (doc.value.points.length === 0) doc.value.points = randomPoints(aspect, palette.colors)
  else doc.value.points.forEach((p, i) => (p.color = palette.colors[i % palette.colors.length]!))
  commit()
}

function reseed() {
  doc.value.settings.seed = Math.round(Math.random() * 10_000) / 10
}

function randomize(aspect: number) {
  const palette = randomPalette()
  doc.value.settings.background = palette.background
  doc.value.points = randomPoints(aspect, palette.colors)
  reseed()
  selectedId.value = null
  commit()
}

export function useGradient() {
  return {
    doc,
    exportSettings,
    selectedId,
    selected,
    canUndo,
    canRedo,
    message,
    notify,
    commit,
    undo: () => travel('undo'),
    redo: () => travel('redo'),
    addPoint,
    movePoint,
    removeSelected,
    applyPalette,
    reseed,
    randomize,
  }
}
