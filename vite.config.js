import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base relativo: los assets cargan bien sin importar el nombre del repositorio en GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
})
