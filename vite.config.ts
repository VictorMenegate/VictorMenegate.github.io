import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import { cabecaHtml, SITE } from './src/cabeca.ts'
import { EU, TECNOLOGIAS } from './src/eu.ts'
import { contatoHtml, faixaHtml, falaDosProjetos, indiceHtml, nomesHtml, sobreHtml } from './src/partes.ts'
import { projeto, PROJETOS } from './src/projetos.ts'
import { escreverRota, type Rota } from './src/rota.ts'

const [cidade, estado] = EU.cidade.split(', ')
/** para os buscadores ligarem o nome à pessoa */
const PESSOA = {
  '@context': 'https://schema.org', '@type': 'Person', name: 'Victor Menegate', jobTitle: EU.cargo, url: `${SITE}/`, image: `${SITE}/retrato.webp`,
  address: { '@type': 'PostalAddress', addressLocality: cidade, addressRegion: estado, addressCountry: 'BR' }, sameAs: [EU.github, EU.linkedin],
  knowsAbout: TECNOLOGIAS.flatMap(([, quais]) => quais), knowsLanguage: ['pt-BR', 'en'],
}
const CASA: Rota = { tela: 'ceu' }, OUTRAS: Rota[] = [{ tela: 'indice' }, { tela: 'sobre' }, ...PROJETOS.map((p): Rota => ({ tela: 'projeto', id: p.id }))]

function troca(html: string, de: string, para: string) {
  if (!html.includes(de)) throw new Error(`não achei no HTML: ${de.slice(0, 80)}`)
  return html.replace(de, () => para)
}

export default defineConfig({
  base: '/',
  build: { target: 'es2023', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  plugins: [{
    name: 'textos-no-html',
    transformIndexHtml: (html) => ([
      ['<!--cabeca-->', cabecaHtml(CASA)], ['<!--pessoa-->', `<script type="application/ld+json">${JSON.stringify(PESSOA)}</script>`], ['<!--contato-->', contatoHtml()],
      ['<!--nomes-->', nomesHtml()], ['<!--sobre-->', sobreHtml(new Date())], ['<!--cargo-minusculo-->', EU.cargo[0].toLowerCase() + EU.cargo.slice(1)], ['<!--fala-->', falaDosProjetos()], ['<!--indice-->', indiceHtml()], ['<!--faixa-->', faixaHtml()],
    ] as const).reduce((h, [de, para]) => troca(h, de, para), html).replaceAll('<!--cargo-->', EU.cargo),
  }, {
    // as duas letras da primeira tela são pedidas junto com a página, sem esperar o estilo chegar
    name: 'letras-primeiro',
    transformIndexHtml: { order: 'post', handler: (_html, { bundle }) => Object.keys(bundle ?? {}).filter((n) => /latin-400-normal-[^.]+\.woff2$/.test(n)).map((n) => ({
      tag: 'link', attrs: { rel: 'preload', href: `/${n}`, as: 'font', type: 'font/woff2', crossorigin: '' }, injectTo: 'head-prepend',
    })) },
  }, {
    // uma página por endereço, com título e prévia próprios: quem cola o link no LinkedIn ou no WhatsApp vê aquele projeto, e o Google acha cada um
    name: 'pagina-por-endereco',
    apply: 'build',
    async closeBundle() {
      const dist = join(import.meta.dirname, 'dist'), casa = await readFile(join(dist, 'index.html'), 'utf8')
      await Promise.all(OUTRAS.map(async (r) => {
        let html = troca(casa, cabecaHtml(CASA), cabecaHtml(r))
        // a do projeto já chega com a faixa escrita e aberta: só falta o exemplo
        if (r.tela === 'projeto') html = troca(troca(html, faixaHtml(), faixaHtml(projeto(r.id))), '<body data-tela="ceu">', '<body data-tela="projeto" data-origem="ceu" class="chegou">')
        const pasta = join(dist, escreverRota(r))
        await mkdir(pasta, { recursive: true }); await writeFile(join(pasta, 'index.html'), html)
      }))
      await writeFile(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[CASA, ...OUTRAS].map((r) => `<url><loc>${SITE}${escreverRota(r)}</loc></url>`).join('\n')}\n</urlset>\n`)
    },
  }],
})
