// Pedaços de HTML puros: o índice e o Sobre saem prontos no build (vite.config.ts), e a faixa do exemplo usa os mesmos textos.
import { meioDaRegiao } from './ceu/mapa.ts'
import { folgaDaMini, PLANETAS } from './ceu/planetas.ts'
import { abertos, COMECE, EU, FERRAMENTAS, idade } from './eu.ts'
import { PROJETOS, REGIOES, USO_COMUM, usado, daRegiao, ehProprio, projeto, type Projeto } from './projetos.ts'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const fora = (href: string, texto: string, fala?: string) => `<a href="${href}" target="_blank" rel="noopener"${fala ? ` aria-label="${esc(fala)}"` : ''}>${texto}</a>`

export const usoCompleto = (p: Projeto) => ehProprio(p) || !usado(p) ? p.uso : `${USO_COMUM} ${p.uso}`

/** o planeta do projeto, solto; `--e` é a meia largura da figura em raios, para todos saírem do mesmo tamanho */
const astro = (id: string) => `<img class="astro" style="--e:${folgaDaMini(PLANETAS[id])}" src="./planetas/${id}.webp" width="280" height="280" alt="" loading="lazy" decoding="async">`

export function itemDoIndice(p: Projeto): string {
  const nome = esc(p.nome), ir = [`<a href="#/${p.id}" aria-label="Abrir o exemplo de ${nome}">Abrir exemplo</a>`]
  if (p.codigo) ir.push(fora(p.codigo, 'Código', `Código de ${p.nome} no GitHub`)); else if (p.site) ir.push(fora(p.site, 'Site', `Site do ${p.nome}`))
  return `<li class="item"><a class="item-figura" href="#/${p.id}" tabindex="-1" aria-hidden="true">${astro(p.id)}<img class="tela" src="./telas/${p.id}/mini.webp" width="560" height="354" alt="" loading="lazy" decoding="async"></a><div class="item-texto"><h3><a href="#/${p.id}">${nome}</a></h3><p>${esc(p.faz)}</p><p class="item-uso">${esc(p.uso)}</p><p class="item-ir">${ir.join('')}</p></div></li>`
}

export function indiceHtml(): string {
  return REGIOES.map((r) => `<section class="grupo" data-regiao="${r.id}"><h2>${esc(r.nome)}</h2><ul>${daRegiao(r.id).map(itemDoIndice).join('')}</ul></section>`).join('')
}

export function sobreHtml(hoje: Date): string {
  const fatos: [string, string | undefined][] = [
    ['Idade', `<span data-idade>${idade(hoje)}</span> anos`], ['Cidade', EU.cidade], ['Estudo', EU.faculdade ? `${EU.curso}, ${EU.faculdade}` : EU.curso], ['Formatura', EU.formatura],
    ['Trabalho', EU.trabalho], ['Inglês', EU.ingles], ['Procuro', EU.procura],
  ]
  const contato = [EU.email && `<a href="mailto:${EU.email}">${EU.email}</a>`, EU.linkedin && fora(EU.linkedin, 'LinkedIn'), fora(EU.github, 'GitHub')].filter(Boolean)
  return `<div class="sobre-lado"><img class="retrato" src="retrato.webp" width="720" height="900" alt="Retrato em aquarela de Victor Menegate, com um céu de estrelas atrás" loading="lazy" decoding="async">
<dl class="fatos">${fatos.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="sobre-ir">${contato.join('')}</p></div>
<div class="sobre-texto"><h2 id="sobre-titulo" tabindex="-1">Victor Menegate</h2><p class="sobre-cargo">Desenvolvedor full stack</p>
<p>Faço sistemas inteiros, do banco de dados à tela, para o trabalho do dia a dia: pedidos, galpão, preço, campanha e atendimento.</p>
<p>Dos ${PROJETOS.length} planetas deste céu, ${PROJETOS.filter((p) => !ehProprio(p)).length} nasceram numa plataforma interna usada por uma empresa com mais de 80 funcionários. Aqui estão reescritos do zero, com dados inventados. Todos abrem no navegador, e ${abertos()} têm o código aberto.</p>
<h3>Comece por</h3><ul class="comece">${COMECE.map(([id, porque]) => `<li><a href="#/${id}">${astro(id)}<span><b>${esc(projeto(id)!.nome)}</b> ${esc(porque)}</span></a></li>`).join('')}</ul>
<h3>O que uso</h3><dl class="ferramentas">${FERRAMENTAS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>`
}

const nomeDaRegiao = (r: (typeof REGIOES)[number]) => { const l = meioDaRegiao(daRegiao(r.id).map((p) => p.id), (i) => PLANETAS[i].raio); return `<span class="regiao-nome" aria-hidden="true" data-x="${l.x.toFixed(1)}" data-y="${l.y.toFixed(1)}">${esc(r.nome)}</span>` }
export const nomesHtml = () => PROJETOS.map((p) => `<a class="nome" href="#/${p.id}" data-id="${p.id}">${esc(p.nome)}</a>`).join('') + REGIOES.filter((r) => r.id !== 'proprios').map(nomeDaRegiao).join('')
