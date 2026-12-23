import './estilo.css'
import { aoMudar, quandoTerminar } from './agente.ts'
import { celular, h, relogio } from './dom.ts'
import { app, aVista, chatDe, painelAtivo } from './estado.ts'
import { comecar } from './inicio.ts'
import { fundo } from './malha.ts'
import { aoMudarOTime } from './time.ts'
import { aoDesenhar, caber, redesenhar } from './ui/acoes.ts'
import { ligarTeclado } from './ui/atalhos.ts'
import { barra, desenharBarra } from './ui/barra.ts'
import { desenharTime, painelDoTime } from './ui/bots.ts'
import { vistaDe } from './ui/conversa.ts'
import { desenharDireita, direita } from './ui/direita.ts'
import { desenharIdeias, quadro } from './ui/ideias.ts'
import { estadoDoChat, Lateral } from './ui/lateral.ts'
import { desenharPaineis, fileira, vistaAtiva } from './ui/painel.ts'

const lateral = new Lateral()
const cortina = h('div', { class: 'cortina', onclick: () => { app.gaveta = false; redesenhar() } })
document.querySelector('#app')!.replaceChildren(fundo(), h('div', { class: 'janela' }, lateral.raiz, h('div', { class: 'palco' }, fileira, direita, painelDoTime, quadro)), barra, cortina)

let retrato = ''
const estadoDaLista = () => app.chats.map((c) => `${c.id}${estadoDoChat(c)}${c.titulo}${c.arquivado}`).join('|')
function tudo(o: { foco?: boolean } = {}) {
  document.body.classList.toggle('sem-lista', !app.lista); document.body.classList.toggle('gaveta', app.gaveta); document.body.dataset.tela = app.tela
  const p = painelAtivo(); if (p) app.ativo = p.id
  const c = chatDe(p?.chat ?? '')
  if (app.tela === 'conversas') for (const x of app.chats) if (aVista(x.id)) x.naoLido = false
  // No celular a barra de baixo mora dentro da gaveta.
  const casa = celular() ? lateral.raiz : document.querySelector('#app')!
  if (barra.parentElement !== casa) { if (casa === lateral.raiz) casa.append(barra); else cortina.before(barra) }
  fileira.hidden = app.tela !== 'conversas'
  desenharDireita(); caber()
  lateral.desenhar(); desenharPaineis(); desenharTime(Boolean(o.foco)); desenharIdeias(); desenharBarra()
  lateral.raiz.inert = celular() && !app.gaveta
  retrato = estadoDaLista()
  if (o.foco && app.tela === 'conversas') vistaAtiva()?.foco()
  // O título é o do chat em foco, com quantos esperam você, como na janela do app.
  const n = app.chats.filter((x) => x.pedido && !x.arquivado).length
  document.title = `${n ? `(${n}) ` : ''}${c?.titulo ?? 'Vitral'} · Vitral`
}
aoDesenhar(tudo)

// Durante o fluxo só a conversa que mudou é desenhada; a lista e as abas, quando o estado de alguém muda.
const sujos = new Set<string>()
let quadroPedido = 0, doTime = 0
aoMudar((c) => {
  sujos.add(c.id)
  if (quadroPedido) return
  quadroPedido = requestAnimationFrame(() => {
    quadroPedido = 0
    for (const id of sujos) { const x = chatDe(id); if (x && aVista(id)) vistaDe(x).desenhar() }
    sujos.clear()
    if (estadoDaLista() !== retrato) tudo(); else { desenharDireita(); desenharBarra() }
  })
})
aoMudarOTime(() => { doTime ||= requestAnimationFrame(() => { doTime = 0; desenharTime(); if (app.tela === 'bots') lateral.desenhar() }) })
quandoTerminar((c) => { if (!aVista(c.id) || document.hidden || app.tela !== 'conversas') c.naoLido = !c.parado; tudo() })

setInterval(() => {
  for (const e of document.querySelectorAll<HTMLElement>('[data-desde]')) { const t = relogio(Date.now() - Number(e.dataset.desde)); if (e.textContent !== t) e.textContent = t }
}, 1000)
setInterval(() => { if (!document.querySelector('.linha-nome, .menu') && !lateral.raiz.matches(':hover')) lateral.desenhar() }, 30_000)

let largo = innerWidth
addEventListener('resize', () => { if (innerWidth === largo) return; largo = innerWidth; if (!celular()) app.gaveta = false; tudo() })
ligarTeclado(lateral)
comecar()
tudo()
document.fonts?.ready.then(() => tudo())
;(window as unknown as { __pronto: boolean }).__pronto = true
