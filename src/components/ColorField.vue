<script setup lang="ts">
import { parseHex } from '../lib/color'

defineProps<{ label: string }>()
const model = defineModel<string>({ required: true })
/** Feuert einmal am Ende der Interaktion. */
const emit = defineEmits<{ commit: [] }>()

function onText(e: Event) {
  const el = e.target as HTMLInputElement
  model.value = parseHex(el.value) ?? model.value
  el.value = model.value.toUpperCase()
  emit('commit')
}
</script>

<template>
  <div class="row">
    <span>{{ label }}</span>
    <input
      type="color"
      :value="model"
      :aria-label="`${label} wählen`"
      @input="model = ($event.target as HTMLInputElement).value"
      @change="emit('commit')"
    />
    <input type="text" :value="model.toUpperCase()" :aria-label="`${label} als Hex-Wert`" spellcheck="false" @change="onText" />
  </div>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 84px 36px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}
</style>
