<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import ExportFrame from './components/ExportFrame.vue'
import GradientCanvas from './components/GradientCanvas.vue'
import PointHandles from './components/PointHandles.vue'
import SidePanel from './components/SidePanel.vue'
import { useGradient } from './composables/useGradient'
import { useView } from './composables/useView'

const { selected, selectedId, message, notify, commit, undo, redo, movePoint, removeSelected } = useGradient()
const { uiVisible, isWindow } = useView()

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** Regler und Farbfelder tippen keinen Text, dort bleiben die Kurzbefehle aktiv. */
function isTyping(target: EventTarget | null) {
  if (target instanceof HTMLInputElement) return ['text', 'number'].includes(target.type)
  return target instanceof HTMLSelectElement
}

function toggleUi() {
  uiVisible.value = !uiVisible.value
  if (!uiVisible.value) notify('Klick oder Taste H blendet die Oberfläche wieder ein.')
}

function onKeydown(e: KeyboardEvent) {
  if (isTyping(e.target)) return
  const key = e.key.toLowerCase()

  if (e.metaKey || e.ctrlKey) {
    if (key === 'z') {
      e.preventDefault()
      if (e.shiftKey) redo()
      else undo()
    } else if (key === 'y') {
      e.preventDefault()
      redo()
    }
    return
  }
  if (e.altKey) return
  if (key === 'h' && !e.repeat) return toggleUi()
  if (!uiVisible.value) return
  if (key === 'escape') selectedId.value = null
  if (key === 'delete' || key === 'backspace') removeSelected()

  const arrow = ARROWS[e.key]
  const onRange = e.target instanceof HTMLInputElement && e.target.type === 'range'
  if (arrow && selected.value && !onRange) {
    e.preventDefault()
    const step = e.shiftKey ? 0.05 : 0.005
    movePoint(selected.value.id, selected.value.x + arrow[0] * step, selected.value.y + arrow[1] * step)
  }
}

// Gedrückt gehaltene Pfeiltasten ergeben so nur einen Undo-Schritt.
function onKeyup(e: KeyboardEvent) {
  if (e.key in ARROWS && !isTyping(e.target)) commit()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('keyup', onKeyup)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('keyup', onKeyup)
})
</script>

<template>
  <GradientCanvas />
  <ExportFrame v-if="!isWindow" />
  <PointHandles v-if="uiVisible" />
  <div v-else class="restore" @click="toggleUi" />
  <SidePanel v-show="uiVisible" @hide="toggleUi" />
  <div class="toast" role="status">
    <span v-if="message">{{ message }}</span>
  </div>
</template>
