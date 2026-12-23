import { binaria, pilha, vizinho, type Lado, type Ret } from './arranjo.ts'
import { CURVA, animar, fim, h, limitar } from './dom.ts'
import type { AppId } from './icones.ts'
import { AREAS, avisar, estado, tela } from './nucleo.ts'

// O gerente de janelas. No modo comum elas ficam soltas e sobrepostas; com a interface ligada,
// cada área se divide sozinha (como o komorebi) e tudo se rearruma a cada mudança.

export interface Conteudo {
  el: HTMLElement
  /** Onde o teclado entra quando a janela ganha o foco. */
  focar?: () => void
  /** Tecla solta, com a janela em uso e nenhum campo focado. */
  tecla?: (e: KeyboardEvent) => void
  fechar?: () => void
}

export interface Janela {
  id: number
  app: AppId
  titulo: string
  area: number
  el: HTMLElement
  conteudo: Conteudo
  solta: Ret
  /** A pessoa já arrastou no modo comum: não volta ao lugar sugerido. */
  mexida: boolean
  minimizada: boolean
  cheia: '' | 'max' | 'tela'
  z: number
  flip: Animation | null
  desliza: Animation | null
}

export interface Programa {
  nome: string
  processo: string
  montar: (j: Janela, dado?: string) => Conteudo
  /** Lugar no Windows comum, em fração da tela. */
  solta: (l: number, a: number, celular: boolean) => Ret
}

export const programas = {} as Record<AppId, Programa>

export const caixa = h('div', { id: 'janelas' })
const ordem: Janela[][] = Array.from({ length: AREAS }, () => [])
const foco: (Janela | null)[] = Array.from({ length: AREAS }, () => null)
let proximo = 1
let topo = 10

export const naArea = (a: number): Janela[] => (ordem[a] ?? []).filter((j) => !j.minimizada)
export const todas = (): Janela[] => ordem.flat()
export const porId = (id: number): Janela | undefined => todas().find((j) => j.id === id)
export const ativa = (a = estado.area): Janela | null => {
  const f = foco[a]
  return f && !f.minimizada ? f : null
}

export const alturaBarra = (): number => (tela.celular ? 44 : 40)
export const alturaRodape = (): number => (tela.celular ? 50 : 40)

/** Quantas janelas cabem numa área sem virar tirinha. */
const cabem = (): number => (tela.celular ? 4 : tela.l < 1000 || tela.a < 560 ? 4 : 6)

function areaUtil(): Ret {
  const m = estado.margem
  const b = alturaBarra()
  return { x: m, y: b + m, l: tela.l - m * 2, a: tela.a - b - alturaRodape() - m }
}

/** Onde cada janela deveria estar agora. */
export function lugares(area: number): Map<Janela, Ret> {
  const js = naArea(area)
  const saida = new Map<Janela, Ret>()
  if (estado.modo === 'comum') {
    js.forEach((j) => saida.set(j, j.cheia ? { x: 0, y: 0, l: tela.l, a: tela.a - 48 } : dentro(j.solta)))
    return saida
  }
  const util = areaUtil()
  const vao = estado.folga * 2
  const f = ativa(area)
  const rets = tela.celular ? pilha(util, js.length, vao, Math.max(0, f ? js.indexOf(f) : 0)) : binaria(util, js.length, vao)
  js.forEach((j, i) => {
    const r = j.cheia === 'tela' ? { x: 0, y: 0, l: tela.l, a: tela.a } : j.cheia === 'max' ? util : rets[i]
    if (r) saida.set(j, r)
  })
  return saida
}

function dentro(r: Ret): Ret {
  const l = Math.min(r.l, tela.l - 8)
  const a = Math.min(r.a, tela.a - 60)
  return { l, a, x: limitar(r.x, -l + 90, tela.l - 90), y: limitar(r.y, 0, Math.max(0, tela.a - 48 - 40)) }
}

/** Quem foi usada por último fica por cima, também no meio do caminho de uma arrumação. */
const empilhar = (j: Janela): void => { j.el.style.zIndex = String(j.z + (j.cheia ? 50_000 : 0)) }

function colocar(j: Janela, r: Ret): void {
  const s = j.el.style
  s.left = `${r.x}px`
  s.top = `${r.y}px`
  s.width = `${r.l}px`
  s.height = `${r.a}px`
  empilhar(j)
  j.el.classList.toggle('cheia', j.cheia === 'tela')
}

const mostrar = (j: Janela, sim: boolean): void => { j.el.classList.toggle('fora', !sim) }
const visivel = (j: Janela): boolean => !j.el.classList.contains('fora')

/** Leva cada janela ao lugar dela. Só transform: a posição final entra de uma vez e o caminho é desenhado. */
export function arrumar(op: { duracao?: number; curva?: string; escada?: number } = {}): void {
  const antes = new Map<Janela, DOMRect>()
  for (const j of todas()) {
    if (!visivel(j)) continue
    const r = j.el.getBoundingClientRect()
    if (j.desliza) r.x -= deslocado(j)
    antes.set(j, r)
  }
  let n = 0
  for (let a = 0; a < AREAS; a++) {
    for (const [j, r] of lugares(a)) {
      const de = antes.get(j)
      j.flip?.cancel()
      j.flip = null
      j.el.style.transform = ''
      colocar(j, r)
      if (a !== estado.area || !de || !de.width) continue
      const dx = de.x - r.x
      const dy = de.y - r.y
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(de.width - r.l) < 1 && Math.abs(de.height - r.a) < 1) continue
      const e = animar(j.el, [
        { transform: `translate(${dx}px, ${dy}px) scale(${de.width / r.l}, ${de.height / r.a})` },
        { transform: 'none' },
      ], op.duracao ?? 300, op.curva ?? CURVA.janela, { delay: (op.escada ?? 0) * n++ })
      j.flip = e
      void fim(e).then(() => { if (j.flip === e) j.flip = null })
    }
  }
  marcar()
}

/** Classes de janela em uso e quem aparece na área atual. */
function marcar(): void {
  const f = ativa()
  for (const j of todas()) {
    j.el.classList.toggle('ativa', j === f)
    if (!j.desliza) mostrar(j, !j.minimizada && j.area === estado.area)
  }
}

function escala(l: number, a: number, s: number): string {
  return `translate(${(l * (1 - s)) / 2}px, ${(a * (1 - s)) / 2}px) scale(${s})`
}

// Abrir, fechar, focar ---------------------------------------------------------------------------

export function criar(app: AppId, area: number, dado?: string): Janela {
  const p = programas[app]
  const el = h('section', { class: `janela app-${app} fora`, 'aria-label': p.nome })
  const j: Janela = {
    id: proximo++, app, titulo: p.nome, area, el, conteudo: { el }, solta: { x: 0, y: 0, l: 0, a: 0 },
    mexida: false, minimizada: false, cheia: '', z: ++topo, flip: null, desliza: null,
  }
  el.dataset['id'] = String(j.id)
  j.solta = p.solta(tela.l, tela.a, tela.celular)
  j.conteudo = p.montar(j, dado)
  el.append(j.conteudo.el)
  caixa.append(el)
  return j
}

export function abrir(app: AppId, op: { dado?: string; area?: number; quieto?: boolean } = {}): Janela {
  // Uma janela guardada do mesmo programa volta antes de nascer outra.
  const guardada = op.dado === undefined ? todas().find((j) => j.app === app && j.minimizada) : undefined
  if (guardada) return mostrarDeNovo(guardada)
  let area = op.area ?? estado.area
  if (estado.modo === 'ligada' && op.area === undefined && naArea(area).length >= cabem()) {
    const vaga = [1, 2, 3, 4].map((d) => (area + d) % AREAS).find((a) => naArea(a).length < cabem())
    if (vaga !== undefined) area = vaga
  }
  const j = criar(app, area, op.dado)
  const lista = ordem[area]!
  const f = foco[area]
  lista.splice(f ? lista.indexOf(f) + 1 : lista.length, 0, j)
  foco[area] = j
  if (op.quieto) return j
  if (estado.modo === 'comum') cascata(j)
  if (area !== estado.area) {
    arrumar()
    irParaArea(area)
    avisar('janelas')
    return j
  }
  nascer(j)
  focar(j)
  avisar('janelas')
  return j
}

function nascer(j: Janela): void {
  arrumar()
  mostrar(j, true)
  const { width: l, height: a } = j.el.getBoundingClientRect()
  j.flip?.cancel()
  j.flip = animar(j.el, [{ opacity: 0, transform: escala(l, a, 0.8) }, { opacity: 1, transform: 'none' }], 300, CURVA.entra)
}

function mostrarDeNovo(j: Janela): Janela {
  trocarLista(j, estado.area)
  j.minimizada = false
  foco[j.area] = j
  nascer(j)
  focar(j)
  avisar('janelas')
  return j
}

/** No modo comum, janela repetida nasce um pouco deslocada da anterior. */
function cascata(j: Janela): void {
  const iguais = todas().filter((o) => o !== j && Math.abs(o.solta.x - j.solta.x) < 6 && Math.abs(o.solta.y - j.solta.y) < 6).length
  j.solta.x += iguais * 28
  j.solta.y += iguais * 28
}

export function fechar(j: Janela): void {
  const lista = ordem[j.area]!
  const i = lista.indexOf(j)
  if (i < 0) return
  lista.splice(i, 1)
  j.conteudo.fechar?.()
  escolherFoco(j, i)
  const r = j.el.getBoundingClientRect()
  j.el.classList.add('saindo')
  j.el.inert = true
  j.flip?.cancel()
  const a = animar(j.el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: escala(r.width, r.height, 0.9) }], 200, CURVA.sai, { fill: 'both' })
  void fim(a).then(() => j.el.remove())
  arrumar()
  avisar('janelas')
}

function escolherFoco(j: Janela, i: number): void {
  if (foco[j.area] !== j) return
  const resto = naArea(j.area)
  const novo = estado.modo === 'comum' ? [...resto].sort((a, b) => b.z - a.z)[0] : resto[Math.min(i, resto.length) - 1] ?? resto[0]
  foco[j.area] = novo ?? null
  if (novo && j.area === estado.area) focar(novo)
}

export function minimizar(j: Janela): void {
  j.minimizada = true
  j.cheia = ''
  const i = ordem[j.area]!.indexOf(j)
  const r = j.el.getBoundingClientRect()
  escolherFoco(j, i)
  mostrar(j, true)
  j.flip?.cancel()
  const destino = `translate(${tela.l / 2 - r.x - r.width * 0.05}px, ${tela.a - r.y}px) scale(.1)`
  const a = animar(j.el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: estado.modo === 'comum' ? destino : escala(r.width, r.height, 0.8) }], 220, CURVA.sai, { fill: 'both' })
  j.desliza = a
  void fim(a).then(() => {
    if (j.desliza === a) j.desliza = null
    if (j.minimizada) mostrar(j, false)
    a.cancel()
  })
  arrumar()
  avisar('janelas')
}

export function maximizar(j: Janela, como: 'max' | 'tela' = 'max'): void {
  j.cheia = j.cheia === como ? '' : como
  for (const o of naArea(j.area)) if (o !== j) o.cheia = ''
  arrumar()
  focar(j)
  avisar('janelas')
}

export function focar(j: Janela, teclado = true): void {
  const mudou = foco[j.area] !== j
  foco[j.area] = j
  if (j.z < topo) j.z = ++topo
  empilhar(j)
  if (mudou && estado.modo === 'ligada') {
    const cheia = naArea(j.area).find((o) => o.cheia && o !== j)
    if (cheia) cheia.cheia = ''
    if (cheia || tela.celular) arrumar()
  }
  marcar()
  if (teclado && !tela.toque && j.area === estado.area) j.conteudo.focar?.()
  if (mudou) avisar('janelas')
}

export function semFoco(): void {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

export function definirTitulo(j: Janela, titulo: string): void {
  if (j.titulo === titulo) return
  j.titulo = titulo
  j.el.setAttribute('aria-label', titulo)
  avisar('janelas')
}

// Mudar de lugar ---------------------------------------------------------------------------------

export function trocar(a: Janela, b: Janela): void {
  const l = ordem[a.area]!
  const m = ordem[b.area]!
  const i = l.indexOf(a)
  const k = m.indexOf(b)
  l[i] = b
  m[k] = a
  if (a.area !== b.area) [a.area, b.area] = [b.area, a.area]
}

export function trocarLado(lado: Lado): void {
  const j = ativa()
  const v = j && vizinha(j, lado)
  if (!j || !v) return
  trocar(j, v)
  arrumar()
  avisar('janelas')
}

export function focarLado(lado: Lado): void {
  const j = ativa()
  const v = j && vizinha(j, lado)
  if (v) focar(v)
}

/** Anda pela ordem das janelas, dando a volta. */
export function focarPasso(d: 1 | -1): void {
  const js = naArea(estado.area)
  const j = ativa()
  if (!j || js.length < 2) return
  const v = js[(js.indexOf(j) + d + js.length) % js.length]
  if (v) focar(v)
}

function vizinha(j: Janela, lado: Lado): Janela | null {
  const m = lugares(j.area)
  const js = [...m.keys()]
  return js[vizinho([...m.values()], js.indexOf(j), lado)] ?? null
}

function trocarLista(j: Janela, area: number): void {
  const de = ordem[j.area]!
  const i = de.indexOf(j)
  if (i >= 0) de.splice(i, 1)
  if (foco[j.area] === j) foco[j.area] = naArea(j.area)[Math.max(0, i - 1)] ?? null
  j.area = area
  ordem[area]!.push(j)
}

/** A janela já é da outra área; uma cópia parada encolhe e some no lugar em que ela estava. */
function deixarRastro(j: Janela): void {
  const { width: l, height: a } = j.el.getBoundingClientRect()
  const g = j.el.cloneNode(true) as HTMLElement
  g.removeAttribute('data-id')
  g.classList.add('saindo')
  g.inert = true
  caixa.append(g)
  void fim(animar(g, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: escala(l, a, 0.85) }], 190, CURVA.sai, { fill: 'both' })).then(() => g.remove())
}

export function mandarPara(j: Janela, area: number): void {
  if (area === j.area || area < 0 || area >= AREAS) return
  const veio = j.area === estado.area
  if (veio && visivel(j)) deixarRastro(j)
  j.cheia = ''
  trocarLista(j, area)
  foco[area] = j
  j.el.classList.add('fora')
  arrumar()
  if (veio) {
    const f = ativa()
    if (f) focar(f, false)
    else semFoco()
  } else if (area === estado.area) nascer(j)
  avisar('janelas')
}

// Áreas de trabalho ------------------------------------------------------------------------------

const passo = (): number => tela.l + 16

function deslocado(j: Janela): number {
  return parseFloat(getComputedStyle(j.el).translate) || 0
}

/** Segue o dedo: a área atual e a do lado andam juntas. */
export function puxar(dx: number): void {
  const lado = dx < 0 ? 1 : -1
  for (const j of todas()) {
    if (j.minimizada) continue
    const d = j.area - estado.area
    if (d !== 0 && d !== lado) { if (visivel(j) && !j.desliza) mostrar(j, false); continue }
    j.desliza?.cancel()
    j.desliza = null
    mostrar(j, true)
    j.el.style.translate = `${d * passo() + dx}px`
  }
}

export function irParaArea(n: number, duracao = 320): void {
  if (estado.modo !== 'ligada') return
  const novo = limitar(n, 0, AREAS - 1)
  const velho = estado.area
  estado.area = novo
  for (const j of todas()) {
    if (j.minimizada) continue
    const era = visivel(j)
    const lado = Math.sign(j.area - novo)
    if (!era && j.area !== novo) continue
    const de = era ? deslocado(j) : Math.sign(j.area - velho) * passo()
    j.desliza?.cancel()
    j.desliza = null
    j.el.style.translate = ''
    mostrar(j, true)
    if (Math.abs(de - lado * passo()) < 0.5) { mostrar(j, j.area === novo); continue }
    const a = animar(j.el, [{ translate: `${de}px` }, { translate: `${lado * passo()}px` }], duracao, CURVA.entra, { fill: 'both' })
    j.desliza = a
    void fim(a).then((ok) => {
      if (!ok || j.desliza !== a) return
      j.desliza = null
      mostrar(j, !j.minimizada && j.area === estado.area)
      a.cancel()
    })
  }
  marcar()
  const f = ativa()
  if (f && velho !== novo) focar(f)
  else if (!f) semFoco()
  avisar('area')
}

// Ligar e desligar -------------------------------------------------------------------------------

export function soltar(): void {
  estado.modo = 'comum'
  for (const j of todas()) {
    j.cheia = ''
    if (j.area !== estado.area) j.minimizada = true
    if (!j.mexida) j.solta = programas[j.app].solta(tela.l, tela.a, tela.celular)
  }
  const vistos: Janela[] = []
  for (const j of naArea(estado.area)) {
    if (!j.mexida) while (vistos.some((o) => Math.abs(o.solta.x - j.solta.x) < 6 && Math.abs(o.solta.y - j.solta.y) < 6)) { j.solta.x += 28; j.solta.y += 28 }
    vistos.push(j)
    j.z = ++topo
  }
  const f = ativa()
  if (f) f.z = ++topo
}

export function prender(): void {
  estado.modo = 'ligada'
  for (const j of todas()) {
    j.cheia = ''
    j.minimizada = false
  }
  for (let a = 0; a < AREAS; a++) if (!foco[a]) foco[a] = naArea(a)[0] ?? null
}

/** Tamanho da tela mudou: tudo no lugar, sem animação. */
export function medir(): void {
  if (estado.modo === 'comum') for (const j of todas()) if (!j.mexida) j.solta = programas[j.app].solta(tela.l, tela.a, tela.celular)
  for (let a = 0; a < AREAS; a++) {
    for (const [j, r] of lugares(a)) {
      j.flip?.cancel()
      j.flip = null
      colocar(j, r)
    }
  }
  marcar()
}
