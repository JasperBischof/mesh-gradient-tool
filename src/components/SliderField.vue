<script setup lang="ts">
import { computed, useId } from 'vue'
import { clamp } from '../lib/limits'

const props = defineProps<{ label: string; range: readonly [number, number, number] }>()
const model = defineModel<number>({ required: true })
/** Feuert einmal am Ende der Interaktion. */
const emit = defineEmits<{ commit: [] }>()

const id = useId()
const span = computed(() => props.range[1] - props.range[0])
const percent = (v: number) => `${((v - props.range[0]) / span.value) * 100}%`
// Regler mit negativem Bereich füllen sich von der Null aus.
const fill = computed(() => {
  const origin = clamp(0, props.range[0], props.range[1])
  return { '--from': percent(Math.min(origin, model.value)), '--to': percent(Math.max(origin, model.value)) }
})

function onNumber(e: Event) {
  const el = e.target as HTMLInputElement
  if (el.value !== '' && Number.isFinite(el.valueAsNumber)) {
    model.value = clamp(Math.round(el.valueAsNumber), props.range[0], props.range[1])
  }
  el.value = String(model.value)
  emit('commit')
}

function reset() {
  model.value = props.range[2]
  emit('commit')
}
</script>

<template>
  <div class="row">
    <label :for="id" title="Doppelklick setzt zurück" @dblclick="reset">{{ label }}</label>
    <input
      :id="id"
      type="range"
      :min="range[0]"
      :max="range[1]"
      :value="model"
      :style="fill"
      title="Doppelklick setzt zurück"
      @input="model = ($event.target as HTMLInputElement).valueAsNumber"
      @change="emit('commit')"
      @dblclick="reset"
    />
    <input
      type="number"
      :min="range[0]"
      :max="range[1]"
      :value="model"
      :aria-label="`${label}, Wert`"
      @change="onNumber"
    />
  </div>
</template>

<style scoped>
.row {
  display: grid;
  grid-template-columns: 84px minmax(0, 1fr) 44px;
  align-items: center;
  gap: 8px;
}
label {
  user-select: none;
}
input[type='number'] {
  padding-inline: 4px;
  text-align: right;
}
</style>
