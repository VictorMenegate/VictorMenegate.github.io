import { h, simb, texto } from '../dom.ts'
import { programas, type Conteudo, type Janela } from '../janelas.ts'
import { barraTitulo } from './moldura.ts'

// A calculadora padrão: executa na hora, da esquerda para a direita, com memória e histórico.

type Op = '+' | '−' | '×' | '÷'

/** Número do jeito daqui: ponto no milhar, vírgula no decimal, no máximo 16 algarismos. */
export function formatar(v: number): string {
  if (!Number.isFinite(v)) return 'Não é um número'
  const a = Math.abs(v)
  if (a !== 0 && (a >= 1e16 || a < 1e-9)) return v.toExponential(9).replace(/\.?0+e/, 'e').replace('.', ',').replace('-', '−')
  const limpo = Number(v.toPrecision(15))
  return limpo.toLocaleString('pt-BR', { maximumFractionDigits: 12 }).replace('-', '−')
}

const conta = (a: number, op: Op, b: number): number => (op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b)

function montar(j: Janela): Conteudo {
  let digitando = '0'
  let valor = 0
  let novo = true
  let acumulado: number | null = null
  let op: Op | null = null
  let ultimo: { op: Op; b: number } | null = null
  let expr = ''
  let erro = ''
  let memoria: number | null = null
  const historico: { expr: string; valor: number }[] = []

  const visor = h('output', { class: 'calc-visor', 'aria-live': 'polite', 'aria-label': 'Resultado' })
  const linha = h('div', { class: 'calc-expr' })
  const painel = h('div', { class: 'calc-lista' })
  const bMC = h('button', { type: 'button', onclick: () => mem('MC') }, 'MC')
  const bMR = h('button', { type: 'button', onclick: () => mem('MR') }, 'MR')
  const abaH = h('button', { type: 'button', class: 'sim', role: 'tab', onclick: () => aba(true) }, 'Histórico')
  const abaM = h('button', { type: 'button', role: 'tab', onclick: () => aba(false) }, 'Memória')
  let noHistorico = true

  function aba(hist: boolean): void {
    noHistorico = hist
    abaH.classList.toggle('sim', hist)
    abaM.classList.toggle('sim', !hist)
    mostrar()
  }

  function mostrar(): void {
    const t = erro || (novo ? formatar(valor) : digitando.replace('-', '−').replace(/^(−?)(\d+)/, (_, s: string, n: string) => s + Number(n).toLocaleString('pt-BR')))
    texto(visor, t)
    visor.style.setProperty('--n', String(Math.max(t.length, 7)))
    texto(linha, expr)
    bMC.disabled = bMR.disabled = memoria === null
    if (noHistorico) {
      painel.replaceChildren(...(historico.length
        ? historico.map((x) => h('button', { type: 'button', class: 'calc-item', onclick: () => { valor = x.valor; novo = true; erro = ''; expr = x.expr; mostrar() } },
          h('span', null, x.expr), h('strong', null, formatar(x.valor))))
        : [h('p', null, 'Ainda não há histórico.')]))
    } else {
      painel.replaceChildren(memoria === null ? h('p', null, 'Não há nada na memória.') : h('button', { type: 'button', class: 'calc-item', onclick: () => mem('MR') }, h('strong', null, formatar(memoria))))
    }
  }

  const atual = (): number => (novo ? valor : Number(digitando.replace(',', '.')))

  function limpar(): void {
    digitando = '0'; valor = 0; novo = true; acumulado = null; op = null; ultimo = null; expr = ''; erro = ''
  }

  function digito(d: string): void {
    if (erro) limpar()
    if (novo) {
      digitando = d === ',' ? '0,' : d
      novo = false
      if (!op) expr = ''
    } else if (d === ',') {
      if (!digitando.includes(',')) digitando += ','
    } else if (digitando.replace(/\D/g, '').length < 16) {
      digitando = digitando === '0' ? d : digitando === '-0' ? `-${d}` : digitando + d
    }
  }

  function aplicar(v: number): void {
    valor = v
    novo = true
    if (!Number.isFinite(v)) { erro = 'Não é um número'; acumulado = null; op = null }
  }

  function operador(o: Op): void {
    if (erro) return
    if (op && !novo && acumulado !== null) {
      const b = atual()
      const r = conta(acumulado, op, b)
      if (op === '÷' && b === 0) { erro = 'Não é possível dividir por zero'; op = null; acumulado = null; return }
      guardar(`${formatar(acumulado)} ${op} ${formatar(b)} =`, r)
      aplicar(r)
    } else valor = atual()
    acumulado = valor
    novo = true
    op = o
    ultimo = null
    expr = `${formatar(acumulado)} ${o}`
  }

  function guardar(e: string, v: number): void {
    historico.unshift({ expr: e, valor: v })
    historico.length = Math.min(historico.length, 30)
  }

  function igual(): void {
    if (erro) { limpar(); return }
    const o = op ?? ultimo?.op
    if (!o) { valor = atual(); novo = true; expr = `${formatar(valor)} =`; return }
    const a = op ? (acumulado ?? 0) : atual()
    const b = op ? atual() : (ultimo?.b ?? 0)
    if (o === '÷' && b === 0) { erro = 'Não é possível dividir por zero'; op = null; return }
    const r = conta(a, o, b)
    expr = `${formatar(a)} ${o} ${formatar(b)} =`
    guardar(expr, r)
    ultimo = { op: o, b }
    op = null
    acumulado = null
    aplicar(r)
  }

  function unario(f: (x: number) => number, nome: (x: string) => string): void {
    if (erro) return
    const x = atual()
    const r = f(x)
    expr = op && acumulado !== null ? `${formatar(acumulado)} ${op} ${nome(formatar(x))}` : nome(formatar(x))
    if (!Number.isFinite(r)) { erro = x === 0 ? 'Não é possível dividir por zero' : 'Entrada inválida'; op = null; acumulado = null; return }
    aplicar(r)
  }

  function mem(q: string): void {
    const v = atual()
    if (q === 'MC') memoria = null
    else if (q === 'MR' && memoria !== null) { valor = memoria; novo = true }
    else if (q === 'MS') memoria = v
    else if (q === 'M+') memoria = (memoria ?? 0) + v
    else if (q === 'M−') memoria = (memoria ?? 0) - v
    if (q !== 'MC' && q !== 'MR') { valor = v; novo = true }
    mostrar()
  }

  function apertar(t: string): void {
    if (/^[0-9,]$/.test(t)) digito(t)
    else if (t === '+' || t === '−' || t === '×' || t === '÷') operador(t)
    else if (t === '=') igual()
    else if (t === 'C') limpar()
    else if (t === 'CE') { if (erro) limpar(); digitando = '0'; valor = 0; novo = true }
    else if (t === '⌫') {
      if (erro) limpar()
      else if (!novo) digitando = digitando.length > 1 && digitando !== '-0' ? digitando.slice(0, -1).replace(/^-$/, '0') : '0'
    } else if (t === '±') {
      if (novo) valor = -valor
      else digitando = digitando.startsWith('-') ? digitando.slice(1) : `-${digitando}`
    } else if (t === '%') {
      const x = atual()
      aplicar(acumulado !== null && (op === '+' || op === '−') ? (acumulado * x) / 100 : x / 100)
      if (op && acumulado !== null) expr = `${formatar(acumulado)} ${op} ${formatar(valor)}`
    } else if (t === '1/x') unario((x) => 1 / x, (x) => `1/(${x})`)
    else if (t === 'x²') unario((x) => x * x, (x) => `sqr(${x})`)
    else if (t === '√') unario(Math.sqrt, (x) => `√(${x})`)
    mostrar()
  }

  const TECLAS: [string, string, string | HTMLElement, string][] = [
    ['%', 'Porcentagem', '%', 'f'], ['CE', 'Limpar entrada', 'CE', 'f'], ['C', 'Limpar', 'C', 'f'], ['⌫', 'Apagar', simb('backspace', 18), 'f'],
    ['1/x', 'Um dividido por x', h('i', null, h('sup', null, '1'), '/x'), 'f'], ['x²', 'Ao quadrado', h('i', null, 'x', h('sup', null, '2')), 'f'],
    ['√', 'Raiz quadrada', h('i', null, '√x'), 'f'], ['÷', 'Dividir', '÷', 'f o'],
    ['7', '7', '7', ''], ['8', '8', '8', ''], ['9', '9', '9', ''], ['×', 'Multiplicar', '×', 'f o'],
    ['4', '4', '4', ''], ['5', '5', '5', ''], ['6', '6', '6', ''], ['−', 'Subtrair', '−', 'f o'],
    ['1', '1', '1', ''], ['2', '2', '2', ''], ['3', '3', '3', ''], ['+', 'Somar', '+', 'f o'],
    ['±', 'Trocar o sinal', h('span', { class: 'sinal' }, h('sup', null, '+'), '/', h('sub', null, '−')), ''], ['0', '0', '0', ''], [',', 'Vírgula', ',', ''], ['=', 'Igual', '=', 'ig o'],
  ]
  const teclas = new Map<string, HTMLButtonElement>()
  const grade = h('div', { class: 'calc-teclas' }, TECLAS.map(([t, nome, conteudo, classe]) => {
    const b = h('button', { type: 'button', class: classe, 'aria-label': nome, 'data-t': t, onclick: () => apertar(t) }, conteudo)
    teclas.set(t, b)
    return b
  }))

  const DO_TECLADO: Record<string, string> = {
    '*': '×', x: '×', '/': '÷', '-': '−', '+': '+', Enter: '=', '=': '=', Escape: 'C', Delete: 'CE', Backspace: '⌫', '.': ',', ',': ',', '%': '%', '@': '√', r: '1/x', q: 'x²', F9: '±',
  }

  // Apertar com o mouse não leva o foco: o Enter continua sendo o igual.
  grade.addEventListener('mousedown', (e) => e.preventDefault())
  mostrar()
  return {
    el: h('div', { class: 'win calc' },
      barraTitulo(j),
      h('div', { class: 'calc-corpo' },
        h('div', { class: 'calc-conta' },
          h('div', { class: 'calc-modo' }, simb('menu', 18), h('strong', null, 'Padrão')),
          linha, visor,
          h('div', { class: 'calc-mem' }, bMC, bMR,
            ['M+', 'M−', 'MS'].map((m) => h('button', { type: 'button', onclick: () => mem(m) }, m))),
          grade),
        h('aside', { class: 'calc-lado' }, h('div', { class: 'calc-abas', role: 'tablist' }, abaH, abaM), painel))),
    tecla(e) {
      const t = /^[0-9]$/.test(e.key) ? e.key : DO_TECLADO[e.key]
      if (!t) return
      e.preventDefault()
      apertar(t)
      const b = teclas.get(t)
      b?.classList.add('ap')
      setTimeout(() => b?.classList.remove('ap'), 110)
    },
  }
}

programas.calculadora = {
  nome: 'Calculadora', processo: 'calculadora', montar,
  solta: (l, a, c) => c ? { x: l * 0.2, y: a * 0.32, l: l * 0.76, a: Math.min(a * 0.52, a * 0.68 - 112) } : { x: l * 0.355, y: a * 0.24, l: 340, a: Math.min(530, a * 0.66) },
}
