import { LETRA, type Simbolo } from './simbolos.ts'

// Ajudantes de DOM. Sem framework: cada função devolve um elemento de verdade.

type Filho = Node | string | number | false | null | undefined
type Props = Record<string, unknown>

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props | null,
  ...filhos: (Filho | Filho[])[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener)
    else if (k === 'style') e.style.cssText = String(v)
    else if (k in e && typeof v !== 'string') (e as unknown as Props)[k] = v
    else e.setAttribute(k, v === true ? '' : String(v))
  }
  for (const f of filhos.flat()) {
    if (f !== false && f !== null && f !== undefined) e.append(f instanceof Node ? f : String(f))
  }
  return e
}

/** Ícone da fonte recortada. O nome fica no atributo para os testes e para trocar depois. */
export function simb(nome: Simbolo, tamanho = 20, cheio = false): HTMLSpanElement {
  const e = h('span', { class: 'simb', 'aria-hidden': 'true' })
  e.style.fontSize = `${tamanho}px`
  trocarSimb(e, nome)
  if (cheio) e.classList.add('cheio')
  else if (tamanho >= 36) e.classList.add('fino')
  return e
}

export function trocarSimb(e: HTMLElement, nome: Simbolo): void {
  if (e.dataset['s'] === nome) return
  e.dataset['s'] = nome
  e.textContent = LETRA[nome]
}

/** Botão só com ícone, sempre com nome para leitor de tela. */
export function botaoSimb(nome: Simbolo, rotulo: string, clique: (e: MouseEvent) => void, tamanho = 20, classe = ''): HTMLButtonElement {
  return h('button', { type: 'button', class: `bs ${classe}`, 'aria-label': rotulo, 'data-dica': rotulo, onclick: clique }, simb(nome, tamanho))
}

export const texto = (e: HTMLElement, t: string): void => { if (e.textContent !== t) e.textContent = t }

export const limitar = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v))

export const dois = (n: number): string => String(n).padStart(2, '0')

/** Texto sem acento e em minúsculas, para comparar na busca. */
export const simples = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Movimento --------------------------------------------------------------------------------------

const calmo = matchMedia('(prefers-reduced-motion: reduce)')
export const semMovimento = (): boolean => calmo.matches

/** As curvas do tema original (as "expressivas" do Material 3). */
export const CURVA = {
  rapida: 'cubic-bezier(.42,1.67,.21,.9)',
  padrao: 'cubic-bezier(.38,1.21,.22,1)',
  lenta: 'cubic-bezier(.39,1.29,.35,.98)',
  efeito: 'cubic-bezier(.34,.8,.34,1)',
  entra: 'cubic-bezier(.05,.7,.1,1)',
  sai: 'cubic-bezier(.3,0,.8,.15)',
  menu: 'cubic-bezier(.1,1,0,1)',
  janela: 'cubic-bezier(.22,.8,.2,1)',
} as const

export function animar(e: Element, quadros: Keyframe[], duracao: number, curva: string = CURVA.entra, opcoes: KeyframeAnimationOptions = {}): Animation {
  return e.animate(quadros, { duration: semMovimento() ? 1 : duracao, easing: curva, fill: 'backwards', ...opcoes, ...(semMovimento() ? { delay: 0 } : {}) })
}

/** Espera a animação sem estourar erro quando ela é cancelada no meio. */
export const fim = (a: Animation): Promise<boolean> => a.finished.then(() => true, () => false)

/** Abre um painel: visível já, com a animação de entrada; fecha com a de saída e só depois some. */
export function painel(e: HTMLElement, de: Keyframe, tempos: { entra?: number; sai?: number; curvaEntra?: string } = {}) {
  let aberto = false
  let atual: Animation | null = null
  e.hidden = true
  const parado: Keyframe = { opacity: 1, transform: 'none' }
  return {
    aberto: () => aberto,
    abrir() {
      if (aberto) return
      aberto = true
      e.hidden = false
      e.inert = false
      atual?.cancel()
      atual = animar(e, [de, parado], tempos.entra ?? 300, tempos.curvaEntra ?? CURVA.entra)
    },
    fechar() {
      if (!aberto) return
      aberto = false
      e.inert = true
      atual?.cancel()
      const a = animar(e, [parado, de], tempos.sai ?? 170, CURVA.sai, { fill: 'both' })
      atual = a
      void fim(a).then((ok) => {
        if (!ok || aberto) return
        e.hidden = true
        a.cancel()
      })
    },
  }
}
