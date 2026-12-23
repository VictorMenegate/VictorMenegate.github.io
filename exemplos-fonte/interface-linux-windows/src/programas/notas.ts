import { botaoSimb, dois, h, simb, texto } from '../dom.ts'
import { icone } from '../icones.ts'
import { abrir, definirTitulo, fechar, programas, type Conteudo, type Janela } from '../janelas.ts'
import { tela } from '../nucleo.ts'
import { botoesJanela, menu } from './moldura.ts'

// Bloco de notas: uma aba, os menus que fazem algo e a linha de estado embaixo.

const INICIAL = `Lista da interface

- barra em cima, com as cinco áreas
- janelas lado a lado, sem arrastar
- Super abre a visão geral
- os programas são os do Windows

Escreva o que quiser aqui.`

function montar(j: Janela, dado?: string): Conteudo {
  // O dado vem dos arquivos, no formato "nome\ntexto".
  const corte = dado?.indexOf('\n') ?? -1
  const arquivo = dado !== undefined && corte >= 0 ? dado.slice(0, corte) : ''
  const inicio = dado === undefined ? INICIAL : dado.slice(corte + 1)
  let zoom = 100
  let quebra = true

  const campo = h('textarea', { class: 'notas-campo', spellcheck: false, 'aria-label': 'Texto do bloco de notas', wrap: 'soft' })
  campo.value = inicio
  const nome = h('span', { class: 'aba-t' })
  const ponto = h('span', { class: 'aba-ponto', 'aria-hidden': 'true' })
  const posicao = h('span', null)
  const contagem = h('span', null)
  const zoomT = h('span', { class: 'so-largo' })

  function mostrar(): void {
    const v = campo.value
    const mudou = v !== inicio
    const primeira = v.split('\n').find((l) => l.trim())?.trim().slice(0, 32) ?? ''
    const t = arquivo || primeira || 'Sem título'
    texto(nome, t)
    ponto.classList.toggle('sim', mudou)
    definirTitulo(j, `${mudou ? '* ' : ''}${t} - Bloco de Notas`)
    texto(contagem, v.length === 1 ? '1 caractere' : `${v.length} caracteres`)
    cursor()
  }
  function cursor(): void {
    const antes = campo.value.slice(0, campo.selectionStart).split('\n')
    texto(posicao, `Ln ${antes.length}, Col ${(antes.at(-1)?.length ?? 0) + 1}`)
  }
  function ampliar(d: number): void {
    zoom = d === 0 ? 100 : Math.min(200, Math.max(60, zoom + d))
    campo.style.setProperty('--zoom', String(zoom / 100))
    texto(zoomT, `${zoom}%`)
  }
  function por(t: string, fim = t.length): void {
    campo.focus()
    const { selectionStart: a, selectionEnd: b, value: v } = campo
    // O comando do navegador mantém o desfazer; se ele não existir mais, troca o texto direto.
    if (!document.execCommand('insertText', false, t)) campo.setRangeText(t, a, b, 'end')
    if (campo.value !== v) campo.setSelectionRange(a + fim, a + fim)
    mostrar()
  }
  const marca = (m: string) => () => {
    const s = campo.value.slice(campo.selectionStart, campo.selectionEnd)
    por(`${m}${s}${m}`, s ? s.length + m.length * 2 : m.length)
  }
  const naLinha = (m: string) => () => {
    const i = campo.value.lastIndexOf('\n', campo.selectionStart - 1) + 1
    const p = campo.selectionStart
    campo.setSelectionRange(i, i)
    por(m)
    campo.setSelectionRange(p + m.length, p + m.length)
  }

  campo.addEventListener('input', mostrar)
  for (const e of ['keyup', 'pointerup', 'select', 'focus']) campo.addEventListener(e, cursor)

  const f = (s: Parameters<typeof botaoSimb>[0], n: string, a: () => void) => {
    const b = botaoSimb(s, n, a, 18, 'nf')
    b.addEventListener('mousedown', (e) => e.preventDefault())
    return b
  }
  const agora = (): string => {
    const d = new Date()
    return `${dois(d.getHours())}:${dois(d.getMinutes())} ${d.toLocaleDateString('pt-BR')}`
  }

  const el = h('div', { class: 'win notas' },
    h('header', { class: 'faixa', 'data-alca': '' },
      icone('notas', 17),
      h('div', { class: 'aba' }, nome, ponto, h('button', { type: 'button', class: 'aba-x', 'aria-label': 'Fechar aba', tabIndex: -1, onclick: () => fechar(j) }, simb('close', 14))),
      h('button', { type: 'button', class: 'faixa-mais', 'aria-label': 'Nova janela', onclick: () => { abrir('notas', { dado: '\n' }) } }, simb('add', 16)),
      botoesJanela(j)),
    h('div', { class: 'notas-barra' },
      menu('Arquivo', () => [
        { nome: 'Nova janela', acao: () => { abrir('notas', { dado: '\n' }) } },
        { nome: 'Limpar tudo', acao: () => { campo.select(); por('') } },
        { nome: 'Fechar', acao: () => fechar(j) },
      ]),
      menu('Editar', () => [
        { nome: 'Desfazer', tecla: 'Ctrl Z', acao: () => { campo.focus(); document.execCommand('undo'); mostrar() } },
        { nome: 'Selecionar tudo', tecla: 'Ctrl A', acao: () => { campo.focus(); campo.select() } },
        { nome: 'Data e hora', tecla: 'F5', acao: () => por(agora()) },
      ]),
      menu('Exibir', () => [
        { nome: 'Aumentar', acao: () => ampliar(10) },
        { nome: 'Diminuir', acao: () => ampliar(-10) },
        { nome: 'Tamanho normal', acao: () => ampliar(0) },
        { nome: quebra ? 'Não quebrar linhas' : 'Quebrar linhas', acao: () => { quebra = !quebra; campo.classList.toggle('corrido', !quebra) } },
      ]),
      h('div', { class: 'notas-f' },
        f('title', 'Título', naLinha('# ')), f('format_list_bulleted', 'Lista', naLinha('- ')),
        f('format_bold', 'Negrito', marca('**')), f('format_italic', 'Itálico', marca('_')))),
    campo,
    h('footer', { class: 'notas-pe' }, posicao, contagem, h('span', { class: 'so-largo cresce' }, 'Texto sem formatação'), zoomT, h('span', { class: 'so-largo' }, 'Windows (CRLF)'), h('span', { class: 'so-largo' }, 'UTF-8')))

  campo.addEventListener('keydown', (e) => {
    if (e.key === 'F5') { e.preventDefault(); por(agora()) }
    if (e.key === 'Tab' && !e.shiftKey && !e.altKey) { e.preventDefault(); por('  ') }
  })
  ampliar(0)
  mostrar()
  return { el, focar: () => { if (!tela.toque) campo.focus({ preventScroll: true }) } }
}

programas.notas = {
  nome: 'Bloco de Notas', processo: 'notas', montar,
  solta: (l, a, c) => c ? { x: l * 0.04, y: a * 0.05, l: l * 0.82, a: a * 0.4 } : { x: l * 0.46, y: a * 0.06, l: l * 0.46, a: a * 0.56 },
}
