import { defineConfig } from 'vite'

// O exemplo é aberto por um caminho relativo, dentro de um iframe do portfólio.
export default defineConfig({
  base: './',
  build: {
    outDir: '../../public/exemplos/interface-linux-windows',
    emptyOutDir: true,
    target: 'es2023',
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
})
