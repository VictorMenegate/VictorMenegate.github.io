// Pedaços de HTML puros: o índice sai pronto no build (vite.config.ts), e a ficha usa os mesmos textos.
import { FIGURAS } from './figuras.ts'
import { PROJETOS, REGIOES, USO_COMUM, usado, daRegiao, ehProprio, type Projeto } from './projetos.ts'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

/** A constelação em miniatura, a mesma do céu. */
export function miniatura(id: string): string {
  const f = FIGURAS.find((x) => x.id === id)
  if (!f) return ''
  const linhas = f.linhas.map(([a, b]) => `M${f.estrelas[a][0]} ${f.estrelas[a][1]}L${f.estrelas[b][0]} ${f.estrelas[b][1]}`).join('')
  const estrelas = f.estrelas.map(([x, y, g]) => `<circle cx="${x}" cy="${y}" r="${[0, 14, 9.5, 6][g]}"/>`).join('')
  return `<svg class="mini" viewBox="-26 -26 452 452" aria-hidden="true"><path class="mini-linhas" d="${linhas}"/><g class="mini-estrelas">${estrelas}</g></svg>`
}

export const usoCompleto = (p: Projeto) => ehProprio(p) || !usado(p) ? p.uso : `${USO_COMUM} ${p.uso}`
export const tituloDoUso = (p: Projeto) => !usado(p) ? 'Para quem foi feito' : p.site ? 'Onde está' : 'Onde é usado'

export function itemDoIndice(p: Projeto): string {
  const fora = p.codigo ? `<a href="${p.codigo}" target="_blank" rel="noopener" aria-label="Código de ${esc(p.nome)} no GitHub">Código</a>` : `<a href="${p.site}" target="_blank" rel="noopener" aria-label="Site do ${esc(p.nome)}">Site</a>`
  return `<li class="item"><a class="item-figura" href="#/${p.id}" tabindex="-1" aria-hidden="true">${miniatura(p.id)}</a><div class="item-texto"><h3><a href="#/${p.id}">${esc(p.nome)}</a></h3><p>${esc(p.faz)}</p><p class="item-uso">${esc(p.uso)}</p><p class="item-ir"><a href="#/${p.id}/exemplo" aria-label="Abrir o exemplo de ${esc(p.nome)}">Abrir exemplo</a>${fora}</p></div></li>`
}

export function indiceHtml(): string {
  return REGIOES.map((r) => `<section class="grupo" data-regiao="${r.id}"><h2>${esc(r.nome)}</h2><ul>${daRegiao(r.id).map(itemDoIndice).join('')}</ul></section>`).join('')
}

export const nomesHtml = () => PROJETOS.map((p) => `<a class="nome" href="#/${p.id}" data-id="${p.id}">${esc(p.nome)}</a>`).join('')
