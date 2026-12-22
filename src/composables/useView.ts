import { computed, reactive, ref } from 'vue'
import { exportSize, fitFrame } from '../lib/view'
import type { Rect } from '../types'
import { useGradient } from './useGradient'

const PANEL_SPACE = 312

const viewport = reactive({ width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio })
window.addEventListener('resize', () => {
  viewport.width = window.innerWidth
  viewport.height = window.innerHeight
  viewport.dpr = window.devicePixelRatio
})

const uiVisible = ref(true)
const { exportSettings } = useGradient()

const target = computed(() => exportSize(exportSettings, viewport, viewport.dpr))
const isWindow = computed(() => exportSettings.format === 'window')
/** Exportrahmen in CSS-Pixeln */
const frame = computed<Rect>(() =>
  isWindow.value
    ? { x: 0, y: 0, width: viewport.width, height: viewport.height }
    : fitFrame(target.value, viewport, viewport.width > 700 ? PANEL_SPACE : 0, 40),
)

export function useView() {
  return { viewport, uiVisible, target, frame, isWindow }
}
