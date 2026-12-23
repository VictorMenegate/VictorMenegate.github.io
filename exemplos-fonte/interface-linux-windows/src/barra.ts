import { acoes } from './acoes.ts'
import { mostrarAviso } from './aviso.ts'
import { balao, darLicenca } from './balao.ts'
import { botaoSimb, h, limitar, simb, texto, trocarSimb } from './dom.ts'
import { icone } from './icones.ts'
import { ativa, irParaArea, lugares, naArea, programas } from './janelas.ts'
import { capa, faixa, irPara, midia, minutos, pular, tocar } from './midia.ts'
import { AREAS, avisar, estado, ouvir, tela } from './nucleo.ts'
import { recursos } from './recursos.ts'
import { dataCurta, dataLonga, hora } from './relogio.ts'
import type { Simbolo } from './simbolos.ts'
import { pendentes } from './fazer.ts'
import { escolherCor, recortar } from './utilitarios.ts'

// A barra de cima: 40 de altura, três blocos no meio (360, 140 e 360) e as pontas livres.

// Volume e brilho --------------------------------------------------------------------------------

export const somSimbolo = (): Simbolo => estado.mudo || estado.volume === 0 ? 'volume_off' : estado.volume < 34 ? 'volume_mute' : estado.volume < 67 ? 'volume_down' : 'volume_up'

acoes.volume = (v) => {
  estado.volume = limitar(Math.round(v), 0, 100)
  estado.mudo = false
  avisar('volume')
  mostrarAviso(somSimbolo(), 'Volume', estado.volume)
}
acoes.brilho = (v) => {
  estado.brilho = limitar(Math.round(v), 10, 100)
  avisar('brilho')
  mostrarAviso('light_mode', 'Brilho', estado.brilho)
}
export function mudo(): void {
  estado.mudo = !estado.mudo
  avisar('volume')
  mostrarAviso(somSimbolo(), estado.mudo ? 'Mudo' : 'Volume', estado.mudo ? 0 : estado.volume)
}

/** Roda do mouse ou dois dedos: junta o movimento e anda de 2 em 2. */
function roda(e: HTMLElement, f: (passos: number) => void, cada = 50): void {
  let soma = 0
  e.addEventListener('wheel', (ev) => {
    ev.preventDefault()
    ev.stopPropagation()
    const d = (Math.abs(ev.deltaY) > Math.abs(ev.deltaX) ? ev.deltaY : ev.deltaX) * (ev.deltaMode === 1 ? 33 : 1)
    if (Math.sign(d) !== Math.sign(soma)) soma = 0
    soma += d
    const n = Math.trunc(soma / cada)
    if (!n) return
    soma -= n * cada
    f(-n)
  }, { passive: false })
}

// Ponta esquerda: programa e título ---------------------------------------------------------------

const processo = h('span', { class: 'b-proc' })
const titulo = h('span', { class: 'b-tit' })
const esquerda = h('div', { class: 'b-esq', 'data-dica': 'Rolar para mudar brilho' }, processo, titulo)

ouvir(['janelas', 'area', 'modo'], () => {
  const j = ativa()
  texto(processo, j ? programas[j.app].processo : 'Área de Trabalho')
  texto(titulo, j ? j.titulo : `Workspace ${estado.area + 1}`)
})

// Recursos e mídia ---------------------------------------------------------------------------------

function anel(s: Simbolo, nome: string) {
  const n = h('span', { class: 'anel-n' })
  const e = h('div', { class: 'anel', role: 'img' }, h('span', { class: 'anel-d' }, simb(s, 16, true)), n)
  return { e, por(v: number) {
    texto(n, String(v))
    e.style.setProperty('--v', String(v))
    e.classList.toggle('alto', v >= 90)
    e.setAttribute('aria-label', `${nome} ${v}%`)
  } }
}
const aMem = anel('memory', 'Memória')
const aVid = anel('videogame_asset', 'Vídeo')
const aCpu = anel('planner_review', 'Processador')
const aneis = h('div', { class: 'b-aneis' }, aMem.e, aVid.e, aCpu.e)

const icMidia = simb('music_note', 17, true)
const anelMidia = h('span', { class: 'anel-d' }, icMidia)
const nomeMidia = h('span', { class: 'b-midia-t' })
const bMidia = h('button', { type: 'button', class: 'b-midia', 'aria-label': 'Música' }, h('span', { class: 'anel' }, anelMidia), nomeMidia)

function tabela(s: Simbolo, nome: string, linhas: [string, () => string][]) {
  const dds = linhas.map(() => h('dd', null))
  return {
    e: h('section', null, h('h3', null, simb(s, 18), nome), h('dl', null, linhas.map(([k], i) => [h('dt', null, k), dds[i]!]).flat())),
    mostrar() { linhas.forEach(([, f], i) => texto(dds[i]!, f())) },
  }
}
const gb = (v: number) => `${v.toFixed(1).replace('.', ',')} GB`
const blocos = [
  tabela('memory', 'Memória', [['Em uso', () => gb(recursos.memoria * 0.16)], ['Livre', () => gb(16 - recursos.memoria * 0.16)], ['Total', () => gb(16)], ['Troca', () => gb(recursos.memoria * 0.011)]]),
  tabela('videogame_asset', 'Vídeo', [['Uso', () => `${recursos.video}%`], ['Memória', () => gb(0.7 + recursos.video * 0.02)]]),
  tabela('planner_review', 'Processador', [['Uso', () => `${recursos.processador}%`], ['Temperatura', () => `${recursos.tempo} °C`], ['Máximo', () => '4,2 GHz']]),
]
ouvir(['recursos', 'modo'], () => {
  aMem.por(recursos.memoria)
  aVid.por(recursos.video)
  aCpu.por(recursos.processador)
  for (const b of blocos) b.mostrar()
})

const mCapa = h('div', { class: 'mi-capa' })
const mNome = h('strong', null)
const mQuem = h('span', null)
const mTempo = h('time', null)
const mOnda = h('div', { class: 'mi-onda', 'aria-hidden': 'true' })
const mTrilho = h('button', { type: 'button', class: 'mi-trilho', 'aria-label': 'Posição da música', onclick: (ev: MouseEvent) => { const r = mTrilho.getBoundingClientRect(); irPara((ev.clientX - r.x) / r.width) } }, h('span', { class: 'mi-feito' }, mOnda), h('i', null))
mOnda.innerHTML = `<svg viewBox="0 0 400 12" width="400" height="12"><path d="M0 6${Array.from({ length: 20 }, () => 'q5 -5 10 0t10 0').join('')}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>`
const mIc = simb('pause', 25, true)
const mPlay = h('button', { type: 'button', class: 'mi-play', onclick: () => tocar() }, mIc)
const cartaoMidia = h('div', { class: 'mi' }, mCapa, h('div', { class: 'mi-info' }, mNome, mQuem, mTempo,
  h('div', { class: 'mi-pe' }, botaoSimb('skip_previous', 'Anterior', () => pular(-1), 22), mTrilho, botaoSimb('skip_next', 'Próxima', () => pular(1), 22))), mPlay)
const semMidia = h('p', { class: 'mi-nada' }, 'Nada tocando. Abra o navegador para ouvir algo.')
const caixaMidia = h('div', null)

ouvir(['midia', 'modo'], () => {
  const f = faixa()
  trocarSimb(icMidia, !midia.existe ? 'music_note' : midia.tocando ? 'pause' : 'play_arrow')
  bMidia.style.setProperty('--v', String(midia.existe ? (midia.t / f.dur) * 100 : 0))
  texto(nomeMidia, midia.existe ? `${f.titulo} • ${f.artista}` : 'Sem mídia')
  bMidia.setAttribute('aria-label', midia.existe ? `Música: ${f.titulo}` : 'Sem mídia')
  caixaMidia.replaceChildren(midia.existe ? cartaoMidia : semMidia)
  if (!midia.existe) return
  mCapa.style.background = capa(f)
  texto(mNome, f.titulo)
  texto(mQuem, f.artista)
  texto(mTempo, `${minutos(midia.t)} / ${minutos(f.dur)}`)
  mTrilho.style.setProperty('--v', String(midia.t / f.dur))
  mTrilho.classList.toggle('parado', !midia.tocando)
  trocarSimb(mIc, midia.tocando ? 'pause' : 'play_arrow')
  mPlay.setAttribute('aria-label', midia.tocando ? 'Pausar' : 'Tocar')
})
// O disco pausa direto, como no projeto; o nome abre o cartão.
anelMidia.addEventListener('click', (e) => { if (!midia.existe || tela.celular) return; e.stopPropagation(); tocar() })

// Áreas de trabalho --------------------------------------------------------------------------------

const marca = h('i', { class: 'ar-ativa' })
const celulas = Array.from({ length: AREAS }, (_, i) => h('button', { type: 'button', class: 'ar', onclick: () => irParaArea(i) }))
const areas = h('div', { class: 'b-areas', role: 'group', 'aria-label': 'Áreas de trabalho' }, h('span', { class: 'ar-pilula' }, marca, celulas))
let areaVista = 0
let volta = 0

areas.addEventListener('contextmenu', (e) => { e.preventDefault(); acoes.visao() })
roda(areas, (n) => irParaArea(estado.area + (n > 0 ? -1 : 1)), 90)

ouvir(['janelas', 'area', 'modo', 'super'], () => {
  celulas.forEach((c, i) => {
    // O ícone é o da maior janela da área.
    let maior = 0
    let dela = ''
    for (const [j, r] of lugares(i)) if (r.l * r.a > maior) { maior = r.l * r.a; dela = j.app }
    const quer = estado.super ? 'n' : dela
    if (c.dataset['q'] !== quer) {
      c.dataset['q'] = quer
      c.replaceChildren(estado.super ? h('b', null, String(i + 1)) : dela ? icone(dela as 'notas', 18) : h('i', { class: 'ar-ponto' }))
    }
    c.classList.toggle('sim', i === estado.area)
    const n = naArea(i).length
    c.setAttribute('aria-label', `Área ${i + 1}, ${n ? `${n} ${n === 1 ? 'janela' : 'janelas'}` : 'vazia'}`)
    c.setAttribute('aria-current', String(i === estado.area))
  })
  if (areaVista !== estado.area) {
    // Estica para o lado do movimento e recolhe na chegada.
    marca.style.setProperty('--de', String(Math.min(areaVista, estado.area)))
    marca.style.setProperty('--ate', String(Math.max(areaVista, estado.area)))
    areaVista = estado.area
    clearTimeout(volta)
    volta = window.setTimeout(() => { marca.style.setProperty('--de', String(estado.area)); marca.style.setProperty('--ate', String(estado.area)) }, 110)
  }
})

// Relógio e utilitários ----------------------------------------------------------------------------

const rHora = h('span', { class: 'b-hora' })
const rData = h('span', { class: 'b-data' })
const relogio = h('button', { type: 'button', class: 'b-rel', 'aria-label': 'Data e hora' }, rHora, h('span', { class: 'b-sep' }, '•'), rData)
const utils = h('div', { class: 'b-util' }, botaoSimb('screenshot_region', 'Recortar a tela', () => recortar(), 17), botaoSimb('colorize', 'Pegar uma cor', () => void escolherCor(), 17))
const pData = h('strong', null)
const pTempo = h('span', null)
const pFazer = h('ul', null)

export function ligadoHa(): string {
  const m = Math.floor((Date.now() - recursos.desde) / 60_000)
  return m >= 60 ? `${Math.floor(m / 60)}h, ${m % 60}m` : `${m}m`
}
ouvir(['relogio', 'ajustes', 'modo', 'tarefas'], () => {
  texto(rHora, hora())
  texto(rData, dataCurta())
  texto(pData, dataLonga())
  texto(pTempo, `Ligado há ${ligadoHa()}`)
  const t = pendentes()
  pFazer.replaceChildren(...(t.length ? t.slice(0, 4).map((x) => h('li', null, x)) : [h('li', { class: 'fraco' }, 'Nada para fazer')]))
})

// Ponta direita: bandeja, rede e lateral -------------------------------------------------------------

const icSom = simb('volume_up', 19)
const bSom = h('button', { type: 'button', class: 'bs b-tray', 'aria-label': 'Volume', 'data-dica': 'Volume: clique para calar, role para mudar', onclick: mudo }, icSom)
const seta = botaoSimb('expand_more', 'Mais ícones', () => {}, 19, 'b-tray b-mais')
const icRede = simb('lan', 19)
export const bRede = h('button', { type: 'button', class: 'b-rede', 'aria-label': 'Abrir a lateral', onclick: () => acoes.lateral() }, icRede)
const direita = h('div', { class: 'b-dir' }, seta, bSom, h('span', { class: 'b-tray so-bandeja', 'data-dica': 'Cópia em dia' }, simb('cloud_done', 19)), h('span', { class: 'b-sep2' }, '•'), bRede)
const extras = h('div', { class: 'bandeja' }, ([['usb', 'Nenhum dispositivo conectado'], ['shield', 'Proteção em dia'], ['battery_5_bar', 'Bateria em 82%']] as [Simbolo, string][]).map(([s, t]) => h('p', null, simb(s, 19), t)))

ouvir(['volume', 'modo'], () => trocarSimb(icSom, somSimbolo()))
ouvir(['rede', 'modo'], () => trocarSimb(icRede, estado.rede ? 'lan' : 'signal_disconnected'))

// Montagem -------------------------------------------------------------------------------------------

const grupoRec = h('div', { class: 'b-grupo b-rec' }, aneis, bMidia)
const grupoRel = h('div', { class: 'b-grupo b-grel' }, relogio, utils)
export const barra = h('header', { id: 'barra', 'aria-label': 'Barra' },
  esquerda,
  h('div', { class: 'b-meio' }, grupoRec, h('div', { class: 'b-grupo b-gar' }, areas), grupoRel),
  direita,
  h('i', { class: 'canto ce' }), h('i', { class: 'canto cd' }))

roda(esquerda, (n) => acoes.brilho(estado.brilho + n * 2))
roda(barra, (n) => acoes.volume(estado.volume + n * 2))
barra.addEventListener('wheel', darLicenca, { passive: true })

balao(aneis, h('div', { class: 'recs' }, blocos.map((b) => b.e)), { modo: 'passar' })
balao(relogio, h('div', { class: 'rel-p' }, pData, pTempo, h('h3', null, 'A fazer'), pFazer), { modo: 'passar' })
const bM = balao(bMidia, caixaMidia, { modo: 'clicar', classe: 'b-mi' })
balao(seta, extras, { modo: 'clicar' })

export const alternarMidia = (): void => { if (bM.aberto()) bM.fechar(); else bM.abrir() }
