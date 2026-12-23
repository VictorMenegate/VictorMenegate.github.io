import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

const aqui = (p: string) => fileURLToPath(new URL(p, import.meta.url))

// Sai dentro do site, com caminhos relativos: roda em qualquer pasta e dentro de um iframe.
// Os atalhos trocam o que só existe no Next e no servidor por versões de navegador.
export default defineConfig({
  base: './',
  resolve: {
    alias: [
      { find: 'next/link', replacement: aqui('./src/shims/next-link.tsx') },
      { find: 'next/image', replacement: aqui('./src/shims/next-image.tsx') },
      { find: 'next/navigation', replacement: aqui('./src/shims/next-navigation.ts') },
      { find: '@', replacement: aqui('./src') },
    ],
  },
  css: { postcss: { plugins: [tailwindcss({ config: aqui('./tailwind.config.js') }), autoprefixer()] } },
  build: { outDir: '../../public/exemplos/gastos-pessoais', emptyOutDir: true, target: 'es2022', assetsInlineLimit: 0, modulePreload: { polyfill: false }, chunkSizeWarningLimit: 1200 },
})
