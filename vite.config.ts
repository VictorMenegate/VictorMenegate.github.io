import { defineConfig } from 'vite'
import { abertos, EU, TECNOLOGIAS } from './src/eu.ts'
import { contatoHtml, falaDosProjetos, indiceHtml, nomesHtml, sobreHtml } from './src/partes.ts'
import { PROJETOS } from './src/projetos.ts'

const SITE = 'https://victormenegate.github.io/', [cidade, estado] = EU.cidade.split(', ')
/** para os buscadores ligarem o nome à pessoa */
const PESSOA = {
  '@context': 'https://schema.org', '@type': 'Person', name: 'Victor Menegate', jobTitle: EU.cargo, url: SITE, image: `${SITE}retrato.webp`,
  address: { '@type': 'PostalAddress', addressLocality: cidade, addressRegion: estado, addressCountry: 'BR' }, sameAs: [EU.github, EU.linkedin],
  knowsAbout: TECNOLOGIAS.flatMap(([, quais]) => quais), knowsLanguage: ['pt-BR', 'en'],
}

export default defineConfig({
  base: './',
  build: { target: 'es2023', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  plugins: [{
    name: 'textos-no-html',
    transformIndexHtml: (html) => html.replace('<!--indice-->', indiceHtml()).replace('<!--nomes-->', nomesHtml()).replace('<!--sobre-->', sobreHtml(new Date())).replaceAll('{total}', String(PROJETOS.length)).replaceAll('{abertos}', String(abertos())).replaceAll('<!--cargo-->', EU.cargo).replace('<!--cargo-minusculo-->', EU.cargo[0].toLowerCase() + EU.cargo.slice(1)).replace('<!--fala-->', falaDosProjetos()).replace('<!--contato-->', contatoHtml()).replace('<!--pessoa-->', `<script type="application/ld+json">${JSON.stringify(PESSOA)}</script>`),
  }, {
    // as duas letras da primeira tela são pedidas junto com a página, sem esperar o estilo chegar
    name: 'letras-primeiro',
    transformIndexHtml: { order: 'post', handler: (_html, { bundle }) => Object.keys(bundle ?? {}).filter((n) => /latin-400-normal-[^.]+\.woff2$/.test(n)).map((n) => ({
      tag: 'link', attrs: { rel: 'preload', href: `./${n}`, as: 'font', type: 'font/woff2', crossorigin: '' }, injectTo: 'head-prepend',
    })) },
  }],
})
