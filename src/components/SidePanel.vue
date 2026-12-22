<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGradient } from '../composables/useGradient'
import { useView } from '../composables/useView'
import { download, renderToBlob } from '../lib/export'
import { clamp, MAX_EXPORT, MAX_POINTS, MIN_EXPORT, RANGES } from '../lib/limits'
import { PALETTES } from '../lib/palettes'
import { FORMATS } from '../lib/view'
import ColorField from './ColorField.vue'
import SliderField from './SliderField.vue'

defineEmits<{ hide: [] }>()

const g = useGradient()
const { doc, exportSettings, selected, selectedId, canUndo, canRedo, commit } = g
const { frame, target } = useView()

const settings = computed(() => doc.value.settings)
const aspect = computed(() => frame.value.width / frame.value.height)
const exporting = ref(false)

function setCustom(key: 'customWidth' | 'customHeight', e: Event) {
  const el = e.target as HTMLInputElement
  if (el.value !== '' && Number.isFinite(el.valueAsNumber)) {
    exportSettings[key] = clamp(Math.round(el.valueAsNumber), MIN_EXPORT, MAX_EXPORT)
  }
  el.value = String(exportSettings[key])
}

async function onExport() {
  if (exporting.value) return
  exporting.value = true
  try {
    const { type, quality } = exportSettings
    const { blob, size } = await renderToBlob(doc.value, target.value, type, quality)
    download(blob, `mesh-gradient-${size.width}x${size.height}.${type}`)
    g.notify(`Bild mit ${size.width} × ${size.height} Pixeln exportiert.`)
  } catch (e) {
    console.error(e)
    g.notify(e instanceof Error ? e.message : 'Der Export ist fehlgeschlagen.')
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <aside aria-label="Einstellungen">
    <header>
      <button type="button" class="icon" :disabled="!canUndo" title="Rückgängig (⌘/Strg Z)" aria-label="Rückgängig" @click="g.undo">
        <svg viewBox="0 0 16 16"><path d="M6 3 2.5 6.5 6 10M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7" /></svg>
      </button>
      <button type="button" class="icon" :disabled="!canRedo" title="Wiederholen (⌘/Strg ⇧ Z)" aria-label="Wiederholen" @click="g.redo">
        <svg viewBox="0 0 16 16"><path d="M10 3l3.5 3.5L10 10M13 6.5H6.5a3.5 3.5 0 0 0 0 7H9" /></svg>
      </button>
      <button type="button" class="icon" title="Oberfläche ausblenden (H)" aria-label="Oberfläche ausblenden" @click="$emit('hide')">
        <svg viewBox="0 0 16 16"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" /><circle cx="8" cy="8" r="2" /></svg>
      </button>
      <button type="button" class="random" @click="g.randomize(aspect)">Zufall</button>
    </header>

    <div class="scroll">
      <section>
        <h2>Punkte <small>{{ doc.points.length }} von {{ MAX_POINTS }}</small></h2>
        <div v-if="doc.points.length" class="chips">
          <button
            v-for="(p, i) in doc.points"
            :key="p.id"
            type="button"
            class="chip"
            :class="{ active: p.id === selectedId }"
            :style="{ '--c': p.color }"
            :aria-label="`Punkt ${i + 1} auswählen, ${p.color}`"
            :aria-pressed="p.id === selectedId"
            @click="selectedId = p.id"
          />
        </div>
        <template v-if="selected">
          <ColorField v-model="selected.color" label="Farbe" @commit="commit" />
          <SliderField v-model="selected.radius" label="Radius" :range="RANGES.radius" @commit="commit" />
          <button type="button" @click="g.removeSelected">Punkt löschen</button>
        </template>
        <p v-else>Klicke auf die Fläche, um einen Punkt zu setzen, oder wähle einen aus.</p>
      </section>

      <section>
        <h2>Farben</h2>
        <ColorField v-model="settings.background" label="Hintergrund" @commit="commit" />
        <div class="palettes">
          <button
            v-for="p in PALETTES"
            :key="p.name"
            type="button"
            class="palette"
            :title="p.name"
            :aria-label="`Palette ${p.name}`"
            @click="g.applyPalette(p, aspect)"
          >
            <i v-for="c in p.colors" :key="c" :style="{ background: c }" />
          </button>
        </div>
      </section>

      <section>
        <h2>Verzerrung</h2>
        <SliderField v-model="settings.warp" label="Stärke" :range="RANGES.warp" @commit="commit" />
        <SliderField v-model="settings.warpScale" label="Skalierung" :range="RANGES.warpScale" @commit="commit" />
        <button type="button" :disabled="settings.warp === 0" @click="(g.reseed(), commit())">Neue Form</button>
      </section>

      <section>
        <h2>Noise</h2>
        <SliderField v-model="settings.noise" label="Stärke" :range="RANGES.noise" @commit="commit" />
        <SliderField v-model="settings.grainSize" label="Korngröße" :range="RANGES.grainSize" @commit="commit" />
        <label class="check">
          <input v-model="settings.grainColor" type="checkbox" @change="commit" />
          Farbiges Korn
        </label>
      </section>

      <section>
        <h2>Farbkorrektur</h2>
        <SliderField v-model="settings.brightness" label="Helligkeit" :range="RANGES.brightness" @commit="commit" />
        <SliderField v-model="settings.contrast" label="Kontrast" :range="RANGES.contrast" @commit="commit" />
        <SliderField v-model="settings.saturation" label="Sättigung" :range="RANGES.saturation" @commit="commit" />
      </section>
    </div>

    <footer>
      <select v-model="exportSettings.format" aria-label="Exportformat">
        <option value="window">Fenstergröße</option>
        <option v-for="f in FORMATS" :key="f.value" :value="f.value">{{ f.label }} · {{ f.value.replace('x', ' × ') }}</option>
        <option value="custom">Eigene Größe</option>
      </select>
      <div v-if="exportSettings.format === 'custom'" class="size">
        <input type="number" :min="MIN_EXPORT" :max="MAX_EXPORT" :value="exportSettings.customWidth" aria-label="Breite in Pixeln" @change="setCustom('customWidth', $event)" />
        <span aria-hidden="true">×</span>
        <input type="number" :min="MIN_EXPORT" :max="MAX_EXPORT" :value="exportSettings.customHeight" aria-label="Höhe in Pixeln" @change="setCustom('customHeight', $event)" />
      </div>
      <div class="segmented" role="radiogroup" aria-label="Dateityp">
        <label v-for="t in (['png', 'jpg'] as const)" :key="t">
          <input v-model="exportSettings.type" type="radio" name="type" :value="t" />
          <span>{{ t.toUpperCase() }}</span>
        </label>
      </div>
      <SliderField v-if="exportSettings.type === 'jpg'" v-model="exportSettings.quality" label="Qualität" :range="RANGES.quality" />
      <button type="button" class="primary" :disabled="exporting" @click="onExport">
        {{ exporting ? 'Wird exportiert …' : `${exportSettings.type.toUpperCase()} exportieren` }}
      </button>
    </footer>
  </aside>
</template>

<style scoped>
aside {
  position: fixed;
  top: 16px;
  right: 16px;
  display: flex;
  flex-direction: column;
  width: min(280px, calc(100vw - 32px));
  max-height: calc(100% - 32px);
  border-radius: 12px;
  background: var(--surface);
  box-shadow: 0 0 0 1px var(--edge), 0 12px 32px rgb(0 0 0 / 0.18);
}
header {
  display: flex;
  gap: 4px;
  padding: 8px;
  border-bottom: 1px solid var(--line);
}
.random {
  margin-left: auto;
}
.icon {
  width: 28px;
  padding: 0;
  background: none;
}
.icon:hover:not(:disabled) {
  background: var(--field);
}
.icon svg {
  display: block;
  width: 16px;
  margin: auto;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
section,
footer {
  display: grid;
  gap: 8px;
  padding: 12px;
}
section + section,
footer {
  border-top: 1px solid var(--line);
}
h2 {
  display: flex;
  justify-content: space-between;
  margin: 0 0 2px;
  font-size: 12px;
  font-weight: 600;
}
small,
p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  font-weight: 400;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.chip {
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 50%;
  background: var(--c);
  box-shadow: inset 0 0 0 1px var(--edge);
}
.chip.active {
  outline: 2px solid var(--ink);
  outline-offset: 1px;
}
.palettes {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.palette {
  display: flex;
  height: 28px;
  padding: 0;
  overflow: hidden;
  box-shadow: 0 0 0 1px var(--edge);
}
.palette:hover {
  box-shadow: 0 0 0 2px var(--ink);
}
.palette i {
  flex: 1;
}
.check {
  display: flex;
  align-items: center;
  gap: 8px;
}
.size {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
}
.segmented {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 2px;
  border-radius: 6px;
  background: var(--field);
}
.segmented input {
  position: absolute;
  opacity: 0;
}
.segmented span {
  display: block;
  padding: 3px;
  border-radius: 4px;
  color: var(--muted);
  text-align: center;
  cursor: pointer;
}
.segmented input:checked + span {
  background: var(--raised);
  color: var(--ink);
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
}
.segmented input:focus-visible + span {
  outline: 2px solid var(--ink);
}
.primary {
  height: 34px;
  background: var(--ink);
  color: var(--surface);
  font-weight: 600;
}
.primary:hover:not(:disabled) {
  background: var(--ink);
  opacity: 0.88;
}
</style>
