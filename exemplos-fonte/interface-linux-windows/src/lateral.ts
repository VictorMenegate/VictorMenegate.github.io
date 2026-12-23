import { acoes } from './acoes.ts'
import { calarCanto, cartaoAviso, dispensar, guardados, notificar } from './avisos.ts'
import { bRede, ligadoHa, mudo, somSimbolo } from './barra.ts'
import { CURVA, animar, botaoSimb, dois, h, painel, simb, texto, trocarSimb } from './dom.ts'
import { adicionar, apagar, marcarFeita, pendentes, tarefas } from './fazer.ts'
import { abrir } from './janelas.ts'
import { avisar, estado, ouvir, tela } from './nucleo.ts'
import { creditos } from './programas/ajustes.ts'
import { dataCurta } from './relogio.ts'
import type { Simbolo } from './simbolos.ts'
import { alinharVidro } from './vidro.ts'

// A lateral direita (Super N): 445 de largura, alternadores, volume e brilho, avisos e o bloco de baixo.

// Topo ---------------------------------------------------------------------------------------------

const ligado = h('span', null)
const bEditar = botaoSimb('edit', 'Mostrar ou esconder volume e brilho', () => ajustes.classList.toggle('some'), 22)
const topo = h('div', { class: 'l-topo' },
  h('p', { class: 'l-ligado' }, simb('desktop_windows', 21), ligado),
  h('div', { class: 'l-botoes' }, bEditar,
    botaoSimb('restart_alt', 'Recarregar a interface', () => { fecharLateral(); recarregar() }, 22),
    botaoSimb('settings', 'Configurações', () => { fecharLateral(); abrir('ajustes') }, 22),
    botaoSimb('power_settings_new', 'Sessão', () => { fecharLateral(); acoes.sessao() }, 22)))

let recarregar = (): void => {}
export const aoRecarregar = (f: () => void): void => { recarregar = f }

// Alternadores -------------------------------------------------------------------------------------

function alternador(nome: string, clique: () => void) {
  const ic = simb('lan', 22)
  const st = h('small', null)
  const e = h('button', { type: 'button', class: 'l-alt', onclick: clique }, h('span', { class: 'l-alt-ic' }, ic), h('span', { class: 'l-alt-t' }, h('strong', null, nome), st))
  return { e, por(s: Simbolo, estadoT: string, sim: boolean) {
    trocarSimb(ic, s)
    ic.classList.toggle('cheio', sim)
    texto(st, estadoT)
    e.classList.toggle('sim', sim)
    e.setAttribute('aria-pressed', String(sim))
    e.setAttribute('aria-label', `${nome}: ${estadoT}`)
  } }
}
const aRede = alternador('Internet', () => { estado.rede = !estado.rede; avisar('rede') })
const aBlue = alternador('Bluetooth', () => { estado.bluetooth = !estado.bluetooth; avisar('bluetooth') })
const icMudo = simb('volume_up', 24, true)
const bMudo = h('button', { type: 'button', class: 'l-alt so', onclick: mudo }, icMudo)

ouvir(['rede', 'modo'], () => aRede.por(estado.rede ? 'lan' : 'signal_disconnected', estado.rede ? 'Ethernet' : 'Desligada', estado.rede))
ouvir(['bluetooth', 'modo'], () => aBlue.por(estado.bluetooth ? 'bluetooth' : 'bluetooth_disabled', estado.bluetooth ? 'Ligado' : 'Não conectado', estado.bluetooth))
ouvir(['volume', 'modo'], () => {
  trocarSimb(icMudo, somSimbolo())
  bMudo.classList.toggle('sim', !estado.mudo)
  bMudo.setAttribute('aria-pressed', String(!estado.mudo))
  bMudo.setAttribute('aria-label', estado.mudo ? 'Som: mudo' : 'Som: ligado')
})

function controle(s: Simbolo, nome: string, min: number, ler: () => number, por: (v: number) => void) {
  const ic = simb(s, 20, true)
  const c = h('input', { type: 'range', min: String(min), max: '100', step: '1', 'aria-label': nome })
  c.addEventListener('input', () => por(Number(c.value)))
  const e = h('label', { class: 'l-controle' }, h('span', { class: 'l-trilho' }, h('i', null), h('b', null), h('i', null)), ic, c)
  return { ic, mostrar() { c.value = String(ler()); e.style.setProperty('--v', String((ler() - min) / (100 - min))) }, e }
}
const cBri = controle('light_mode', 'Brilho', 10, () => estado.brilho, (v) => { estado.brilho = v; avisar('brilho') })
const cVol = controle('volume_up', 'Volume', 0, () => (estado.mudo ? 0 : estado.volume), (v) => { estado.volume = v; estado.mudo = false; avisar('volume') })
ouvir(['brilho', 'modo'], cBri.mostrar)
ouvir(['volume', 'modo'], () => { cVol.mostrar(); trocarSimb(cVol.ic, somSimbolo()) })
const ajustes = h('div', { class: 'l-controles' }, cBri.e, cVol.e)
const quadroAlt = h('section', { class: 'l-quadro l-alts', 'aria-label': 'Alternadores' }, h('div', { class: 'l-grade' }, aRede.e, aBlue.e, bMudo), ajustes)

// Avisos -------------------------------------------------------------------------------------------

// O sino mora numa forma arredondada em cima e ondulada embaixo.
const sino = h('span', { 'aria-hidden': 'true' })
sino.innerHTML = '<svg viewBox="0 0 80 78" width="80" height="78"><path d="M40 0C62 0 78 17 78 39v23c0 9-6 15-13 15-5 0-8-2-12-4.6-8-4.6-18-4.6-26 0C23 75 20 77 15 77 8 77 2 71 2 62V39C2 17 18 0 40 0Z" fill="currentColor"/></svg>'
sino.append(simb('notifications_active', 46))
const listaAvisos = h('div', { class: 'l-avisos', 'data-rola': '' })
const contagem = h('span', { class: 'l-conta' })
const bSilencio = botaoSimb('notifications_paused', 'Não perturbe', () => { estado.silencio = !estado.silencio; avisar('avisos') }, 20)
const quadroAvisos = h('section', { class: 'l-quadro l-meio', 'aria-label': 'Avisos' }, listaAvisos,
  h('div', { class: 'l-avisos-pe' }, bSilencio, contagem, botaoSimb('delete_sweep', 'Limpar avisos', () => dispensar(), 20)))
ouvir(['avisos', 'modo'], () => {
  listaAvisos.classList.toggle('vazia', !guardados.length)
  quadroAvisos.classList.toggle('sem', !guardados.length)
  listaAvisos.replaceChildren(...(guardados.length ? guardados.map((a) => cartaoAviso(a, () => dispensar(a.id))) : [h('div', { class: 'l-nada' }, sino, 'Nada')]))
  texto(contagem, `${guardados.length} ${guardados.length === 1 ? 'notificação' : 'notificações'}`)
  bSilencio.classList.toggle('sim', estado.silencio)
  bSilencio.setAttribute('aria-pressed', String(estado.silencio))
})

// Calendário ---------------------------------------------------------------------------------------

let meses = 0
const calNome = h('button', { type: 'button', class: 'c-nome', 'data-dica': 'Voltar para hoje', onclick: () => { meses = 0; calendario() } })
const calDias = h('div', { class: 'c-dias' })
const cal = h('div', { class: 'l-cal' },
  h('div', { class: 'c-topo' }, calNome, botaoSimb('chevron_left', 'Mês anterior', () => { meses--; calendario() }, 20), botaoSimb('chevron_right', 'Próximo mês', () => { meses++; calendario() }, 20)),
  h('div', { class: 'c-semana', 'aria-hidden': 'true' }, ['Se', 'Te', 'Qu', 'Qu', 'Se', 'Sá', 'Do'].map((d) => h('span', null, d))),
  calDias)
cal.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) < 20) return; meses += e.deltaY > 0 ? 1 : -1; calendario() }, { passive: false })

function calendario(): void {
  const hoje = new Date()
  const mes = new Date(hoje.getFullYear(), hoje.getMonth() + meses, 1)
  texto(calNome, `${meses ? '• ' : ''}${mes.toLocaleDateString('pt-BR', { month: 'long' })} ${mes.getFullYear()}`)
  const antes = (mes.getDay() + 6) % 7
  calDias.replaceChildren(...Array.from({ length: 42 }, (_, i) => {
    const d = new Date(mes.getFullYear(), mes.getMonth(), 1 - antes + i)
    const eHoje = d.toDateString() === hoje.toDateString()
    return h('span', { class: `${d.getMonth() !== mes.getMonth() ? 'fora' : ''}${eHoje ? ' hoje' : ''}`, 'aria-current': eHoje ? 'date' : null }, String(d.getDate()))
  }))
}

// A fazer ------------------------------------------------------------------------------------------

let feitas = false
const abaA = h('button', { type: 'button', role: 'tab', onclick: () => { feitas = false; listar() } }, simb('done_outline', 18), 'Inacabado')
const abaF = h('button', { type: 'button', role: 'tab', onclick: () => { feitas = true; listar() } }, simb('check', 18), 'Feito')
const itens = h('ul', { class: 'f-lista', 'data-rola': '' })
const novo = h('input', { type: 'text', placeholder: 'Descrição da tarefa', 'aria-label': 'Descrição da tarefa', maxLength: 120 })
const caixaNova = h('form', { class: 'f-nova', hidden: true }, h('strong', null, 'Adicionar tarefa'), novo,
  h('div', null, h('button', { type: 'button', onclick: () => fecharNova() }, 'Cancelar'), h('button', { type: 'submit' }, 'Adicionar')))
const fazer = h('div', { class: 'l-fazer' }, h('div', { class: 'f-abas', role: 'tablist' }, abaA, abaF), itens,
  h('button', { type: 'button', class: 'f-mais', 'aria-label': 'Adicionar tarefa', onclick: () => { caixaNova.hidden = false; novo.focus() } }, simb('add', 26)), caixaNova)
function fecharNova(): void { caixaNova.hidden = true; novo.value = '' }
caixaNova.addEventListener('submit', (e) => { e.preventDefault(); adicionar(novo.value); feitas = false; fecharNova() })
caixaNova.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fecharNova() } })

function listar(): void {
  abaA.classList.toggle('sim', !feitas)
  abaF.classList.toggle('sim', feitas)
  const ts = tarefas.filter((t) => t.feita === feitas)
  itens.replaceChildren(...(ts.length ? ts.map((t) => h('li', null, h('span', null, t.texto),
    botaoSimb(feitas ? 'remove_done' : 'check', feitas ? 'Desfazer' : 'Concluir', () => marcarFeita(t.id, !t.feita), 18),
    botaoSimb('delete_forever', 'Apagar', () => apagar(t.id), 18))) : [h('li', { class: 'f-nada' }, simb(feitas ? 'done_outline' : 'check', 40), feitas ? 'Tarefas finalizadas virão para cá' : 'Nada aqui!')]))
}
ouvir(['tarefas', 'modo'], listar)

// Timer --------------------------------------------------------------------------------------------

const FOCO = 25 * 60
const PAUSA = 5 * 60
const pomo = { resta: FOCO, foco: true, anda: false, ciclo: 1 }
const cron = { ms: 0, desde: 0, anda: false }
let modoCron = false
let batida = 0
const tValor = h('strong', null)
const tFase = h('span', null)
const tAnel = h('div', { class: 't-anel' }, tValor, tFase)
const tIr = h('button', { type: 'button', class: 't-ir', onclick: () => alternarTimer() })
const tZera = h('button', { type: 'button', onclick: () => { if (modoCron) { cron.ms = 0; cron.anda = false } else Object.assign(pomo, { resta: FOCO, foco: true, anda: false, ciclo: 1 }); timer() } }, 'Redefinir')
const abaP = h('button', { type: 'button', role: 'tab', onclick: () => { modoCron = false; timer() } }, simb('schedule', 18), 'Pomodoro')
const abaC = h('button', { type: 'button', role: 'tab', onclick: () => { modoCron = true; timer() } }, simb('timer', 18), 'Cronômetro')
const tempo = h('div', { class: 'l-timer' }, h('div', { class: 'f-abas', role: 'tablist' }, abaP, abaC), tAnel, h('div', { class: 't-botoes' }, tIr, tZera))

function alternarTimer(): void {
  if (modoCron) {
    if (cron.anda) cron.ms += Date.now() - cron.desde
    cron.desde = Date.now()
    cron.anda = !cron.anda
  } else pomo.anda = !pomo.anda
  timer()
}
function timer(): void {
  abaP.classList.toggle('sim', !modoCron)
  abaC.classList.toggle('sim', modoCron)
  const anda = modoCron ? cron.anda : pomo.anda
  texto(tIr, anda ? 'Pausar' : (modoCron ? cron.ms > 0 : pomo.resta < (pomo.foco ? FOCO : PAUSA)) ? 'Continuar' : 'Iniciar')
  tIr.classList.toggle('sim', !anda)
  if (modoCron) {
    const ms = cron.ms + (cron.anda ? Date.now() - cron.desde : 0)
    texto(tValor, `${dois(Math.floor(ms / 60_000))}:${dois(Math.floor(ms / 1000) % 60)}`)
    texto(tFase, dois(Math.floor(ms / 10) % 100))
    tAnel.style.setProperty('--v', String((ms % 60_000) / 600))
  } else {
    texto(tValor, `${dois(Math.floor(pomo.resta / 60))}:${dois(pomo.resta % 60)}`)
    texto(tFase, pomo.foco ? `Foco, ciclo ${pomo.ciclo}` : 'Pausa')
    tAnel.style.setProperty('--v', String((pomo.resta / (pomo.foco ? FOCO : PAUSA)) * 100))
  }
  const rapido = modoCron && cron.anda && p.aberto()
  clearInterval(batida)
  if (pomo.anda || rapido) batida = window.setInterval(bater, rapido ? 50 : 1000)
}
let ultimoSegundo = 0
function bater(): void {
  const agora = Math.floor(Date.now() / 1000)
  if (pomo.anda && agora !== ultimoSegundo) {
    ultimoSegundo = agora
    if (--pomo.resta <= 0) {
      if (!pomo.foco) pomo.ciclo++
      pomo.foco = !pomo.foco
      pomo.resta = pomo.foco ? FOCO : PAUSA
      notificar({ titulo: pomo.foco ? 'De volta ao foco' : 'Hora da pausa', texto: pomo.foco ? '25 minutos.' : '5 minutos.', simbolo: 'timer' })
    }
  }
  timer()
}

// Bloco de baixo -----------------------------------------------------------------------------------

type Aba = 'cal' | 'fazer' | 'timer' | 'sobre'
let aba: Aba = 'cal'
const sobre = h('div', { class: 'l-sobre' }, h('h3', null, 'Sobre'), creditos())
const ABAS: [Aba, string, Simbolo, HTMLElement][] = [['cal', 'Calendário', 'calendar_month', cal], ['fazer', 'A Fazer', 'done_outline', fazer], ['timer', 'Timer', 'schedule', tempo], ['sobre', 'Sobre', 'info', sobre]]
const palco = h('div', { class: 'l-palco' }, ABAS.map(([, , , e]) => e))
const trilho = h('div', { class: 'l-trilho-abas', role: 'tablist' }, ABAS.map(([a, n, s]) => h('button', { type: 'button', role: 'tab', 'data-aba': a, onclick: () => { aba = a; trocarAba(true) } }, h('span', null, simb(s, 23)), n)))
const resumo = h('span', { class: 'l-resumo' })
const bDobra = botaoSimb('expand_more', 'Recolher', () => { baixo.classList.toggle('dobrado'); dobra() }, 22, 'l-dobra')
const baixo = h('section', { class: 'l-quadro l-baixo', 'aria-label': 'Calendário, tarefas e timer' }, h('div', { class: 'l-lado' }, bDobra, trilho), palco, resumo)
function dobra(): void {
  const d = baixo.classList.contains('dobrado')
  trocarSimb(bDobra.firstElementChild as HTMLElement, d ? 'expand_less' : 'expand_more')
  bDobra.setAttribute('aria-label', d ? 'Expandir' : 'Recolher')
  bDobra.setAttribute('data-dica', d ? 'Expandir' : 'Recolher')
}
function trocarAba(anima: boolean): void {
  for (const [a, , , e] of ABAS) e.hidden = a !== aba
  for (const b of trilho.children) { const s = (b as HTMLElement).dataset['aba'] === aba; b.classList.toggle('sim', s); b.setAttribute('aria-selected', String(s)); b.querySelector('.simb')?.classList.toggle('cheio', s) }
  const e = ABAS.find(([a]) => a === aba)?.[3]
  if (anima && e) animar(e, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 240, CURVA.entra)
  if (aba === 'timer') timer()
}
ouvir(['tarefas', 'relogio', 'modo'], () => {
  const n = pendentes().length
  texto(resumo, `${dataCurta()}  •  ${n} ${n === 1 ? 'tarefa' : 'tarefas'}`)
  texto(ligado, `Ligado há ${ligadoHa()}`)
  if (p.aberto()) calendario()
})
trocarAba(false)
timer()

// Abrir e fechar -----------------------------------------------------------------------------------

export const lateral = h('aside', { id: 'lateral', class: 'vidro', 'aria-label': 'Lateral' }, topo, quadroAlt, quadroAvisos, baixo)
const p = painel(lateral, { opacity: 0, transform: 'translateX(48px)' }, { entra: 340, sai: 180 })
export const lateralAberta = p.aberto

export function abrirLateral(qual?: Aba): void {
  if (estado.modo !== 'ligada') return
  if (qual) aba = qual
  meses = 0
  calendario()
  texto(ligado, `Ligado há ${ligadoHa()}`)
  // Em tela baixa demais o bloco de baixo começa recolhido.
  if (!p.aberto()) baixo.classList.toggle('dobrado', !qual && tela.a < 520)
  dobra()
  trocarAba(false)
  calarCanto(true)
  p.abrir()
  alinharVidro(lateral)
  bRede.classList.add('sim')
}
export function fecharLateral(): void {
  if (!p.aberto()) return
  calarCanto(false)
  p.fechar()
  bRede.classList.remove('sim')
  timer()
}
acoes.lateral = () => { if (p.aberto()) fecharLateral(); else abrirLateral() }

ouvir('tela', () => { if (p.aberto()) alinharVidro(lateral) })
ouvir('modo', () => { if (estado.modo !== 'ligada') fecharLateral() })
addEventListener('pointerdown', (e) => {
  const t = e.target as Element
  if (p.aberto() && !lateral.contains(t) && !t.closest('#barra, #aviso, #avisos, #baloes, #teclas')) fecharLateral()
}, true)
