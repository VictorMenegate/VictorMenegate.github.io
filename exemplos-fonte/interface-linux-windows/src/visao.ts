import { acoes } from './acoes.ts'
import type { Ret } from './arranjo.ts'
import { calcular, pareceConta } from './contas.ts'
import { CURVA, animar, h, painel, simb, simples } from './dom.ts'
import { icone, type AppId } from './icones.ts'
import { abrir, alturaBarra, alturaRodape, ativa, fechar, focar, irParaArea, lugares, mandarPara, porId, programas, type Janela } from './janelas.ts'
import { faixa, midia } from './midia.ts'
import { AREAS, estado, ouvir, tela } from './nucleo.ts'
import { formatar } from './programas/calculadora.ts'
import './programas/todos.ts'
import type { Simbolo } from './simbolos.ts'
import { copiar, recortar } from './utilitarios.ts'
import { alinharVidro } from './vidro.ts'

// A visão geral (tecla Super): a busca em cima e a fileira de áreas com as janelas em miniatura.

/** A florzinha de sete lóbulos atrás da lupa: um círculo com o raio ondulando. */
function flor(r: number, onda: number, lobulos: number): string {
  const p: string[] = []
  for (let i = 0; i < 84; i++) {
    const t = (i / 84) * Math.PI * 2
    const q = r + onda * Math.cos(t * lobulos)
    p.push(`${(q * Math.sin(t) + 20).toFixed(2)} ${(20 - q * Math.cos(t)).toFixed(2)}`)
  }
  return `M${p.join('L')}Z`
}

const campo = h('input', { type: 'text', placeholder: ' ', spellcheck: false, autocomplete: 'off', autocapitalize: 'off', 'aria-label': 'Pesquisar, calcular ou executar' })
const lupa = h('span', { class: 'v-lupa', 'aria-hidden': 'true' })
lupa.innerHTML = `<svg viewBox="0 0 40 40" width="38" height="38"><path d="${flor(17.4, 1.3, 7)}" fill="currentColor"/></svg>`
lupa.append(simb('search', 22))
const lista = h('div', { class: 'v-lista', role: 'listbox', 'aria-label': 'Resultados', 'data-rola': '' })
const busca = h('div', { class: 'v-busca vidro' },
  h('div', { class: 'v-linha' }, lupa, h('label', { class: 'v-campo' }, campo, h('span', null, 'Pesquisar, calcular ou executar')),
    h('button', { type: 'button', class: 'bs', 'aria-label': 'Procurar por um recorte', 'data-dica': 'Procurar por um recorte', onclick: () => { fecharVisao(); recortar() } }, simb('image_search', 22)),
    h('button', { type: 'button', class: 'bs', 'aria-label': 'Que música é essa?', 'data-dica': 'Que música é essa?', onclick: () => { fecharVisao(); acoes.notificar(midia.existe ? { titulo: faixa().titulo, texto: `É de ${faixa().artista}.`, simbolo: 'music_note' } : { titulo: 'Nada tocando', texto: 'Abra o navegador para ouvir algo.', simbolo: 'music_note' }) } }, simb('music_cast', 22))),
  lista)
const celulas = Array.from({ length: AREAS }, (_, i) => h('button', { type: 'button', class: 'v-cel', 'data-area': String(i), onclick: () => { irParaArea(i); fecharVisao() } }, h('span', null, String(i + 1))))
const minisEl = h('div', { class: 'v-minis' })
const marca = h('i', { class: 'v-marca' })
const faixaAreas = h('div', { class: 'v-faixa vidro' }, celulas, minisEl, marca)
const rotulo = h('div', { class: 'v-dica', hidden: true })
const doca = h('div', { class: 'v-doca' }, (['navegador', 'notas', 'calculadora', 'arquivos', 'terminal', 'ajustes', 'tarefas'] as AppId[]).map((a) =>
  h('button', { type: 'button', 'aria-label': `Abrir ${programas[a]?.nome ?? a}`, 'data-app': a, onclick: () => { fecharVisao(); abrir(a) } }, icone(a, 30))))
export const visao = h('div', { id: 'visao', role: 'dialog', 'aria-label': 'Visão geral' }, busca, faixaAreas, doca, rotulo)
const p = painel(visao, { opacity: 0, transform: 'translateY(-16px) scale(.97)' }, { entra: 320, sai: 170 })

// Miniaturas ---------------------------------------------------------------------------------------

interface Mini { e: HTMLElement; ret: Ret; clone: HTMLElement; ic: SVGSVGElement }
const minis = new Map<number, Mini>()
let k = 0.18
let cel = { l: 0, a: 0 }
const VAO = 5
const PAD = 10

function medidas(): void {
  const colunas = tela.celular ? 3 : AREAS
  const cheia = Math.min(tela.l - 16, tela.celular ? 520 : Infinity) - PAD * 2 - VAO * (colunas - 1)
  const alturaCel = tela.a - alturaBarra() - alturaRodape()
  k = tela.celular ? cheia / colunas / tela.l : Math.min(0.18, cheia / colunas / tela.l)
  // Em telas baixas a fileira cabe inteira, sem empurrar a doca para fora.
  const linhas = Math.ceil(AREAS / colunas)
  const sobra = tela.a - alturaBarra() - (tela.celular ? 250 : 120)
  k = Math.min(k, Math.max(0.06, (sobra - PAD * 2 - VAO * (linhas - 1)) / linhas / alturaCel))
  cel = { l: tela.l * k, a: alturaCel * k }
  faixaAreas.style.width = `${cel.l * colunas + VAO * (colunas - 1) + PAD * 2}px`
  faixaAreas.style.height = `${cel.a * linhas + VAO * (linhas - 1) + PAD * 2}px`
  celulas.forEach((c, i) => {
    const o = origem(i)
    c.style.cssText = `left:${o.x}px;top:${o.y}px;width:${cel.l}px;height:${cel.a}px`
  })
}

function origem(i: number): { x: number; y: number } {
  if (!tela.celular) return { x: PAD + i * (cel.l + VAO), y: PAD }
  const linha = Math.floor(i / 3)
  return { x: PAD + (i % 3) * (cel.l + VAO) + (linha ? (cel.l + VAO) / 2 : 0), y: PAD + linha * (cel.a + VAO) }
}

function copiaDe(j: Janela): HTMLElement {
  const c = j.el.cloneNode(true) as HTMLElement
  c.removeAttribute('data-id')
  c.className = `janela app-${j.app} ativa copia`
  c.style.cssText = ''
  c.inert = true
  return c
}

function novaMini(j: Janela): Mini {
  const clone = copiaDe(j)
  const ic = icone(j.app, 40)
  const e = h('div', { class: 'mini', 'data-mini': String(j.id), role: 'button', tabIndex: 0, 'aria-label': j.titulo }, clone, ic)
  const m: Mini = { e, ret: { x: 0, y: 0, l: 0, a: 0 }, clone, ic }
  arrastavel(j.id, m)
  minisEl.append(e)
  return m
}

/** Põe cada miniatura no lugar da janela de verdade. As que mudam vão deslizando. */
function arrumarMinis(anima: boolean): void {
  medidas()
  const vivas = new Set<number>()
  for (let a = 0; a < AREAS; a++) {
    const o = origem(a)
    for (const [j, r] of lugares(a)) {
      vivas.add(j.id)
      let m = minis.get(j.id)
      const nova = !m
      if (!m) minis.set(j.id, (m = novaMini(j)))
      const y0 = j.cheia === 'tela' ? 0 : alturaBarra()
      const alvo: Ret = { x: o.x + r.x * k, y: o.y + (r.y - y0) * k, l: r.l * k, a: Math.min(r.a * k, cel.a) }
      const de = m.ret
      m.ret = alvo
      m.e.style.cssText = `left:${alvo.x}px;top:${alvo.y}px;width:${alvo.l}px;height:${alvo.a}px`
      m.clone.style.width = `${r.l}px`
      m.clone.style.height = `${r.a}px`
      m.clone.style.transform = `scale(${k})`
      const lado = Math.min(alvo.l, alvo.a) * 0.35
      m.ic.setAttribute('width', String(lado))
      m.ic.setAttribute('height', String(lado))
      if (!anima) continue
      if (nova) animar(m.e, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], 260, CURVA.entra)
      else if (Math.abs(de.x - alvo.x) + Math.abs(de.y - alvo.y) + Math.abs(de.l - alvo.l) + Math.abs(de.a - alvo.a) > 1) {
        m.e.style.transformOrigin = '0 0'
        animar(m.e, [{ transform: `translate(${de.x - alvo.x}px, ${de.y - alvo.y}px) scale(${de.l / alvo.l}, ${de.a / alvo.a})` }, { transform: 'none' }], 300, CURVA.janela)
      }
    }
  }
  for (const [id, m] of minis) if (!vivas.has(id)) { m.e.remove(); minis.delete(id) }
  celulas.forEach((c, i) => c.setAttribute('aria-label', `Área ${i + 1}`))
  // O contorno da área atual anda por cima das miniaturas.
  const o = origem(estado.area)
  marca.style.cssText = `width:${cel.l + 2}px;height:${cel.a + 2}px;transform:translate(${o.x - 1}px, ${o.y - 1}px)`
  marca.className = `v-marca${tela.celular ? '' : estado.area === 0 ? ' pri' : estado.area === AREAS - 1 ? ' ult' : ''}`
}

function areaEm(x: number, y: number): number {
  return celulas.findIndex((c) => { const r = c.getBoundingClientRect(); return x >= r.x - 3 && x <= r.right + 3 && y >= r.y - 3 && y <= r.bottom + 3 })
}

function arrastavel(id: number, m: Mini): void {
  const { e } = m
  let x0 = 0
  let y0 = 0
  let preso = false
  let andou = false
  const alvo = (i: number) => celulas.forEach((c, n) => c.classList.toggle('alvo', n === i))
  const ir = () => { const j = porId(id); if (!j) return; fecharVisao(); irParaArea(j.area); focar(j) }
  e.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return
    ev.preventDefault()
    e.setPointerCapture(ev.pointerId)
    x0 = ev.clientX; y0 = ev.clientY; preso = true; andou = false
    rotulo.hidden = true
  })
  e.addEventListener('pointermove', (ev) => {
    if (!preso) return
    const dx = ev.clientX - x0
    const dy = ev.clientY - y0
    if (!andou && Math.hypot(dx, dy) < 5) return
    andou = true
    e.classList.add('voando')
    e.style.transform = `translate(${dx}px, ${dy}px)`
    alvo(areaEm(ev.clientX, ev.clientY))
  })
  const solta = (ev: PointerEvent) => {
    if (!preso) return
    preso = false
    alvo(-1)
    e.classList.remove('voando')
    if (!andou) { if (ev.type === 'pointerup') ir(); return }
    const j = porId(id)
    const a = ev.type === 'pointerup' ? areaEm(ev.clientX, ev.clientY) : -1
    m.ret = { ...m.ret, x: m.ret.x + ev.clientX - x0, y: m.ret.y + ev.clientY - y0 }
    e.style.transform = ''
    if (j && a >= 0 && a !== j.area) mandarPara(j, a)
    else arrumarMinis(true)
  }
  e.addEventListener('pointerup', solta)
  e.addEventListener('pointercancel', solta)
  e.addEventListener('auxclick', (ev) => { const j = porId(id); if (ev.button === 1 && j) { ev.preventDefault(); fechar(j) } })
  e.addEventListener('keydown', (ev) => {
    const j = porId(id)
    if (!j) return
    if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); ir() }
    if (ev.key === 'Delete') { ev.preventDefault(); fechar(j) }
    if (/^[1-5]$/.test(ev.key)) { ev.preventDefault(); mandarPara(j, Number(ev.key) - 1) }
  })
  e.addEventListener('pointerenter', (ev) => {
    const j = porId(id)
    if (ev.pointerType !== 'mouse' || preso || !j) return
    rotulo.replaceChildren(h('span', null, j.titulo), h('span', null, `[${programas[j.app].nome}]`))
    rotulo.hidden = false
    const r = m.ret
    const f = faixaAreas
    rotulo.style.left = `${f.offsetLeft + Math.max(4, Math.min(r.x + r.l / 2 - rotulo.offsetWidth / 2, f.offsetWidth - rotulo.offsetWidth - 4))}px`
    rotulo.style.top = `${f.offsetTop + r.y - rotulo.offsetHeight + 4}px`
  })
  e.addEventListener('pointerleave', () => { rotulo.hidden = true })
}

// Busca --------------------------------------------------------------------------------------------

interface Resultado { tipo?: string; nome: string; verbo: string; ic: Element; acao: () => void; marca?: number[] }

/** Procura as letras na ordem; começo de palavra vale mais. Devolve a nota e onde casou. */
function casar(nome: string, q: string): { nota: number; onde: number[] } | null {
  const n = simples(nome)
  const inteiro = n.indexOf(q)
  if (inteiro >= 0) {
    const onde = Array.from({ length: q.length }, (_, i) => inteiro + i)
    return { nota: inteiro === 0 ? 100 : n[inteiro - 1] === ' ' ? 80 : 50, onde }
  }
  const onde: number[] = []
  let i = 0
  let nota = 20
  for (const l of q) {
    const p = n.indexOf(l, i)
    if (p < 0) return null
    if (p === 0 || n[p - 1] === ' ') nota += 6
    nota -= (p - i) * 0.6
    onde.push(p)
    i = p + 1
  }
  return nota > 8 ? { nota, onde } : null
}

const APELIDO: Partial<Record<AppId, string>> = { notas: 'texto notepad', navegador: 'web internet musica', arquivos: 'pastas documentos', ajustes: 'ajustes sobre creditos', tarefas: 'processos', terminal: 'comando cmd', calculadora: 'conta' }

function procurar(t: string): Resultado[] {
  const q = simples(t.trim())
  const saida: (Resultado & { nota: number })[] = []
  for (const id of Object.keys(programas) as AppId[]) {
    const c = casar(programas[id].nome, q) ?? (q.length > 2 && APELIDO[id]?.split(' ').some((x) => x.startsWith(q)) ? { nota: 30, onde: [] } : null)
    if (c) saida.push({ nota: c.nota + 5, marca: c.onde, nome: programas[id].nome, verbo: 'Abrir', ic: icone(id, 35), acao: () => { abrir(id) } })
  }
  const acao = (nome: string, s: Simbolo, f: () => void) => { const c = casar(nome, q); if (c && c.nota >= 50) saida.push({ nota: c.nota, marca: c.onde, tipo: 'Ação', nome, verbo: 'Fazer', ic: simb(s, 28), acao: f }) }
  acao('Bloquear a tela', 'lock', () => acoes.bloquear())
  acao('Sessão', 'power_settings_new', () => acoes.sessao())
  acao('Lateral', 'notifications', () => acoes.lateral())
  acao('Voltar ao Windows comum', 'desktop_windows', () => acoes.desligar())
  acao('Lista de atalhos', 'info', () => acoes.atalhos())
  saida.sort((a, b) => b.nota - a.nota)

  const v = pareceConta(t) ? calcular(t) : null
  const conta: Resultado[] = v === null ? [] : [{ tipo: 'Resultado matemático', nome: formatar(v), verbo: 'Copiar', ic: simb('calculate', 28), acao: () => { void copiar(formatar(v)).then((ok) => acoes.notificar({ titulo: formatar(v), texto: ok ? 'Resultado copiado.' : `${t.trim()} dá isso.`, simbolo: 'calculate' })) } }]
  const comando: Resultado = { tipo: 'Comando', nome: t.trim(), verbo: 'Executar', ic: simb('terminal', 28), acao: () => { abrir('terminal', { dado: t.trim() }) } }
  const web: Resultado = { tipo: 'Busca web', nome: t.trim(), verbo: 'Buscar', ic: simb('travel_explore', 28), acao: () => { abrir('navegador', { dado: `busca:${t.trim()}` }) } }
  return [...conta, ...saida.slice(0, 5), comando, web]
}

let resultados: Resultado[] = []
let escolhido = 0

function pintarEscolha(): void {
  ;[...lista.children].forEach((c, i) => { c.classList.toggle('sim', i === escolhido); c.setAttribute('aria-selected', String(i === escolhido)) })
  lista.children[escolhido]?.scrollIntoView({ block: 'nearest' })
}

function usar(i: number): void {
  const r = resultados[i]
  if (!r) return
  fecharVisao()
  r.acao()
}

function mostrarBusca(): void {
  const t = campo.value
  const tem = t.trim() !== ''
  visao.classList.toggle('buscando', tem)
  resultados = tem ? procurar(t) : []
  escolhido = 0
  lista.replaceChildren(...resultados.map((r, i) => h('button', {
    type: 'button', class: 'v-item', role: 'option', tabIndex: -1, onclick: () => usar(i), onpointermove: () => { if (escolhido !== i) { escolhido = i; pintarEscolha() } },
  }, h('span', { class: 'v-ic' }, r.ic),
  h('span', { class: 'v-nome' }, r.tipo ? h('small', null, r.tipo) : null, h('span', null, r.marca?.length ? [...r.nome].map((l, n) => r.marca!.includes(n) ? h('u', null, l) : l) : r.nome)),
  h('span', { class: 'v-verbo' }, r.verbo))))
  pintarEscolha()
  if (!tem) requestAnimationFrame(() => alinharVidro(faixaAreas))
}

campo.addEventListener('input', mostrarBusca)
visao.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return
  const n = resultados.length
  if (e.key === 'ArrowDown' && n) { e.preventDefault(); escolhido = (escolhido + 1) % n; pintarEscolha() }
  else if (e.key === 'ArrowUp' && n) { e.preventDefault(); escolhido = (escolhido + n - 1) % n; pintarEscolha() }
  else if (e.key === 'Enter' && e.target === campo) { e.preventDefault(); if (n) usar(escolhido); else fecharVisao() }
  else if (!campo.value && e.key === 'ArrowRight') { e.preventDefault(); irParaArea(estado.area + 1) }
  else if (!campo.value && e.key === 'ArrowLeft') { e.preventDefault(); irParaArea(estado.area - 1) }
})
visao.addEventListener('pointerdown', (e) => { if (e.target === visao) fecharVisao() })

// Abrir e fechar -----------------------------------------------------------------------------------

export const visaoAberta = p.aberto

export function abrirVisao(): void {
  if (p.aberto() || estado.modo !== 'ligada') return
  campo.value = ''
  minis.clear()
  minisEl.replaceChildren()
  rotulo.hidden = true
  p.abrir()
  mostrarBusca()
  arrumarMinis(false)
  alinharVidro(busca)
  alinharVidro(faixaAreas)
  if (!tela.toque) campo.focus({ preventScroll: true })
}

export function fecharVisao(): void {
  if (!p.aberto()) return
  p.fechar()
  campo.blur()
  const j = ativa()
  if (j && !tela.toque) j.conteudo.focar?.()
}

acoes.visao = () => { if (p.aberto()) fecharVisao(); else abrirVisao() }

ouvir(['janelas', 'area', 'tela'], () => { if (p.aberto()) { arrumarMinis(true); alinharVidro(busca); alinharVidro(faixaAreas) } })
ouvir('modo', () => { if (estado.modo !== 'ligada') fecharVisao() })
