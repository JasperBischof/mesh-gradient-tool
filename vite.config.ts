import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// Relative Pfade, weil GitHub Pages die Seite unter /mesh-gradient-tool/ ausliefert.
export default defineConfig({ base: './', plugins: [vue()] })
