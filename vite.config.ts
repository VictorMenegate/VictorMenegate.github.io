import { defineConfig } from 'vite'
import { indiceHtml, nomesHtml } from './src/partes.ts'

export default defineConfig({
  base: './',
  build: { target: 'es2023', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  plugins: [{
    name: 'textos-no-html',
    transformIndexHtml: (html) => html.replace('<!--indice-->', indiceHtml()).replace('<!--nomes-->', nomesHtml()),
  }],
})
