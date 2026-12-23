export const $ = <T extends Element = HTMLElement>(seletor: string, em: ParentNode = document) => em.querySelector<T>(seletor)!
export const $$ = <T extends Element = HTMLElement>(seletor: string, em: ParentNode = document) => [...em.querySelectorAll<T>(seletor)]

/** Cria um elemento. O texto entra sempre como texto: nada do que a pessoa escreve vira HTML. */
export function cria<K extends keyof HTMLElementTagNameMap>(nome: K, classe = '', texto?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(nome)
  if (classe) el.className = classe
  if (texto !== undefined) el.textContent = texto
  return el
}
export const botao = (classe: string, texto: string, aoTocar: () => void) => {
  const b = cria('button', classe, texto)
  b.type = 'button'
  b.addEventListener('click', aoTocar)
  return b
}
const calmo = matchMedia('(prefers-reduced-motion: reduce)')
export const semMovimento = () => calmo.matches
export const pausa = (ms: number) => new Promise<void>((ok) => setTimeout(ok, semMovimento() ? 0 : ms))
