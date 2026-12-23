// O painel da direita: o resumo do chat ("Este chat"), os arquivos da pasta e, por cima, um arquivo aberto com as mudanças.
import { contar, diff } from '../diff.ts'
import { h, icone } from '../dom.ts'
import { AGENTES, app, chatAtivo, ESFORCOS, modeloDe, MODOS, type Chat, type Pasta } from '../estado.ts'
import { linguagem, mudou, voltar } from '../pasta.ts'
import { colorir, copiar, vistaDoDiff } from '../texto.ts'
import { proximaSugestao } from '../agente.ts'
import { abrirArquivo, fecharDireita, mandar, redesenhar } from './acoes.ts'
import { barras, contas, glifo } from './conversa.ts'
import { aviso } from './sobrepostos.ts'

let mostrado = ''
export const direita = h('aside', { class: 'direita', hidden: true, 'aria-label': 'Ao lado da conversa' })

function desfazerArquivos(p: Pasta, l: string[]) {
  const antes = { ...p.arquivos }
  voltar(p, l)
  const refazer = () => { p.passos.pop(); p.arquivos = antes; atualizar(p) }
  aviso(l.length > 1 ? `${l.length} arquivos voltaram ao último commit` : `${l[0]!.split('/').pop()} voltou ao último commit`, { rotulo: 'Refazer', fazer: refazer })
  atualizar(p)
}
function atualizar(p: Pasta) { for (const c of app.chats) if (c.pasta === p && !c.turno) c.sugestao = proximaSugestao(c); redesenhar() }

/** Parte o código já colorido em linhas, fechando e reabrindo as cores que atravessam a quebra. */
function emLinhas(f: DocumentFragment): HTMLElement[] {
  const linhas: HTMLElement[] = [h('span', { class: 'l-texto' })]
  for (const n of [...f.childNodes]) {
    const classe = n instanceof HTMLElement ? n.className : ''
    ;(n.textContent ?? '').split('\n').forEach((t, i) => { if (i) linhas.push(h('span', { class: 'l-texto' })); if (t) linhas.at(-1)!.append(classe ? h('span', { class: classe }, t) : t) })
  }
  return linhas
}
const fechar = () => h('button', { class: 'bi', type: 'button', title: 'Fechar (Ctrl+J)', 'aria-label': 'Fechar o painel', onclick: fecharDireita }, icone('panel-right-close', 16))
const doArquivo = (nome: string) => (/\.(md|json|txt)$/.test(nome) ? 'file-text' : 'file-code')

export function desenharDireita() {
  const c = chatAtivo(), aberta = app.direita && app.tela === 'conversas' && Boolean(c)
  document.body.classList.toggle('com-direita', aberta); document.body.classList.toggle('com-arquivo', aberta && Boolean(app.arquivo))
  direita.hidden = !aberta
  if (!aberta || !c) { mostrado = ''; direita.replaceChildren(); return }
  const a = app.arquivo, p = a?.pasta ?? c.pasta, estado = p ? mudou(p).map((m) => `${m.arquivo}${m.entram}${m.saem}${p.arquivos[m.arquivo]?.length}`).join() : ''
  const chave = [a ? `${a.pasta.caminho}/${a.nome}` : `${app.vista}${c.id}`, a?.linha, a?.mudancas, estado, p && Object.keys(p.arquivos).length, p?.lixo, c.modo, c.modelo, c.esforco, Boolean(c.turno), ...fechadas].join('|')
  if (chave === mostrado) return
  const mesmo = mostrado.split('|')[0] === chave.split('|')[0], rolou = direita.querySelector('.direita-corpo')?.scrollTop ?? 0
  mostrado = chave
  if (a) oArquivo(a); else esteChat(c)
  const corpo = direita.querySelector('.direita-corpo')!
  if (mesmo) corpo.scrollTop = rolou; else corpo.querySelector('.alvo')?.scrollIntoView({ block: 'center' })
}

function esteChat(c: Chat) {
  const aba = (v: typeof app.vista, filho: Node | string, dica: string) => h('button', { class: 'pilula', type: 'button', role: 'tab', title: dica, 'aria-label': dica, 'aria-selected': String(app.vista === v), onclick: () => { app.vista = v; desenharDireita() } }, filho)
  direita.replaceChildren(h('header', null, h('div', { role: 'tablist' }, aba('chat', 'Este chat', 'Este chat'), aba('arquivos', icone('folder', 16), 'Arquivos')), h('span', { class: 'folga' }), fechar()),
    h('div', { class: 'direita-corpo' }, app.vista === 'arquivos' ? arquivos(c.pasta) : resumo(c)))
}
function resumo(c: Chat): Node[] {
  const p = c.pasta, l = p ? mudou(p) : [], m = modeloDe(c), modo = MODOS.find((x) => x.id === c.modo)!
  const grupo = (nome: string, n: number | '', ...f: (Node | false)[]) => h('section', null, h('h3', null, nome, n !== '' && h('span', null, n)), f)
  const linha = (i: Node, texto: string, ...f: (Node | false)[]) => h('div', { class: 'dado' }, i, h('span', { class: 'dado-nome' }, texto), f)
  const saida = [grupo('Agora', '', linha(glifo(m.marca, 15), `${AGENTES[m.marca]} · ${m.curto}`), linha(h('span', { class: `modo ${c.modo}` }, icone(modo.icone, 15)), modo.nome), linha(barras(c.esforco), `Esforço ${ESFORCOS[c.esforco]!.toLowerCase()}`), linha(icone('circle-user-round', 15), 'Principal'))]
  if (!p) return [...saida, grupo('Pasta', '', linha(icone('message-circle', 15), 'Sem pasta'))]
  saida.push(grupo('Pasta', '', h('div', { class: 'dado mono' }, icone('folder', 15), h('span', { class: 'dado-nome' }, p.caminho)), h('div', { class: 'dado mono' }, icone('git-branch', 15), h('span', { class: 'dado-nome' }, 'main'))))
  if (l.length) saida.push(grupo('Mudanças', l.length, ...l.map((x) => h('div', { class: 'dado-caixa' }, h('button', { class: 'dado mono', type: 'button', title: `${x.arquivo}\nVer as mudanças`, disabled: x.apagado, onclick: () => abrirArquivo(p, x.arquivo, undefined, true) },
    icone(doArquivo(x.arquivo), 15), h('span', { class: 'dado-nome' }, x.arquivo.split('/').pop()!), x.novo ? h('span', { class: 'novo' }, 'novo') : contas(x)),
    h('button', { class: 'bi', type: 'button', title: 'Desfazer neste arquivo', 'aria-label': `Desfazer em ${x.arquivo}`, disabled: Boolean(c.turno), onclick: () => desfazerArquivos(p, [x.arquivo]) }, icone('undo-2', 14)))),
    h('button', { class: 'b fantasma', type: 'button', disabled: Boolean(c.turno), onclick: () => desfazerArquivos(p, l.map((x) => x.arquivo)) }, icone('undo-2', 14), 'Desfazer tudo')))
  if (p.lixo && p.projeto.lixo) saida.push(grupo('Na pasta', '', h('div', { class: 'dado mono' }, icone('folder', 15), h('span', { class: 'dado-nome' }, p.projeto.lixo), h('span', { class: 'marca', title: 'Fora do último commit' }, 'A'))))
  saida.push(grupo('Revisão', '', h('button', { class: 'dado', type: 'button', disabled: Boolean(c.turno) || !l.length, title: l.length ? 'Revisar as mudanças agora' : 'Nada para revisar', onclick: () => mandar(c, '/review') }, glifo('codex', 15), h('span', { class: 'dado-nome' }, 'Codex revisa'))))
  return saida
}

const fechadas = new Set<string>()
function arquivos(p: Pasta | null): Node[] {
  if (!p) return [h('p', { class: 'nada' }, 'Este chat não tem pasta')]
  const marcas = new Map(mudou(p).map((m) => [m.arquivo, m])), nomes = Object.keys(p.arquivos).sort((a, b) => Number(b.includes('/')) - Number(a.includes('/')) || a.localeCompare(b)), saida: Node[] = []
  let dir = ''
  for (const n of nomes) {
    const d = n.includes('/') ? n.slice(0, n.lastIndexOf('/')) : '', fechada = fechadas.has(d)
    if (d !== dir) { dir = d; if (d) saida.push(h('button', { class: 'dado mono', type: 'button', 'aria-expanded': String(!fechada), onclick: () => { if (!fechadas.delete(d)) fechadas.add(d); desenharDireita() } }, icone(fechada ? 'folder' : 'folder-open', 15), h('span', { class: 'dado-nome' }, d), icone(fechada ? 'chevron-right' : 'chevron-down', 13))) }
    if (d && fechada) continue
    const m = marcas.get(n)
    saida.push(h('button', { class: `dado mono${d ? ' dentro' : ''}`, type: 'button', onclick: () => abrirArquivo(p, n, undefined, Boolean(m)) }, icone(doArquivo(n), 15), h('span', { class: 'dado-nome' }, n.split('/').pop()!), m && h('span', { class: `marca${m.novo ? '' : ' mudada'}`, title: m.novo ? 'Arquivo novo' : 'Mudou' }, m.novo ? 'A' : 'M')))
  }
  return saida.length ? [h('section', null, h('h3', null, p.projeto.nome), saida)] : [h('p', { class: 'nada' }, 'A pasta está vazia')]
}

function oArquivo(a: NonNullable<typeof app.arquivo>) {
  const p = a.pasta, texto = p.arquivos[a.nome], antes = p.commit[a.nome] ?? '', d = diff(antes, texto ?? '', 3), n = contar(d), mexido = n.entram + n.saem > 0
  const mudancas = Boolean(a.mudancas) && mexido, ocupada = app.chats.some((c) => c.pasta === p && c.turno)
  const seg = (v: boolean, rotulo: string) => h('button', { class: 'segmento', type: 'button', role: 'tab', 'aria-selected': String(mudancas === v), onclick: () => { a.mudancas = v; desenharDireita() } }, rotulo)
  let corpo: HTMLElement
  if (texto === undefined) corpo = h('p', { class: 'nada' }, 'Este arquivo não existe mais na pasta')
  else if (mudancas) corpo = vistaDoDiff(d)
  else {
    // Quais linhas são novas: o diff com contexto infinito, na ordem.
    const novas = new Set<number>(); let k = 0
    for (const l of diff(antes, texto, 1e6)) if (l.tipo === 'entra') novas.add(++k); else if (l.tipo === 'igual') k++
    corpo = h('pre', { class: 'linhas', tabindex: 0 }, emLinhas(colorir(texto.replace(/\n$/, ''), linguagem(a.nome))).map((l, i) => h('div', { class: `l${novas.has(i + 1) && antes ? ' nova' : ''}${a.linha === i + 1 ? ' alvo' : ''}` }, h('i', null, i + 1), l)))
  }
  direita.replaceChildren(
    h('header', null, h('button', { class: 'bi', type: 'button', title: 'Voltar para Este chat', 'aria-label': 'Voltar', onclick: () => { app.arquivo = null; redesenhar() } }, icone('chevron-left', 16)), h('span', { class: 'arquivo-nome', title: a.nome }, a.nome), mexido && contas(n), h('span', { class: 'folga' }), copiar(texto ?? '', 'Copiar o arquivo'), fechar()),
    mexido && texto !== undefined ? h('div', { class: 'arquivo-barra' }, h('div', { class: 'segmentos', role: 'tablist' }, seg(true, 'Mudanças'), seg(false, 'Arquivo')), h('span', { class: 'folga' }), h('button', { class: 'b fantasma', type: 'button', disabled: ocupada, onclick: () => { app.arquivo = null; desfazerArquivos(p, [a.nome]) } }, icone('undo-2', 14), 'Desfazer')) : '',
    h('div', { class: 'direita-corpo de-arquivo' }, corpo))
}
