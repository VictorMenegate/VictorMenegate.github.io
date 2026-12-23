import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: { target: 'es2023', outDir: '../../public/exemplos/oihora', emptyOutDir: true, assetsInlineLimit: 0 },
})
