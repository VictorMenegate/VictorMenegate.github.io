import { acoes } from './acoes.ts'
import { fecharBaloes } from './balao.ts'
import { mudo, somSimbolo } from './barra.ts'
import { CURVA, dois, h, painel, simb, texto, trocarSimb } from './dom.ts'
import { icone, type AppId } from './icones.ts'
import { abrir, arrumar, ativa, focar, minimizar, naArea, prender, programas, soltar, todas } from './janelas.ts'
import { avisar, estado, ouvir } from './nucleo.ts'
import { esforco, medirRecursos } from './recursos.ts'

// O "antes": um Windows comum, com barra de tarefas embaixo e janelas sobrepostas. E a chave que liga e desliga tudo.

const FIXOS: AppId[] = ['navegador', 'notas', 'calculadora', 'arquivos', 'terminal']

const inicio = h('button', { type: 'button', class: 'tb-b tb-inicio', 'aria-label': 'Iniciar', 'aria-expanded': 'false', onclick: () => alternarMenu() }, simb('apps', 25, true))
const centro = h('div', { class: 'tb-centro' })
const botoes = new Map<AppId, HTMLButtonElement>()
const relH = h('span', null)
const relD = h('span', null)
const icSom = simb('volume_up', 17)
export const barraTarefas = h('footer', { id: 'tb', 'aria-label': 'Barra de tarefas' }, centro,
  h('div', { class: 'tb-fim' }, simb('expand_less', 18), h('button', { type: 'button', class: 'tb-sis', 'aria-label': 'Volume', onclick: mudo }, simb('wifi', 17), icSom, simb('battery_5_bar', 17)), h('div', { class: 'tb-rel' }, relH, relD)))
centro.append(inicio)

function botao(a: AppId): HTMLButtonElement {
  let b = botoes.get(a)
  if (!b) {
    b = h('button', { type: 'button', class: 'tb-b', 'data-app': a, 'data-dica': programas[a].nome, 'aria-label': programas[a].nome, onclick: () => usar(a) }, icone(a, 26))
    botoes.set(a, b)
    centro.append(b)
  }
  return b
}

function usar(a: AppId): void {
  const js = todas().filter((j) => j.app === a)
  const visiveis = js.filter((j) => !j.minimizada)
  const f = ativa()
  if (!js.length || !visiveis.length) abrir(a)
  else if (visiveis.length === 1 && f === visiveis[0]) minimizar(f)
  else {
    // Várias do mesmo programa: cada clique traz a próxima para a frente.
    const v = visiveis.sort((x, y) => x.z - y.z)[0]!
    focar(v)
    avisar('janelas')
  }
}

ouvir(['janelas', 'modo'], () => {
  for (const a of FIXOS) botao(a)
  const f = ativa()
  for (const a of new Set([...FIXOS, ...todas().map((j) => j.app), ...botoes.keys()])) {
    const n = todas().filter((j) => j.app === a).length
    if (!n && !FIXOS.includes(a)) { botoes.get(a)?.remove(); botoes.delete(a); continue }
    const b = botao(a)
    b.classList.toggle('aberto', n > 0)
    b.classList.toggle('sim', f?.app === a)
  }
})
ouvir(['relogio', 'modo'], () => {
  const d = new Date()
  texto(relH, `${dois(d.getHours())}:${dois(d.getMinutes())}`)
  texto(relD, d.toLocaleDateString('pt-BR'))
})
ouvir(['volume', 'modo'], () => trocarSimb(icSom, somSimbolo()))

// Menu Iniciar -------------------------------------------------------------------------------------

const grade = h('div', { class: 'mi-grade' })
export const menuIniciar = h('div', { id: 'menu-iniciar', role: 'dialog', 'aria-label': 'Iniciar' }, h('h3', null, 'Fixados'), grade,
  h('button', { type: 'button', class: 'mi-ligar', onclick: () => acoes.ligar() }, simb('toolbar', 19), 'Ligar a interface do Linux'))
const pm = painel(menuIniciar, { opacity: 0, transform: 'translate(-50%, 40px)' }, { entra: 260, sai: 140 })
function alternarMenu(): void {
  if (pm.aberto()) return fecharMenu()
  grade.replaceChildren(...(Object.keys(programas) as AppId[]).map((a) => h('button', { type: 'button', onclick: () => { fecharMenu(); abrir(a) } }, icone(a, 32), h('span', null, programas[a].nome))))
  pm.abrir()
  inicio.setAttribute('aria-expanded', 'true')
}
function fecharMenu(): void { pm.fechar(); inicio.setAttribute('aria-expanded', 'false') }
export const alternarIniciar = alternarMenu
/** Para o Esc: diz se havia menu aberto. */
export function fecharIniciar(): boolean {
  const era = pm.aberto()
  if (era) fecharMenu()
  return era
}
addEventListener('pointerdown', (e) => { const t = e.target as Node; if (pm.aberto() && !menuIniciar.contains(t) && !inicio.contains(t)) fecharMenu() }, true)

// Ligar e desligar ---------------------------------------------------------------------------------

const enche = h('i', null)
export const chave = h('button', { type: 'button', id: 'ligar', onclick: () => acoes.ligar() }, enche, simb('toolbar', 20), h('span', null, 'Ligar a interface do Linux'))

let automatico = 0
/** Liga sozinha depois de um instante, para o antes e o depois aparecerem sem precisar de clique. */
export function ligarSozinha(ms: number): void {
  chave.style.setProperty('--espera', `${ms}ms`)
  chave.classList.add('contando')
  automatico = window.setTimeout(() => {
    // Quadro escondido (aba em segundo plano) espera a pessoa chegar para mostrar a troca.
    if (document.hidden) { document.addEventListener('visibilitychange', () => ligarSozinha(500), { once: true }); return }
    acoes.ligar()
  }, ms)
}
/** Mexeu numa janela ou na barra de tarefas antes da hora: a troca espera pelo botão. */
export function cancelarSozinha(): void {
  clearTimeout(automatico)
  chave.classList.remove('contando')
}
barraTarefas.addEventListener('pointerdown', cancelarSozinha)

acoes.ligar = () => {
  if (estado.modo === 'ligada') return
  cancelarSozinha()
  if (pm.aberto()) fecharMenu()
  prender()
  document.documentElement.classList.replace('comum', 'ligada')
  esforco(40)
  medirRecursos()
  arrumar({ duracao: 640, curva: CURVA.entra, escada: 40 })
  avisar('modo', 'janelas', 'area')
}

acoes.desligar = () => {
  if (estado.modo === 'comum') return
  fecharBaloes()
  soltar()
  document.documentElement.classList.replace('ligada', 'comum')
  arrumar({ duracao: 520, curva: CURVA.entra, escada: 30 })
  avisar('modo', 'janelas', 'area')
}

export const recarregarTudo = (): void => {
  const r = document.documentElement.classList
  r.add('recarregando')
  setTimeout(() => { r.remove('recarregando'); for (const j of naArea(estado.area)) j.el.style.transform = 'scale(.97)'; arrumar({ duracao: 420, escada: 40 }) }, 420)
}

export const bVoltar = h('button', { type: 'button', class: 'k-voltar', onclick: () => acoes.desligar() }, simb('desktop_windows', 17), h('span', null, 'Voltar ao Windows comum'))
