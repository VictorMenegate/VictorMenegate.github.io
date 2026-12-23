import { defineConfig } from 'vite'

// Sai dentro do site, com caminhos relativos: roda em qualquer pasta e dentro de um iframe.
export default defineConfig({
  base: './',
  build: { outDir: '../../public/exemplos/vitral', emptyOutDir: true, target: 'es2023', assetsInlineLimit: 0, modulePreload: { polyfill: false } },
})
