<script setup lang="ts">
import { useView } from '../composables/useView'

const { frame, target, uiVisible } = useView()
</script>

<template>
  <div
    class="frame"
    :style="{ left: `${frame.x}px`, top: `${frame.y}px`, width: `${frame.width}px`, height: `${frame.height}px` }"
  >
    <span v-if="uiVisible">{{ target.width }} × {{ target.height }}</span>
  </div>
</template>

<style scoped>
.frame {
  position: fixed;
  pointer-events: none;
  outline: 1px solid rgb(255 255 255 / 0.7);
  box-shadow: 0 0 0 200vmax rgb(16 16 18 / 0.72);
}
span {
  position: absolute;
  bottom: 100%;
  left: 0;
  padding-bottom: 8px;
  color: #fff;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
</style>
