import { h } from './dom.ts'

// Ícones de programa desenhados para este exemplo. Nenhum logotipo de terceiros.

export type AppId = 'calculadora' | 'notas' | 'navegador' | 'arquivos' | 'terminal' | 'ajustes' | 'tarefas'

function engrenagem(cx: number, cy: number, fora: number, dentro: number, dentes: number): string {
  const p: string[] = []
  for (let i = 0; i < dentes; i++) {
    const passo = (Math.PI * 2) / dentes
    const a = i * passo - passo / 2
    const ponto = (r: number, x: number) => `${(cx + r * Math.cos(x)).toFixed(2)} ${(cy + r * Math.sin(x)).toFixed(2)}`
    p.push(`${i ? 'L' : 'M'}${ponto(dentro, a + passo * 0.12)}L${ponto(fora, a + passo * 0.27)}L${ponto(fora, a + passo * 0.73)}L${ponto(dentro, a + passo * 0.88)}`)
  }
  return p.join('') + 'Z'
}

const DESENHO: Record<AppId, string> = {
  calculadora: `
    <rect x="8.5" y="4" width="31" height="40" rx="7.5" fill="url(#ic-calc)"/>
    <rect x="13.5" y="9" width="21" height="9.5" rx="2.8" fill="#dcf1ff"/>
    <path d="M27 11.4v4.7M31 11.4v4.7" stroke="#2d6d9c" stroke-width="1.9" stroke-linecap="round"/>
    <g fill="#fff"><circle cx="16.6" cy="24.8" r="2.5"/><circle cx="24" cy="24.8" r="2.5"/><circle cx="16.6" cy="31.6" r="2.5"/><circle cx="24" cy="31.6" r="2.5"/><circle cx="16.6" cy="38.2" r="2.2"/><circle cx="24" cy="38.2" r="2.2"/></g>
    <circle cx="31.4" cy="24.8" r="2.5" fill="#9fdcff"/><rect x="28.9" y="29.1" width="5" height="11.3" rx="2.5" fill="#ffc766"/>`,
  notas: `
    <rect x="8" y="5" width="30" height="38" rx="6.5" fill="url(#ic-nota)"/>
    <path d="M8 14v-2.5A6.5 6.5 0 0 1 14.5 5h17A6.5 6.5 0 0 1 38 11.5V14z" fill="#2aa7ad"/>
    <path d="M14 21h18M14 27h15M14 33h9" stroke="#8ba6b5" stroke-width="2.4" stroke-linecap="round"/>
    <g transform="rotate(42 35 33)"><rect x="32" y="19.5" width="6.4" height="17" rx="1.6" fill="#f7b545"/><rect x="32" y="19.5" width="6.4" height="4" rx="1.6" fill="#e2726b"/><path d="M32 36.5h6.4L35.2 43z" fill="#39424a"/></g>`,
  navegador: `
    <circle cx="23.5" cy="23.5" r="19.5" fill="url(#ic-nav)"/>
    <g fill="none" stroke="#fff" stroke-opacity=".74" stroke-width="2"><ellipse cx="23.5" cy="23.5" rx="8.2" ry="19.5"/><path d="M5.2 17.5h36.6M5.2 29.5h36.6"/></g>
    <path d="M27 27.5 44.5 33.2 37 36.6 33.4 44z" fill="#fff" stroke="#23529b" stroke-width="2.2" stroke-linejoin="round"/>`,
  arquivos: `
    <path d="M4.5 13.5a5 5 0 0 1 5-5h9a5 5 0 0 1 3.6 1.5l3.4 3.5h13a5 5 0 0 1 5 5V24h-39z" fill="#e09a2e"/>
    <rect x="9.5" y="14.5" width="29" height="14" rx="2.6" fill="#fffaf0"/>
    <path d="M4.5 23a4.5 4.5 0 0 1 4.5-4.5h30a4.5 4.5 0 0 1 4.5 4.5v13a5 5 0 0 1-5 5h-29a5 5 0 0 1-5-5z" fill="url(#ic-pasta)"/>
    <path d="M11.5 34.5h10" stroke="#b9750f" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>`,
  terminal: `
    <rect x="4" y="7" width="40" height="34" rx="8.5" fill="url(#ic-term)"/>
    <path d="M4 15.5A8.5 8.5 0 0 1 12.5 7h23a8.5 8.5 0 0 1 8.5 8.5z" fill="#465564"/>
    <path d="m12.5 21.8 6.2 5.2-6.2 5.2" fill="none" stroke="#7fe3b8" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M23.5 33.2h11" stroke="#d3e5f6" stroke-width="3.3" stroke-linecap="round"/>`,
  ajustes: `
    <rect x="4" y="4" width="40" height="40" rx="12" fill="url(#ic-aj)"/>
    <path d="${engrenagem(24, 24, 13.4, 10.2, 8)}" fill="#eef6fc" stroke="#eef6fc" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="24" cy="24" r="4.7" fill="#46627f"/>`,
  tarefas: `
    <rect x="4" y="6" width="40" height="36" rx="8.5" fill="url(#ic-tar)"/>
    <path d="M9.5 26.5h6l4.2-11 7 18.5 4.2-10.5h7.6" fill="none" stroke="#fff" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/>`,
}

const grad = (id: string, a: string, b: string): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`

/** Os degradês moram num SVG só, fora da vista: assim as cópias dos ícones continuam leves. */
export function defs(): HTMLElement {
  const d = h('div', { 'aria-hidden': 'true', style: 'position:absolute;width:0;height:0;overflow:hidden' })
  d.innerHTML = `<svg width="0" height="0"><defs>${[
    grad('ic-calc', '#4a93c6', '#265a86'), grad('ic-nota', '#ffffff', '#dbe7ef'), grad('ic-nav', '#58c4ff', '#2b62c9'),
    grad('ic-pasta', '#ffd976', '#f6b73d'), grad('ic-term', '#2b3541', '#11161c'), grad('ic-aj', '#7f9dbb', '#435e7a'),
    grad('ic-tar', '#4bb3e8', '#1f6bb0'),
  ].join('')}</defs></svg>`
  return d
}

export function icone(app: AppId, tamanho = 24): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.setAttribute('viewBox', '0 0 48 48')
  s.setAttribute('width', String(tamanho))
  s.setAttribute('height', String(tamanho))
  s.setAttribute('aria-hidden', 'true')
  s.classList.add('ic')
  s.innerHTML = DESENHO[app].replace(/>\s+</g, '><').trim()
  return s
}
