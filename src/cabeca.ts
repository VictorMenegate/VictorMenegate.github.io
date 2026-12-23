// O cabeçalho de cada endereço: o que aparece na aba, no Google e na prévia de quem cola o link no LinkedIn ou no WhatsApp
import { EU } from './eu.ts'
import { emLinha, esc, falaDosProjetos } from './partes.ts'
import { projeto } from './projetos.ts'
import { escreverRota, type Rota } from './rota.ts'

export const SITE = 'https://victormenegate.github.io'
const cargo = EU.cargo[0].toLowerCase() + EU.cargo.slice(1)

export function tituloDe(r: Rota): string {
  if (r.tela === 'projeto') return `${projeto(r.id)!.nome}, projeto de Victor Menegate`
  return `${{ ceu: '', indice: 'Projetos de ', sobre: 'Sobre ' }[r.tela]}Victor Menegate, ${cargo}`
}

export function descricaoDe(r: Rota): string {
  if (r.tela === 'projeto') { const p = projeto(r.id)!; return `${p.faz} ${emLinha(p.pilha)}. O exemplo abre no navegador.` }
  if (r.tela === 'sobre') return `${EU.trabalho}. ${EU.formacao}. Inglês ${EU.ingles.toLowerCase()}. Sistemas web com React, TypeScript, Node.js e SQL.`
  if (r.tela === 'indice') return `React, TypeScript, Node.js, SQL e Docker. ${falaDosProjetos()}`
  return `Desenvolvedor full stack em ${EU.cidade}: React, TypeScript, Node.js, SQL e Docker. ${falaDosProjetos()}`
}

export function cabecaHtml(r: Rota): string {
  const titulo = esc(tituloDe(r)), texto = esc(descricaoDe(r)), url = SITE + escreverRota(r)
  const [foto, alt] = r.tela === 'projeto' ? [`/capas/${r.id}.jpg`, `Tela do projeto ${projeto(r.id)!.nome} num céu de estrelas em aquarela, com o planeta dele atrás`] : ['/capa.jpg', `Victor Menegate, ${cargo}: o nome pintado num céu de estrelas em aquarela, entre quatro planetas`]
  return `<title>${titulo}</title>
<meta name="description" content="${texto}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${titulo}">
<meta property="og:description" content="${texto}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="Victor Menegate">
<meta property="og:image" content="${SITE}${foto}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">`
}
