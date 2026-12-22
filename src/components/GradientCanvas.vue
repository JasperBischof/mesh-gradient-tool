<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useGradient } from '../composables/useGradient'
import { useView } from '../composables/useView'
import { Renderer } from '../lib/renderer'

const { doc } = useGradient()
const { viewport, frame } = useView()

const canvas = useTemplateRef('canvas')
const error = ref('')
let renderer: Renderer | null = null
let raf = 0

function draw() {
  raf = 0
  const dpr = Math.min(2, viewport.dpr)
  const f = frame.value
  renderer?.render(
    doc.value,
    { width: Math.round(viewport.width * dpr), height: Math.round(viewport.height * dpr) },
    { x: f.x * dpr, y: f.y * dpr, width: f.width * dpr, height: f.height * dpr },
  )
}

function schedule() {
  if (!raf) raf = requestAnimationFrame(draw)
}

function onLost(e: Event) {
  e.preventDefault() // erlaubt dem Browser, den Kontext wiederherzustellen
}

function onRestored() {
  renderer?.init()
  schedule()
}

onMounted(() => {
  try {
    renderer = new Renderer(canvas.value!)
    draw()
  } catch (e) {
    console.error(e)
    error.value = 'Dieses Tool braucht WebGL2. Aktiviere die Hardwarebeschleunigung oder nutze einen aktuellen Browser.'
  }
})
watch([doc, viewport, frame], schedule, { deep: true })
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<template>
  <canvas ref="canvas" @webglcontextlost="onLost" @webglcontextrestored="onRestored" />
  <p v-if="error" class="error" role="alert">{{ error }}</p>
</template>

<style scoped>
canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
}
.error {
  position: fixed;
  inset: 0;
  display: grid;
  place-content: center;
  margin: 0;
  padding: 32px 336px 32px 32px;
  text-align: center;
  font-size: 15px;
  background: var(--surface);
}
</style>
