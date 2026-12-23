import { h, icone } from './dom.ts'
import type { LinhaDoDiff } from './diff.ts'
import type { Pasta } from './estado.ts'

// ---------------------------------------------------------------- cor do código

const PALAVRAS: Record<string, string> = {
  js: 'import export from const let function return for of if else new class extends try catch throw await async typeof default in while do switch case break continue null undefined true false',
  python: 'from import def return class if elif else for in raise with as not and or None True False self try except lambda yield while pass',
}
PALAVRAS.ts = PALAVRAS.js + ' type interface as satisfies readonly'
PALAVRAS.json = 'true false null'
const TOKEN = /(?<com>\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|(?<doc>"""[\s\S]*?""")|(?<str>[fr]?"(?:[^"\\\n]|\\.)*"|[fr]?'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(?<tag><\/?[a-z][\w-]*|(?<=[\w"'])>)|(?<num>\b\d+(?:\.\d+)?\b)|(?<nome>[\p{L}_$][\p{L}\p{N}_$-]*)|(?<outro>[^\p{L}\p{N}_$\s"'`]+)|\s+/gu
const HASH = /(?<com>#[^\n]*)|/.source

export function colorir(codigo: string, ling: string): DocumentFragment {
  const f = document.createDocumentFragment()
  if (ling === 'txt' || ling === 'md') { f.append(codigo); return f }
  const chaves = new Set((PALAVRAS[ling] ?? '').split(' '))
  const re = ling === 'python' ? new RegExp(HASH + TOKEN.source.replace('(?<com>', '(?<com2>'), 'gu') : new RegExp(TOKEN.source, 'gu')
  for (const m of codigo.matchAll(re)) {
    const g = m.groups!, t = m[0], depois = codigo[m.index + t.length]
    const c = g.com || g.com2 || g.doc ? 'k-com' : g.str ? 'k-str' : g.num ? 'k-num' : g.tag ? 'k-fn' : g.nome
      ? ling === 'python' && /^(and|or|not|in|is)$/.test(t) ? 'k-op' : chaves.has(t) ? 'k-chave' : ling !== 'html' && (depois === '(' || /^[A-Z]\p{Ll}/u.test(t)) || (ling === 'css' && depois === ':') ? 'k-fn' : ''
      : g.outro ? 'k-op' : ''
    f.append(c ? h('span', { class: c }, t) : t)
  }
  return f
}

export function copiar(texto: string, dica = 'Copiar'): HTMLButtonElement {
  const b = h('button', { class: 'bi copiar', type: 'button', title: dica, 'aria-label': dica }, icone('copy', 14))
  b.onclick = async (e) => {
    e.stopPropagation()
    try { await navigator.clipboard.writeText(texto) } catch {
      const a = h('textarea', { style: 'position:fixed;opacity:0' }); a.value = texto; document.body.append(a); a.select(); document.execCommand('copy'); a.remove()
    }
    b.replaceChildren(icone('check', 14)); setTimeout(() => b.replaceChildren(icone('copy', 14)), 1200)
  }
  return b
}
const LINGUAS: Record<string, string> = { js: 'javascript', ts: 'typescript', md: 'markdown', txt: '' }
const caixaDeCodigo = (codigo: string, ling: string) =>
  h('div', { class: 'codigo' }, h('div', { class: 'codigo-topo' }, h('span', null, LINGUAS[ling] ?? ling), copiar(codigo, 'Copiar o código')), h('pre', { tabindex: 0 }, h('code', null, colorir(codigo, ling))))

// ---------------------------------------------------------------- o markdown das respostas

type Acoes = { pedir: (t: string) => void; abrir: (arquivo: string, linha?: number) => void }

/** Âncora, e não botão: quebra no meio da linha como o resto do texto. */
const elo = (classe: string, dica: string, texto: string, fazer: () => void) =>
  h('a', { class: classe, href: '#', role: 'button', title: dica, draggable: 'false', onclick: (e: Event) => { e.preventDefault(); fazer() } }, texto)
function linhaRica(t: string, pasta: Pasta | null, a: Acoes): Node[] {
  const saida: Node[] = []
  let i = 0
  for (const m of t.matchAll(/\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(#pedir\)/g)) {
    if (m.index > i) saida.push(document.createTextNode(t.slice(i, m.index)))
    i = m.index + m[0].length
    if (m[1] !== undefined) saida.push(h('strong', null, ...linhaRica(m[1], pasta, a)))
    else if (m[2] !== undefined) {
      const [arq, linha] = m[2].split(':') as [string, string?]
      saida.push(pasta && arq in pasta.arquivos ? elo('cod link', 'Abrir o arquivo ao lado', m[2], () => a.abrir(arq, Number(linha) || undefined)) : h('code', { class: 'cod' }, m[2]))
    } else { const p = m[3]!; saida.push(elo('pedir', 'Escrever isto na caixa', p, () => a.pedir(p))) }
  }
  if (i < t.length) saida.push(document.createTextNode(t.slice(i)))
  return saida
}

export function markdown(md: string, pasta: Pasta | null, a: Acoes): Node[] {
  const saida: Node[] = []
  for (const pedaco of md.split(/(```\w*\n[\s\S]*?(?:\n```|$))/)) {
    const cod = pedaco.match(/^```(\w*)\n([\s\S]*?)(?:\n```)?$/)
    if (cod) { saida.push(caixaDeCodigo(cod[2]!, cod[1] || 'txt')); continue }
    for (const bloco of pedaco.split(/\n{2,}/)) {
      if (!bloco.trim()) continue
      const linhas = bloco.trim().split('\n')
      if (linhas.every((l) => /^(- |\d+\. )/.test(l))) {
        saida.push(h(linhas[0]!.startsWith('- ') ? 'ul' : 'ol', null, linhas.map((l) => h('li', null, ...linhaRica(l.replace(/^(- |\d+\. )/, ''), pasta, a)))))
      } else saida.push(h('p', null, ...linhas.flatMap((l, i) => [...(i ? [h('br', null)] : []), ...linhaRica(l, pasta, a)])))
    }
  }
  return saida
}

export function vistaDoDiff(d: LinhaDoDiff[]): HTMLElement {
  return h('div', { class: 'diff-miolo' }, d.map((l) => {
    if (l.tipo === 'pulo') return h('div', { class: 'd-pulo' }, `… ${l.n} ${l.n === 1 ? 'linha igual' : 'linhas iguais'}`)
    const sinal = { igual: ' ', entra: '+', sai: '−' }[l.tipo], [de, ate] = l.trecho ?? [0, 0]
    return h('div', { class: `d-${l.tipo}` }, h('span', { class: 'd-sinal' }, sinal),
      ate > de ? [l.texto.slice(0, de), h('mark', { class: 'd-trecho' }, l.texto.slice(de, ate)), l.texto.slice(ate)] : l.texto || ' ')
  }))
}
