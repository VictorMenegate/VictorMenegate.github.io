import { emLinha, usoCompleto } from './partes.ts'
import { projeto } from './projetos.ts'

const el = document.getElementById('exemplo')!
const $ = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!
const folha = $('.exemplo-folha'), mais = $<HTMLButtonElement>('.exemplo-mais')
let aberto: string | null = null

/** Escreve a faixa de cima: o que é, onde é usado e como voltar. */
export function pintarFaixa(id: string, volta: string) {
  const p = projeto(id)!
  $('#exemplo-nome').textContent = p.nome
  $('#exemplo-pilha').textContent = emLinha(p.pilha)
  $('#exemplo-faz').textContent = p.faz
  $('#exemplo-uso').textContent = usoCompleto(p)
  $('.volta span').textContent = volta
  const codigo = $<HTMLAnchorElement>('.exemplo-codigo'), site = $<HTMLAnchorElement>('.exemplo-site')
  codigo.hidden = !p.codigo; if (p.codigo) codigo.href = p.codigo
  site.hidden = !p.site; if (p.site) site.href = p.site
  $<HTMLAnchorElement>('.exemplo-aba').href = `./exemplos/${id}/index.html`
  abreMais(false)
}
function abreMais(sim: boolean) { el.toggleAttribute('data-mais', sim); mais.setAttribute('aria-expanded', String(sim)); mais.textContent = sim ? 'Menos' : 'Sobre' }
mais.addEventListener('click', () => abreMais(!el.hasAttribute('data-mais')))

const pedidos = new Set<string>()
/** Vai buscando os arquivos do exemplo quando a pessoa mostra interesse no planeta: no fim do mergulho eles já estão no cache do navegador. */
export async function adiantarExemplo(id: string) {
  if (pedidos.has(id) || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
  pedidos.add(id)
  const base = new URL(`./exemplos/${id}/index.html`, location.href), pega = (u: URL) => fetch(u, { priority: 'low' }).then((r) => r.ok ? r.text() : '').catch(() => '')
  const html = await pega(base)
  for (const [, u] of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(\.[^"]+\.(?:js|css|wasm))"/g)) void pega(new URL(u, base))
}

export function abrirExemplo(id: string, pronto: () => void) {
  if (aberto === id) return
  fecharExemplo()
  aberto = id
  const p = projeto(id)!
  // Quadro novo a cada abertura, já com o endereço: trocar o src de um iframe existente cria uma volta a mais no histórico.
  const q = document.createElement('iframe')
  q.title = `Exemplo de ${p.nome}`
  q.src = `./exemplos/${id}/index.html`
  q.addEventListener('load', () => { if (aberto === id) { el.dataset.pronto = ''; pronto() } }, { once: true })
  folha.replaceChildren(q)
}

export function fecharExemplo() {
  if (!aberto) return
  aberto = null
  delete el.dataset.pronto
  const q = folha.firstElementChild
  // Desmontar um app inteiro trava a página por um instante: fica para depois do voo de volta.
  setTimeout(() => { q?.remove() }, 2200)
}
