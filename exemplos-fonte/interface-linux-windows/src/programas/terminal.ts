import { calcular, pareceConta } from '../contas.ts'
import { h, limitar, simples } from '../dom.ts'
import { icone, type AppId } from '../icones.ts'
import { abrir, definirTitulo, fechar, irParaArea, naArea, programas, todas, type Conteudo, type Janela } from '../janelas.ts'
import { faixa, midia, tocar } from '../midia.ts'
import { AREAS, estado, tela } from '../nucleo.ts'
import { recursos } from '../recursos.ts'
import { acoes } from '../acoes.ts'
import { RAIZ, abrirArquivo, ehPasta, type Arquivo, type Pasta } from './arquivos.ts'
import { formatar } from './calculadora.ts'
import { botoesJanela } from './moldura.ts'

// Terminal de brincadeira, mas ligado na interface: "area 2", "abrir notas" e "volume 30" valem de verdade.

const APELIDOS: Record<string, AppId> = {
  calculadora: 'calculadora', calc: 'calculadora', notas: 'notas', bloco: 'notas', notepad: 'notas', navegador: 'navegador', web: 'navegador',
  arquivos: 'arquivos', terminal: 'terminal', ajustes: 'ajustes', configuracoes: 'ajustes', tarefas: 'tarefas',
}

const AJUDA: [string, string][] = [
  ['abrir <programa>', 'calculadora, notas, navegador, arquivos, ajustes, tarefas'],
  ['area <1 a 5>', 'troca de área de trabalho'],
  ['janelas', 'lista o que está aberto'],
  ['volume <0 a 100>', 'muda o volume'],
  ['ls, cd, cat', 'anda pelos arquivos'],
  ['tocar', 'toca ou pausa a música'],
  ['12*7', 'faz a conta'],
  ['sistema', 'resumo da máquina'],
  ['visao, lateral, sessao', 'abre os painéis'],
  ['limpar, sair', 'limpa a tela, fecha a janela'],
]

const DESENHO = [
  '       ▲            ',
  '      ▲▲▲      ▲    ',
  '     ▲▲▲▲▲    ▲▲▲   ',
  '   ▲▲▲▲▲▲▲▲ ▲▲▲▲▲▲  ',
  ' ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲ ',
  ' ────────────────── ',
  '   ──────────────   ',
  '      ────────      ',
]

function montar(j: Janela, dado?: string): Conteudo {
  let pasta: Pasta[] = [RAIZ]
  const historico: string[] = []
  let noHistorico = 0
  const saida = h('div', { class: 'term-saida', role: 'log' })
  const lugar = h('span', { class: 'term-lugar' })
  const campo = h('input', { class: 'term-campo', type: 'text', spellcheck: false, autocomplete: 'off', autocapitalize: 'off', 'aria-label': 'Comando' })
  const corpo = h('div', { class: 'term-corpo', 'data-rola': '' }, saida, h('div', { class: 'term-linha' }, lugar, h('span', { class: 'term-seta' }, '❯'), campo))

  const onde = (): string => `~${pasta.slice(1).map((p) => `/${p.nome}`).join('')}`
  const linha = (t: string | Node | (string | Node)[], classe = ''): void => { saida.append(h('div', { class: `term-l ${classe}` }, t)) }

  function mostrarSistema(): void {
    const info: [string, string][] = [
      ['Sistema', 'Windows 11'], ['Interface', 'illogical-impulse, de end-4'], ['Motor', 'Quickshell'],
      ['Janelas', `komorebi, ${todas().length} abertas`], ['Tela', `${tela.l} x ${tela.a}`], ['Memória', `${recursos.memoria}%`],
      ['Música', midia.existe ? faixa().titulo : 'nenhuma'], ['Porte', 'Victor Menegate'],
    ]
    saida.append(h('div', { class: 'term-sis' }, h('pre', { 'aria-hidden': 'true' }, DESENHO.join('\n')),
      h('div', null, info.map(([k, v]) => h('div', { class: 'term-l' }, h('b', null, k), ` ${v}`)),
        h('div', { class: 'term-cores' }, ['#96cdf8', '#b7c9d9', '#7fe3b8', '#ffc766', '#ffb4ab', '#e0e3e8'].map((c) => h('i', { style: `background:${c}` }))))))
  }

  function achar(nome: string): Pasta | Arquivo | undefined {
    const n = simples(nome)
    const itens = pasta.at(-1)!.itens
    return itens.find((x) => simples(x.nome) === n) ?? itens.find((x) => simples(x.nome).startsWith(n))
  }

  function executar(t: string): void {
    const cru = t.trim()
    linha([h('span', { class: 'term-lugar' }, onde()), h('span', { class: 'term-seta' }, '❯'), t], 'dita')
    if (!cru) return
    historico.push(cru)
    noHistorico = historico.length
    const [bruto = '', ...resto] = cru.split(/\s+/)
    const cmd = simples(bruto)
    const arg = resto.join(' ')
    const n = Number(arg.replace('%', '').replace(',', '.'))
    switch (cmd) {
      case 'ajuda': case 'help': case '?':
        for (const [k, v] of AJUDA) linha([h('b', null, k.padEnd(24)), v], 'ajuda')
        break
      case 'limpar': case 'clear': case 'cls': saida.replaceChildren(); break
      case 'sair': case 'exit': fechar(j); break
      case 'sistema': case 'fastfetch': case 'neofetch': mostrarSistema(); break
      case 'ls': case 'dir': {
        const p = arg ? achar(arg) : pasta.at(-1)!
        if (!p || !ehPasta(p)) { linha(`Não há pasta "${arg}" aqui.`, 'erro'); break }
        for (const x of p.itens) linha(ehPasta(x) ? h('b', null, `${x.nome}/`) : x.nome)
        break
      }
      case 'cd': {
        if (!arg || arg === '~') { pasta = [RAIZ]; break }
        if (arg === '..') { if (pasta.length > 1) pasta = pasta.slice(0, -1); break }
        const p = achar(arg.replace(/\/$/, ''))
        if (p && ehPasta(p)) pasta = [...pasta, p]
        else linha(`Não há pasta "${arg}" aqui.`, 'erro')
        break
      }
      case 'pwd': linha(onde()); break
      case 'cat': case 'ler': case 'type': {
        const p = achar(arg)
        if (!p || ehPasta(p) || !arg) linha(arg ? `Não há arquivo "${arg}" aqui.` : 'Qual arquivo? Tente "ls".', 'erro')
        else if (p.dado) for (const l of p.dado.split('\n')) linha(l || ' ')
        else if (abrirArquivo(p)) linha(`Abrindo ${p.nome}.`)
        else linha(`${p.nome}, imagem de ${p.tamanho}.`)
        break
      }
      case 'abrir': case 'start': case 'open': {
        const app = APELIDOS[simples(arg).split(' ')[0] ?? '']
        if (app) { abrir(app); linha(`Abrindo ${programas[app].nome}.`) }
        else linha('Abrir o quê? calculadora, notas, navegador, arquivos, ajustes ou tarefas.', 'erro')
        break
      }
      case 'area': case 'workspace':
        if (estado.modo !== 'ligada') linha('As áreas só existem com a interface ligada.', 'erro')
        else if (n >= 1 && n <= AREAS) { linha(`Área ${n}.`); irParaArea(n - 1) }
        else linha(`Você está na área ${estado.area + 1}. Use de 1 a ${AREAS}.`)
        break
      case 'janelas': case 'ps':
        for (let a = 0; a < AREAS; a++) for (const x of naArea(a)) linha([h('b', null, `área ${a + 1}  `), x.titulo])
        break
      case 'volume':
        if (arg && Number.isFinite(n)) { acoes.volume(limitar(Math.round(n), 0, 100)); linha(`Volume em ${estado.volume}%.`) } else linha(`Volume em ${estado.volume}%.`)
        break
      case 'brilho':
        if (arg && Number.isFinite(n)) { acoes.brilho(limitar(Math.round(n), 10, 100)); linha(`Brilho em ${estado.brilho}%.`) } else linha(`Brilho em ${estado.brilho}%.`)
        break
      case 'tocar': case 'pausar': case 'play': case 'pause':
        if (!midia.existe) { linha('Nada para tocar. Abra o navegador.', 'erro'); break }
        tocar()
        linha(midia.tocando ? `Tocando ${faixa().titulo}.` : 'Música pausada.')
        break
      case 'data': case 'date': case 'hora': linha(new Date().toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short' })); break
      case 'eco': case 'echo': linha(arg || ' '); break
      case 'visao': acoes.visao(); break
      case 'lateral': acoes.lateral(); break
      case 'sessao': acoes.sessao(); break
      case 'desligar': acoes.desligar(); break
      case 'sudo': linha('Aqui não precisa.'); break
      default: {
        const v = pareceConta(cru) ? calcular(cru) : null
        if (v !== null) linha(formatar(v), 'bom')
        else if (APELIDOS[cmd] && !arg) { abrir(APELIDOS[cmd]); linha(`Abrindo ${programas[APELIDOS[cmd]].nome}.`) }
        else linha(`"${bruto}" não existe por aqui. Digite "ajuda".`, 'erro')
      }
    }
  }

  function atualizar(): void {
    lugar.textContent = onde()
    definirTitulo(j, `${onde()} - Terminal`)
    corpo.scrollTop = corpo.scrollHeight
  }

  campo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const t = campo.value; campo.value = ''; executar(t); atualizar() }
    else if (e.key === 'ArrowUp' && !e.altKey) { e.preventDefault(); noHistorico = Math.max(0, noHistorico - 1); campo.value = historico[noHistorico] ?? campo.value }
    else if (e.key === 'ArrowDown' && !e.altKey) { e.preventDefault(); noHistorico = Math.min(historico.length, noHistorico + 1); campo.value = historico[noHistorico] ?? '' }
    else if (e.key === 'Tab') {
      e.preventDefault()
      const partes = campo.value.split(/\s+/)
      const p = simples(partes.at(-1) ?? '')
      const opcoes = partes.length === 1 ? ['ajuda', 'abrir', 'area', 'janelas', 'volume', 'brilho', 'tocar', 'sistema', 'limpar', 'lateral', 'sessao', 'visao', 'sair', 'data']
        : simples(partes[0]!) === 'abrir' ? Object.keys(APELIDOS) : pasta.at(-1)!.itens.map((x) => x.nome)
      const o = p && opcoes.find((x) => simples(x).startsWith(p))
      if (o) campo.value = [...partes.slice(0, -1), o].join(' ')
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); saida.replaceChildren() }
  })
  // Clicar em qualquer lugar vazio leva ao cursor, sem atrapalhar quem está selecionando texto.
  corpo.addEventListener('click', () => { if (!String(getSelection())) campo.focus({ preventScroll: true }) })

  mostrarSistema()
  if (dado) executar(dado)
  else linha('Digite "ajuda" para ver o que dá para fazer.', 'fraca')
  atualizar()

  const el = h('div', { class: 'win term' },
    h('header', { class: 'faixa', 'data-alca': '' }, h('div', { class: 'aba' }, icone('terminal', 16), h('span', { class: 'aba-t' }, 'Terminal')), botoesJanela(j)),
    corpo)
  return { el, focar: () => { if (!tela.toque) campo.focus({ preventScroll: true }) } }
}

programas.terminal = {
  nome: 'Terminal', processo: 'terminal', montar,
  solta: (l, a, c) => c ? { x: l * 0.1, y: a * 0.2, l: l * 0.84, a: a * 0.46 } : { x: l * 0.26, y: a * 0.24, l: Math.min(720, l * 0.54), a: Math.min(420, a * 0.54) },
}
