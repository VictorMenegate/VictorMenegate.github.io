import { projeto } from './projetos.ts'

const el = document.getElementById('exemplo')!
const folha = el.querySelector<HTMLElement>('.exemplo-folha')!
const nome = document.getElementById('exemplo-nome')!
const aba = el.querySelector<HTMLAnchorElement>('.exemplo-aba')!
let aberto: string | null = null

export function abrirExemplo(id: string, pronto: () => void) {
  if (aberto === id) return
  fecharExemplo()
  aberto = id
  const p = projeto(id)!, url = `./exemplos/${id}/index.html`
  nome.textContent = p.nome
  aba.href = url
  // Quadro novo a cada abertura, já com o endereço: trocar o src de um iframe existente cria uma volta a mais no histórico.
  const q = document.createElement('iframe')
  q.title = `Exemplo de ${p.nome}`
  q.src = url
  q.addEventListener('load', () => { el.dataset.pronto = ''; pronto() }, { once: true })
  folha.replaceChildren(q)
}

export function fecharExemplo() {
  if (!aberto) return
  aberto = null
  delete el.dataset.pronto
  const q = folha.firstElementChild
  // Espera a folha se recolher para o app não sumir no meio do movimento.
  setTimeout(() => { q?.remove() }, 360)
}
