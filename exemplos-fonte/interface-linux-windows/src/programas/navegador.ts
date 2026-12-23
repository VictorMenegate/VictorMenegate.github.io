import { botaoSimb, h, simb, simples, texto, trocarSimb } from '../dom.ts'
import { icone } from '../icones.ts'
import { definirTitulo, fechar, programas, type Conteudo, type Janela } from '../janelas.ts'
import { capa, faixa, faixas, irPara, midia, minutos, pular, tocar } from '../midia.ts'
import { ouvir } from '../nucleo.ts'
import { botoesJanela } from './moldura.ts'

// Navegador simples: abas, voltar, avançar e quatro páginas que moram aqui dentro. Nada sai para a rede.

type Endereco = string
interface Aba { passos: Endereco[]; pos: number }

const PAGINAS: Record<string, { titulo: string; resumo: string }> = {
  'musica.local': { titulo: 'Faixa do dia', resumo: 'O tocador que aparece na barra de cima.' },
  'interface.local': { titulo: 'Como funciona', resumo: 'O que veio do Linux e o que continua do Windows.' },
  'atalhos.local': { titulo: 'Atalhos', resumo: 'As teclas que valem aqui e no projeto.' },
}

export const ATALHOS: [string, string][] = [
  ['Super', 'visão geral e busca'], ['Super 1 a 5', 'ir para a área'], ['Super Alt 1 a 5', 'mandar a janela para a área'],
  ['Super N', 'lateral'], ['Super M', 'música'], ['Super Q', 'fechar a janela'], ['Super D', 'ocupar a área toda'],
  ['Super F', 'tela cheia'], ['Super Enter', 'terminal'], ['Super E', 'arquivos'], ['Super W', 'navegador'],
  ['Super setas', 'mudar o foco'], ['Super Shift setas', 'trocar de lugar'], ['Super L', 'bloquear'],
  ['Super /', 'esta lista'], ['Ctrl Alt Del', 'sessão'],
]

const escutas = new Set<() => void>()
ouvir('midia', () => { for (const f of escutas) f() })

function montar(j: Janela, dado?: string): Conteudo {
  const abas: Aba[] = [{ passos: [dado ?? 'musica.local'], pos: 0 }]
  let atual = 0
  const faixaAbas = h('div', { class: 'nav-abas', role: 'tablist' })
  const pagina = h('div', { class: 'nav-pagina', 'data-rola': '' })
  const campo = h('input', { class: 'nav-campo', type: 'text', spellcheck: false, autocomplete: 'off', 'aria-label': 'Endereço' })
  const voltar = botaoSimb('arrow_back', 'Voltar', () => andar(-1), 19, 'nav-b')
  const avancar = botaoSimb('arrow_forward', 'Avançar', () => andar(1), 19, 'nav-b')
  let escuta: (() => void) | null = null

  const aba = (): Aba => abas[atual]!
  const onde = (a = aba()): Endereco => a.passos[a.pos]!
  const titulo = (e: Endereco): string => e === '' ? 'Nova guia' : e.startsWith('busca:') ? `${e.slice(6)} - Busca` : (PAGINAS[e]?.titulo ?? 'Página não encontrada')

  function andar(d: number): void {
    const a = aba()
    if (!a.passos[a.pos + d] && a.passos[a.pos + d] !== '') return
    a.pos += d
    mostrar()
  }
  function ir(e: Endereco): void {
    const a = aba()
    if (onde() !== e) { a.passos = [...a.passos.slice(0, a.pos + 1), e]; a.pos++ }
    mostrar()
  }
  function digitado(t: string): void {
    const v = t.trim()
    if (!v) return
    const limpo = simples(v).replace(/^https?:\/\//, '').replace(/\/$/, '')
    ir(PAGINAS[limpo] ? limpo : /^[\w-]+(\.[\w-]+)+$/.test(limpo) ? limpo : `busca:${v}`)
  }

  function mostrar(): void {
    faixaAbas.replaceChildren(...abas.map((a, i) => {
      const e = onde(a)
      return h('div', { class: `aba nav-aba${i === atual ? ' sim' : ''}`, role: 'tab', 'aria-selected': String(i === atual), onclick: () => { if (i !== atual) { atual = i; mostrar() } } },
        simb(e === 'musica.local' ? 'music_note' : e.startsWith('busca:') || e === '' ? 'search' : 'language', 15),
        h('span', { class: 'aba-t' }, titulo(e)),
        h('button', { type: 'button', class: 'aba-x', 'aria-label': 'Fechar aba', tabIndex: -1, onclick: (ev: Event) => { ev.stopPropagation(); fecharAba(i) } }, simb('close', 14)))
    }))
    const e = onde()
    voltar.disabled = aba().pos === 0
    avancar.disabled = aba().pos >= aba().passos.length - 1
    campo.value = e.startsWith('busca:') ? e.slice(6) : e
    definirTitulo(j, `${titulo(e)} - Navegador`)
    if (escuta) escutas.delete(escuta)
    escuta = null
    pagina.scrollTop = 0
    pagina.replaceChildren(e === '' ? inicio() : e === 'musica.local' ? musica() : e === 'interface.local' ? comoFunciona() : e === 'atalhos.local' ? atalhos() : busca(e))
  }
  function fecharAba(i: number): void {
    if (abas.length === 1) { fechar(j); return }
    abas.splice(i, 1)
    if (atual >= i && atual > 0) atual--
    mostrar()
  }

  const link = (e: string) => h('button', { type: 'button', class: 'pg-link', onclick: () => ir(e) }, h('strong', null, PAGINAS[e]!.titulo), h('span', null, PAGINAS[e]!.resumo), h('small', null, e))

  function inicio(): HTMLElement {
    const c = h('input', { type: 'text', placeholder: 'Procurar ou digitar um endereço', 'aria-label': 'Procurar', onkeydown: (ev: KeyboardEvent) => { if (ev.key === 'Enter') digitado(c.value) } })
    return h('div', { class: 'pg pg-inicio' }, h('h2', null, 'Para onde?'), h('div', { class: 'pg-busca' }, simb('search', 18), c), h('div', { class: 'pg-links' }, Object.keys(PAGINAS).map(link)))
  }
  function busca(e: string): HTMLElement {
    const q = e.startsWith('busca:') ? e.slice(6) : e
    const partes = simples(q).split(/\s+/)
    const achou = Object.entries(PAGINAS).filter(([k, p]) => partes.some((x) => x.length > 2 && simples(`${k} ${p.titulo} ${p.resumo}`).includes(x))).map(([k]) => k)
    return h('div', { class: 'pg' }, h('h2', null, achou.length ? `Resultados para ${q}` : `Nada sobre ${q} por aqui`),
      h('p', null, 'Este navegador não sai para a internet: ele só abre as páginas deste exemplo.'),
      h('div', { class: 'pg-links' }, (achou.length ? achou : Object.keys(PAGINAS)).map(link)))
  }
  function comoFunciona(): HTMLElement {
    const bloco = (s: Parameters<typeof simb>[0], t: string, p: string) => h('section', null, simb(s, 22), h('h3', null, t), h('p', null, p))
    return h('div', { class: 'pg' }, h('h2', null, 'A interface do Linux, os programas do Windows'),
      h('div', { class: 'pg-blocos' },
        bloco('toolbar', 'Do Linux', 'A barra, a visão geral, a lateral, a tela de sessão e os atalhos.'),
        bloco('desktop_windows', 'Do Windows', 'Os programas, os arquivos e as janelas continuam os mesmos.'),
        bloco('space_dashboard', 'As janelas', 'O komorebi divide a tela sozinho. Abriu ou fechou, tudo se rearruma.')),
      h('p', { class: 'pg-nota' }, 'Recriação para o navegador; o projeto de verdade roda no Windows 11.'))
  }
  function atalhos(): HTMLElement {
    return h('div', { class: 'pg' }, h('h2', null, 'Atalhos'), h('p', null, 'No navegador, Alt faz o papel do Super.'),
      h('dl', { class: 'pg-atalhos' }, ATALHOS.map(([k, v]) => [h('dt', null, k.split(' ').map((x) => /^(a|setas|\d)$/.test(x) ? ` ${x} ` : h('kbd', null, x))), h('dd', null, v)]).flat()))
  }
  function musica(): HTMLElement {
    const arte = h('div', { class: 'mu-capa' })
    const nome = h('h2', null)
    const quem = h('p', null)
    const tempo = h('span', { class: 'mu-t' })
    const barra = h('i', null)
    const trilho = h('button', { type: 'button', class: 'mu-trilho', 'aria-label': 'Posição da música', onclick: (ev: MouseEvent) => { const r = trilho.getBoundingClientRect(); irPara((ev.clientX - r.x) / r.width) } }, barra)
    const icP = simb('pause', 26, true)
    const bP = h('button', { type: 'button', class: 'mu-play', onclick: () => tocar() }, icP)
    const lista = h('ol', { class: 'mu-lista' }, faixas.map((f, i) => h('li', null, h('button', { type: 'button', onclick: () => tocar(i) },
      h('span', { class: 'mu-n' }, String(i + 1)), h('span', { class: 'mu-c', style: `background:${capa(f)}` }), h('span', { class: 'mu-nome' }, h('strong', null, f.titulo), h('small', null, f.artista)), h('time', null, minutos(f.dur))))))
    let ultima = -1
    const atualizar = () => {
      const f = faixa()
      if (ultima !== midia.i) {
        ultima = midia.i
        arte.style.background = capa(f)
        texto(nome, f.titulo)
        texto(quem, f.artista)
        lista.querySelectorAll('li').forEach((li, i) => li.classList.toggle('sim', i === midia.i))
      }
      trocarSimb(icP, midia.tocando ? 'pause' : 'play_arrow')
      bP.setAttribute('aria-label', midia.tocando ? 'Pausar' : 'Tocar')
      texto(tempo, `${minutos(midia.t)} / ${minutos(f.dur)}`)
      barra.style.transform = `scaleX(${midia.t / f.dur})`
    }
    escuta = atualizar
    escutas.add(atualizar)
    atualizar()
    return h('div', { class: 'pg-musica' },
      h('div', { class: 'mu-topo' }, arte,
        h('div', { class: 'mu-info' }, nome, quem, trilho,
          h('div', { class: 'mu-botoes' }, botaoSimb('skip_previous', 'Anterior', () => pular(-1), 24), bP, botaoSimb('skip_next', 'Próxima', () => pular(1), 24), tempo))),
      lista)
  }

  campo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); digitado(campo.value); campo.blur() }
    if (e.key === 'Escape') { mostrar(); campo.blur() }
  })
  campo.addEventListener('focus', () => campo.select())

  const el = h('div', { class: 'win nav' },
    h('header', { class: 'faixa', 'data-alca': '' }, icone('navegador', 17), faixaAbas,
      h('button', { type: 'button', class: 'faixa-mais', 'aria-label': 'Nova guia', onclick: () => { abas.push({ passos: [''], pos: 0 }); atual = abas.length - 1; mostrar() } }, simb('add', 16)),
      botoesJanela(j)),
    h('div', { class: 'nav-barra' }, voltar, avancar, botaoSimb('refresh', 'Recarregar', mostrar, 19, 'nav-b'),
      h('label', { class: 'nav-end' }, simb('info', 16), campo), botaoSimb('home', 'Página inicial', () => ir(''), 19, 'nav-b')),
    pagina)
  mostrar()
  return { el, fechar: () => { if (escuta) escutas.delete(escuta) } }
}

programas.navegador = {
  nome: 'Navegador', processo: 'navegador', montar,
  solta: (l, a, c) => c ? { x: l * 0.12, y: a * 0.16, l: l * 0.84, a: a * 0.46 } : { x: l * 0.05, y: a * 0.13, l: l * 0.56, a: a * 0.66 },
}
