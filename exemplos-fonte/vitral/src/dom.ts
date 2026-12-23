import { ICONES, type Icone } from './icones.ts'

type Filho = Node | string | number | false | null | undefined
type Props = Record<string, unknown>
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null, ...filhos: (Filho | Filho[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener)
    else if (k === 'style') e.style.cssText = String(v)
    else if (k in e && typeof v !== 'string') (e as unknown as Props)[k] = v
    else e.setAttribute(k, v === true ? '' : String(v))
  }
  for (const f of filhos.flat()) if (f !== false && f !== null && f !== undefined) e.append(f instanceof Node ? f : String(f))
  return e
}
const molde = document.createElement('template')
export function icone(nome: Icone | 'shield', lado = 16): SVGElement {
  molde.innerHTML = nome === 'shield'
    ? `<svg class="ico" width="${lado}" height="${lado}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM8.2 12.8 11 15.6l4.8-4.8-1.6-1.6-3.2 3.2-1.2-1.2z"/></svg>`
    : `<svg class="ico" width="${lado}" height="${lado}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome]}</svg>`
  return molde.content.firstElementChild!.cloneNode(true) as SVGElement
}
/** O anel de uso da barra de baixo: começa em cima e anda para a direita. Sem número, só o trilho. */
export function anel(pct: number | null, lado = 14, grossura = 1.75): SVGElement {
  const r = (lado - grossura) / 2, c = 2 * Math.PI * r, m = lado / 2
  molde.innerHTML = `<svg class="anel-uso" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}" fill="none" stroke-width="${grossura}" aria-hidden="true"><circle class="trilho" cx="${m}" cy="${m}" r="${r}"/>${pct ? `<circle class="cheio" cx="${m}" cy="${m}" r="${r}" stroke-linecap="round" stroke-dasharray="${(c * pct) / 100} ${c}" transform="rotate(-90 ${m} ${m})"/>` : ''}</svg>`
  return molde.content.firstElementChild!.cloneNode(true) as SVGElement
}
export const tecla = (t: string) => h('kbd', null, t)
export const teclas = (t: string) => t.split('+').map((x) => tecla(x))
export const celular = () => innerWidth < 760
export const sem = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const relogio = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` }
export const hora = (em: number) => new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
export const REPOSITORIO = 'https://github.com/VictorMenegate/vitral'
export function haQuanto(em: number): string {
  const m = Math.floor((Date.now() - em) / 60000)
  return m < 1 ? 'agora' : m < 60 ? `${m}\u202fmin` : m < 1440 ? `${Math.floor(m / 60)}\u202fh` : `${Math.floor(m / 1440)}\u202fd`
}
