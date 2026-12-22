<script setup lang="ts">
import { computed } from 'vue'
import { useGradient } from '../composables/useGradient'
import { useView } from '../composables/useView'
import { clamp, RANGES } from '../lib/limits'
import { docToScreen, screenToDoc } from '../lib/view'

const { doc, selected, selectedId, addPoint, movePoint, commit } = useGradient()
const { frame } = useView()

const handles = computed(() => doc.value.points.map((p) => ({ ...p, pos: docToScreen(p.x, p.y, frame.value) })))
const ring = computed(() => {
  const p = selected.value
  return p && { ...docToScreen(p.x, p.y, frame.value), r: (p.radius / 100) * frame.value.height }
})

/** Abstand zwischen Zeiger und Punktmitte, damit der Punkt beim Greifen nicht springt. */
let drag: { mode: 'move' | 'radius'; pointerId: number; dx: number; dy: number } | null = null

function onDown(e: PointerEvent) {
  if (e.button !== 0 || drag) return
  const target = e.target as Element
  const id = target.closest<HTMLElement>('[data-point]')?.dataset.point
  const at = screenToDoc(e.clientX, e.clientY, frame.value)

  if (id) {
    selectedId.value = id
  } else if (target.closest('[data-ring]') && ring.value) {
    const distance = Math.hypot(e.clientX - ring.value.x, e.clientY - ring.value.y)
    drag = { mode: 'radius', pointerId: e.pointerId, dx: ring.value.r - distance, dy: 0 }
  } else if (!addPoint(at.x, at.y)) {
    return
  }
  const p = selected.value!
  drag ??= { mode: 'move', pointerId: e.pointerId, dx: p.x - at.x, dy: p.y - at.y }
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
}

function onMove(e: PointerEvent) {
  const p = selected.value
  if (!drag || e.pointerId !== drag.pointerId || !p) return
  if (drag.mode === 'move') {
    const at = screenToDoc(e.clientX, e.clientY, frame.value)
    movePoint(p.id, at.x + drag.dx, at.y + drag.dy)
  } else {
    const center = docToScreen(p.x, p.y, frame.value)
    const r = Math.hypot(e.clientX - center.x, e.clientY - center.y) + drag.dx
    p.radius = clamp(Math.round((r / frame.value.height) * 100), RANGES.radius[0], RANGES.radius[1])
  }
}

function onEnd(e: PointerEvent) {
  if (!drag || e.pointerId !== drag.pointerId) return
  drag = null
  commit()
}
</script>

<template>
  <div
    class="stage"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onEnd"
    @pointercancel="onEnd"
    @lostpointercapture="onEnd"
  >
    <svg v-if="ring" aria-hidden="true">
      <circle class="shadow" :cx="ring.x" :cy="ring.y" :r="ring.r" />
      <circle class="line" :cx="ring.x" :cy="ring.y" :r="ring.r" />
      <circle class="hit" data-ring :cx="ring.x" :cy="ring.y" :r="ring.r" />
    </svg>
    <button
      v-for="(p, i) in handles"
      :key="p.id"
      type="button"
      :data-point="p.id"
      :class="{ active: p.id === selectedId }"
      :aria-label="`Punkt ${i + 1}, ${p.color}`"
      :aria-pressed="p.id === selectedId"
      :style="{ left: `${p.pos.x}px`, top: `${p.pos.y}px`, '--c': p.color }"
      @focus="selectedId = p.id"
    />
    <p v-if="!handles.length">Klicke irgendwo, um den ersten Farbpunkt zu setzen.</p>
  </div>
</template>

<style scoped>
.stage {
  position: fixed;
  inset: 0;
  overflow: hidden;
  cursor: crosshair;
  touch-action: none;
}
svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
circle {
  fill: none;
}
.shadow {
  stroke: rgb(0 0 0 / 0.25);
  stroke-width: 3;
}
.line {
  stroke: #fff;
  stroke-width: 1.5;
}
.hit {
  stroke: transparent;
  stroke-width: 16;
  pointer-events: stroke;
  cursor: ew-resize;
}
button {
  position: absolute;
  width: 32px;
  height: 32px;
  margin: -16px 0 0 -16px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  cursor: grab;
}
button:active {
  cursor: grabbing;
}
button::before {
  content: '';
  position: absolute;
  inset: 7px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: var(--c);
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.2), 0 1px 4px rgb(0 0 0 / 0.35);
}
button.active::before {
  inset: 3px;
  border-width: 3px;
}
button:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 0;
}
p {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  margin: 0;
  padding: 10px 14px;
  border-radius: 8px;
  background: var(--surface);
  pointer-events: none;
}
</style>
