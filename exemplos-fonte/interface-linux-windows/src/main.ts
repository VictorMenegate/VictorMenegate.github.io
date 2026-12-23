import './estilo/base.css'
import './estilo/janelas.css'
import './estilo/programas.css'
import './estilo/barra.css'
import './estilo/visao.css'
import './estilo/lateral.css'
import './estilo/resto.css'
import './estilo/celular.css'
import { cantoAvisos } from './avisos.ts'
import { avisoTela } from './aviso.ts'
import { andar } from './balao.ts'
import { barra } from './barra.ts'
import { barraTarefas, cancelarSozinha, chave, ligarSozinha, menuIniciar, recarregarTudo } from './comum.ts'
import { h, texto } from './dom.ts'
import { quandoMexer } from './gestos.ts'
import { defs } from './icones.ts'
import { abrir, alturaBarra, arrumar, caixa, focar, medir, naArea } from './janelas.ts'
import { aoRecarregar, lateral } from './lateral.ts'
import { avisar, estado, ouvir, tela } from './nucleo.ts'
import { aplicarAjustes } from './programas/ajustes.ts'
import { medirRecursos } from './recursos.ts'
import { dataCurta, hora } from './relogio.ts'
import { sessao } from './sessao.ts'
import { fileira, folhaAtalhos } from './teclas.ts'
import { acoes } from './acoes.ts'
import { medirPapel } from './vidro.ts'
import { visao } from './visao.ts'

const raiz = document.documentElement

// Área de trabalho: o papel, o relógio grande e os cantos arredondados da tela ----------------------

const gHora = h('strong', null)
const gData = h('span', null)
const fundo = h('div', { id: 'fundo' }, h('div', { class: 'papel' }), h('div', { class: 'grande', 'aria-hidden': 'true' }, gHora, gData))
ouvir(['relogio', 'ajustes', 'modo'], () => { texto(gHora, hora()); texto(gData, dataCurta()) })
ouvir(['janelas', 'area', 'modo'], () => raiz.classList.toggle('vazia', !naArea(estado.area).length))
ouvir(['janelas', 'area', 'modo'], () => raiz.classList.toggle('tela-cheia', naArea(estado.area).some((j) => j.cheia === 'tela')))

const veu = h('div', { id: 'veu', 'aria-hidden': 'true' })
ouvir(['brilho', 'modo'], () => { veu.style.opacity = String(((100 - estado.brilho) / 100) * 0.72) })

document.getElementById('app')!.replaceWith(
  defs(), fundo, caixa,
  h('div', { class: 'cantos', 'aria-hidden': 'true' }, h('i', null), h('i', null)),
  chave, barraTarefas, menuIniciar, fileira, barra, visao, lateral, andar, cantoAvisos, avisoTela, folhaAtalhos, sessao, veu)

// Tamanho ------------------------------------------------------------------------------------------

function medirTela(): void {
  tela.l = innerWidth
  tela.a = innerHeight
  tela.celular = tela.l < 700
  tela.toque = matchMedia('(pointer: coarse)').matches
  raiz.classList.toggle('celular', tela.celular)
  raiz.classList.toggle('medio', tela.l <= 1200 && !tela.celular)
  raiz.classList.toggle('estreito', tela.l <= 1000 && !tela.celular)
  raiz.style.setProperty('--barra', `${alturaBarra()}px`)
  medirPapel()
}

let marcado = 0
addEventListener('resize', () => {
  cancelAnimationFrame(marcado)
  marcado = requestAnimationFrame(() => { medirTela(); medir(); avisar('tela') })
})

// Começo -------------------------------------------------------------------------------------------

raiz.classList.add('comum')
medirTela()
aplicarAjustes()
medirRecursos()

// A ordem da divisão é a de chegada: calculadora na metade esquerda, notas e navegador à direita.
const primeiras = (['calculadora', 'notas', 'navegador'] as const).map((a) => abrir(a, { quieto: true, area: 0 }))
// No Windows comum a calculadora fica por cima de tudo.
for (const j of primeiras.toReversed()) focar(j, false)
// A segunda área já tem o que mostrar; antes de ligar, essas duas estão guardadas na barra de tarefas.
for (const a of ['arquivos', 'terminal'] as const) abrir(a, { quieto: true, area: 1 }).minimizada = true
arrumar({ duracao: 1 })
avisar('modo', 'janelas', 'area', 'midia', 'recursos', 'relogio', 'volume', 'brilho', 'rede', 'bluetooth', 'tarefas', 'avisos')

aoRecarregar(recarregarTudo)
quandoMexer(cancelarSozinha)
// Dentro de um quadro as teclas só chegam depois de um clique; passar o mouse por cima já basta.
addEventListener('pointermove', () => { if (!document.hasFocus()) focus() }, { once: true })

const direto = new URLSearchParams(location.search).has('direto')
void document.fonts.ready.then(() => {
  if (direto) { raiz.classList.add('sem-anima'); acoes.ligar(); arrumar({ duracao: 1 }); requestAnimationFrame(() => raiz.classList.remove('sem-anima')) } else ligarSozinha(1800)
  ;(window as unknown as { __pronto: boolean }).__pronto = true
})
