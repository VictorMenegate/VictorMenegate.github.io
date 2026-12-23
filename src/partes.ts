// Pedaços de HTML puros: o índice e o Sobre saem prontos no build (vite.config.ts), e a faixa do exemplo usa os mesmos textos.
import { meioDaRegiao } from './ceu/mapa.ts'
import { folgaDaMini, PLANETAS } from './ceu/planetas.ts'
import { abertos, COMECE, EU, idade, TECNOLOGIAS } from './eu.ts'
import { BASE, PROJETOS, REGIOES, USO_COMUM, usado, daRegiao, ehProprio, projeto, type Projeto } from './projetos.ts'
import { escreverRota } from './rota.ts'

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const fora = (href: string, texto: string, fala?: string) => `<a href="${href}" target="_blank" rel="noopener"${fala ? ` aria-label="${esc(fala)}"` : ''}>${texto}</a>`

/** "React, TypeScript e SQL" */
export const emLinha = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}`

export const usoCompleto = (p: Projeto) => ehProprio(p) || !usado(p) ? p.uso : `${USO_COMUM} ${p.uso}`

const ate = (id: string) => escreverRota({ tela: 'projeto', id })

/** o planeta do projeto, solto; `--e` é a meia largura da figura em raios, para todos saírem do mesmo tamanho */
const astro = (id: string) => `<img class="astro" style="--e:${folgaDaMini(PLANETAS[id])}" src="/planetas/${id}.webp" width="280" height="280" alt="" loading="lazy" decoding="async">`

export function itemDoIndice(p: Projeto): string {
  const nome = esc(p.nome), ir = [`<a href="${ate(p.id)}" aria-label="Abrir o exemplo de ${nome}">Abrir exemplo</a>`]
  if (p.codigo) ir.push(fora(p.codigo, 'Código', `Código de ${p.nome} no GitHub`)); else if (p.site) ir.push(fora(p.site, 'Site', `Site do ${p.nome}`))
  return `<li class="item"><a class="item-figura" href="${ate(p.id)}" tabindex="-1" aria-hidden="true">${astro(p.id)}<img class="tela" src="/telas/${p.id}/mini.webp" width="560" height="354" alt="" loading="lazy" decoding="async"></a><div class="item-texto"><h3><a href="${ate(p.id)}">${nome}</a></h3><p>${esc(p.faz)}</p><p class="item-uso">${esc(p.uso)}</p>${ehProprio(p) ? `<p class="item-pilha">${esc(emLinha(p.pilha))}</p>` : ''}<p class="item-ir">${ir.join('')}</p></div></li>`
}

/** no topo, para quem quer falar comigo sem procurar */
export const contatoHtml = () => fora(EU.linkedin, 'LinkedIn') + fora(EU.github, 'GitHub')

export const falaDosProjetos = () => `${PROJETOS.length} projetos que abrem aqui mesmo, ${abertos()} com o código aberto.`

export function indiceHtml(): string {
  return REGIOES.map((r) => `<section class="grupo" data-regiao="${r.id}"><div class="grupo-topo"><h2>${esc(r.nome)}</h2>${r.id === 'proprios' ? '' : `<p>${emLinha(BASE)}, com testes, Docker e integração contínua.</p>`}</div><ul>${daRegiao(r.id).map(itemDoIndice).join('')}</ul></section>`).join('')
}

export function sobreHtml(hoje: Date): string {
  const daEmpresa = PROJETOS.filter((p) => !ehProprio(p)).length
  const fatos: [string, string | undefined][] = [
    ['Trabalho', EU.trabalho], ['Formação', EU.formacao], ['Formatura', EU.formatura], ['Inglês', EU.ingles], ['Cidade', EU.cidade], ['Idade', `<span data-idade>${idade(hoje)}</span> anos`],
  ]
  const contato = [EU.email && `<a href="mailto:${EU.email}">${EU.email}</a>`, fora(EU.linkedin, 'LinkedIn'), fora(EU.github, 'GitHub')].filter(Boolean)
  return `<div class="sobre-lado"><img class="retrato" src="/retrato.webp" width="720" height="900" alt="Retrato em aquarela de Victor Menegate, com um céu de estrelas atrás" loading="lazy" decoding="async">
<dl class="fatos">${fatos.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="sobre-ir">${contato.join('')}</p></div>
<div class="sobre-texto"><h2 id="sobre-titulo" tabindex="-1">Victor Menegate</h2><p class="sobre-cargo">${EU.cargo}</p>
<p>Faço sistemas web inteiros, do banco de dados à tela, com React, TypeScript, Node.js e SQL.</p>
<h3>Tecnologias</h3><dl class="ferramentas">${TECNOLOGIAS.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v.join(', '))}</dd></div>`).join('')}</dl>
<h3>Projetos</h3>
<p>Dos ${PROJETOS.length} projetos deste céu, ${daEmpresa} nasceram numa plataforma interna usada por uma empresa com mais de 80 funcionários. Aqui estão reescritos do zero, com dados inventados.</p>
<p>Cada um desses ${daEmpresa} tem API REST, testes automatizados, Docker e integração contínua. São mais de 2.500 testes, com o código aberto no GitHub.</p>
<ul class="comece">${COMECE.map(([id, porque]) => `<li><a href="${ate(id)}">${astro(id)}<span><b>${esc(projeto(id)!.nome)}</b> ${esc(porque)}</span></a></li>`).join('')}</ul><p class="sobre-ir"><a href="/projetos/">Ver todos os projetos</a></p></div>`
}

const nomeDaRegiao = (r: (typeof REGIOES)[number]) => { const l = meioDaRegiao(daRegiao(r.id).map((p) => p.id), (i) => PLANETAS[i].raio); return `<span class="regiao-nome" aria-hidden="true" data-x="${l.x.toFixed(1)}" data-y="${l.y.toFixed(1)}">${esc(r.nome)}</span>` }
export const nomesHtml = () => PROJETOS.map((p) => `<a class="nome" href="${ate(p.id)}" data-id="${p.id}">${esc(p.nome)}</a>`).join('') + REGIOES.filter((r) => r.id !== 'proprios').map(nomeDaRegiao).join('')

/** a faixa de cima de um projeto. Na página de cada um ela já vem escrita; na página inicial vem vazia, e quem escreve é o exemplo.ts */
export function faixaHtml(p?: Projeto): string {
  const link = (classe: string, texto: string, href?: string) => `<a class="${classe}" target="_blank" rel="noopener"${href ? ` href="${href}"` : p ? ' hidden' : ''}>${texto}</a>`
  return `<div class="exemplo-fala"><div class="exemplo-titulo"><h2 id="exemplo-nome" tabindex="-1">${p ? esc(p.nome) : ''}</h2><p id="exemplo-pilha">${p ? esc(emLinha(p.pilha)) : ''}</p></div><p id="exemplo-faz">${p ? esc(p.faz) : ''}</p><p id="exemplo-uso">${p ? esc(usoCompleto(p)) : ''}</p></div>
<div class="exemplo-ir">${link('exemplo-codigo', 'Código', p?.codigo)}${link('exemplo-site', 'Site', p?.site)}${link('exemplo-aba', 'Nova aba', p && `/exemplos/${p.id}/index.html`)}</div>`
}
