// A coluna da esquerda: buscar, as três telas e a lista de cada uma (conversas agrupadas, ou bots, canais e fluxos).
import { h, haQuanto, icone, relogio, REPOSITORIO, sem } from '../dom.ts'
import { app, painelAtivo, type Chat, type Tela } from '../estado.ts'
import type { Icone } from '../icones.ts'
import { rosto } from '../malha.ts'
import { BOTS, botDe, fluxos, novoCanal, novoFluxo, quandoDaSala, quandoRoda, salas, trabalhando, type Sala } from '../time.ts'
import { abrirAoLado, abrirNoTime, arquivar, cabeOutro, chatNovo, escolherPasta, irPara, pendentes, proximaPendencia, redesenhar, selecionar, time } from './acoes.ts'
import { arrastar } from './arrastar.ts'
import { abrirMenu, aviso, type ItemDeMenu } from './sobrepostos.ts'

export const itensDoChat = (c: Chat): ItemDeMenu[] => [
  { titulo: 'Abrir ao lado', icone: 'columns-2', atalho: 'Ctrl+clique', desligado: !cabeOutro() && 'Falta largura para outro painel', fazer: () => abrirAoLado(c.id) },
  { titulo: c.fixado ? 'Desafixar' : 'Fixar', icone: c.fixado ? 'pin-off' : 'pin', fazer: () => { c.fixado = !c.fixado; redesenhar() } },
  { titulo: 'Renomear', icone: 'pencil', fazer: () => renomear(c) },
  { titulo: 'Arquivar', icone: 'archive', atalho: 'Ctrl+Alt+A', separa: true, fazer: () => arquivar(c) },
]
let renomeando: string | null = null
function renomear(c: Chat) { renomeando = c.id; app.tela = 'conversas'; time.aberto = null; redesenhar(); document.querySelector<HTMLInputElement>('.linha-nome')?.select() }

export const estadoDoChat = (c: Chat) => (c.pedido ? 'espera' : c.turno ? 'rodando' : c.naoLido ? 'nova' : c.parado ? 'parado' : '')
const DITO = { espera: 'esperando você', rodando: 'trabalhando', nova: 'resposta nova', parado: 'parado', '': '' }
export const sinal = (c: Chat) => { const e = estadoDoChat(c); return e && h('i', { class: `sinal ${e}`, title: DITO[e] }) }

const HORA = 3_600_000
/** Os grupos da lista, como no app: quem espera você, as fixadas e o resto por data. */
function grupos(l: Chat[]): [string, Chat[]][] {
  const espera = l.filter((c) => pendentes().includes(c)), fixas = l.filter((c) => c.fixado && !espera.includes(c)), resto = l.filter((c) => !espera.includes(c) && !fixas.includes(c))
  const ha = (c: Chat) => (Date.now() - c.em) / HORA
  return [['Esperando você', espera], ['Fixadas', fixas], ['Hoje', resto.filter((c) => ha(c) < 24)], ['Esta semana', resto.filter((c) => ha(c) >= 24 && ha(c) < 168)], ['Mais antigas', resto.filter((c) => ha(c) >= 168)]]
}

function realcado(texto: string, termo: string) {
  const i = termo ? sem(texto).indexOf(sem(termo)) : -1
  return i < 0 ? [texto] : [texto.slice(0, i), h('mark', null, texto.slice(i, i + termo.length)), texto.slice(i + termo.length)]
}
function trechoDe(c: Chat, termo: string): string | null {
  const t = sem(termo)
  if (c.pasta && sem(c.pasta.projeto.nome).includes(t)) return c.pasta.caminho
  for (const i of c.itens) {
    const x = i.tipo === 'texto' ? i.md.replace(/```\w*|[`*]|\]\(#pedir\)/g, '') : i.tipo === 'voce' ? i.texto : ''
    const k = sem(x).indexOf(t)
    if (k >= 0) return `${k > 24 ? '…' : ''}${x.slice(Math.max(0, k - 24), k + 60).replace(/\s+/g, ' ')}`
  }
  return null
}
export const honesto = () => h('p', { class: 'honesto' }, 'Exemplo: respostas simuladas. ', h('a', { href: REPOSITORIO, target: '_blank', rel: 'noopener' }, 'Código no GitHub'))

let termo = ''
export class Lateral {
  raiz: HTMLElement
  private nav = h('nav', { class: 'telas', 'aria-label': 'Telas' })
  private lista = h('nav', { class: 'lista', 'aria-label': 'Lista' })
  campo = h('input', { type: 'search', placeholder: 'Buscar', 'aria-label': 'Buscar', spellcheck: 'false', autocomplete: 'off' })
  private mais = h('button', { class: 'mais', type: 'button', title: 'Novo chat (Ctrl+N)', 'aria-label': 'Novo chat', onclick: chatNovo, oncontextmenu: (e: Event) => { e.preventDefault(); escolherPasta() } }, icone('plus', 16))
  constructor() {
    this.campo.oninput = () => { termo = this.campo.value.trim(); this.desenhar() }
    this.campo.onkeydown = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.limpar(); document.querySelector<HTMLElement>('.painel.ativo textarea')?.focus() }
      else if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const ls = [...this.lista.querySelectorAll<HTMLElement>('.linha')]; if (!ls.length) return
        e.preventDefault(); if (e.key === 'Enter') { ls[0]!.click(); this.limpar() } else ls.at(e.key === 'ArrowDown' ? 0 : -1)!.focus()
      }
    }
    this.lista.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      const ls = [...this.lista.querySelectorAll<HTMLElement>('.linha')], i = ls.indexOf(document.activeElement as HTMLElement)
      if (i >= 0) { e.preventDefault(); ls[(i + (e.key === 'ArrowDown' ? 1 : -1) + ls.length) % ls.length]!.focus() }
    })
    this.raiz = h('aside', { class: 'lateral', 'aria-label': 'Lista de chats' },
      h('header', null, h('label', { class: 'busca' }, icone('search', 14), this.campo), this.mais), this.nav, this.lista, honesto())
  }
  limpar() { this.campo.value = ''; termo = ''; this.desenhar() }

  desenhar() {
    const quem = document.activeElement as HTMLElement | null, foco = quem && this.raiz.contains(quem) ? quem.dataset : null
    const telas: [Tela, Icone, string][] = [['conversas', 'messages-square', 'Conversas'], ['ideias', 'lightbulb', 'Ideias'], ['bots', 'bot', 'Bots']]
    this.nav.replaceChildren(...telas.map(([id, i, nome]) => h('button', { class: 'tela', type: 'button', 'data-tela': id, 'aria-current': app.tela === id ? 'page' : undefined, onclick: () => { this.limpar(); irPara(id) } }, icone(i, 16), nome)))
    this.mais.hidden = app.tela === 'bots'
    const rolou = this.lista.scrollTop
    if (app.tela === 'bots') this.bots(); else this.conversas()
    this.lista.scrollTop = rolou
    if (foco?.chat) this.lista.querySelector<HTMLElement>(`[data-chat="${foco.chat}"]`)?.focus({ preventScroll: true })
    else if (foco?.tela) this.nav.querySelector<HTMLElement>(`[data-tela="${foco.tela}"]`)?.focus({ preventScroll: true })
  }

  // ------------------------------------------------------------ conversas

  private conversas() {
    const chats = app.chats.filter((c) => !c.arquivado).sort((a, b) => b.em - a.em)
    if (termo) {
      const l = chats.map((c) => ({ c, trecho: sem(c.titulo).includes(sem(termo)) ? '' : trechoDe(c, termo) })).filter((x) => x.trecho !== null)
      this.lista.replaceChildren(l.length ? h('div', { class: 'grupo' }, this.cabeca('Achados', l.length), ...l.map(({ c, trecho }) => this.linha(c, trecho ?? ''))) : h('p', { class: 'nada' }, `Nada com “${termo}”`))
      return
    }
    this.lista.replaceChildren(...grupos(chats).filter(([, l]) => l.length).map(([nome, l]) => {
      const fechado = app.recolhidas.has(nome)
      return h('div', { class: 'grupo' }, this.cabeca(nome, l.length, fechado), fechado ? [] : l.map((c) => this.linha(c, '')))
    }), ...(chats.length ? [] : [h('p', { class: 'nada' }, 'Nenhum chat na lista')]))
  }
  private cabeca(nome: string, n: number, fechado?: boolean) {
    const b = h('button', { class: 'grupo-nome', type: 'button', disabled: fechado === undefined, 'aria-expanded': fechado === undefined ? undefined : String(!fechado), onclick: () => { if (!app.recolhidas.delete(nome)) app.recolhidas.add(nome); this.desenhar() } }, nome, h('span', null, n), fechado !== undefined && icone(fechado ? 'chevron-right' : 'chevron-down', 14))
    return h('div', { class: 'grupo-topo' }, b, nome === 'Esperando você' && n > 1 && h('button', { class: 'bi', type: 'button', title: 'Ir à próxima (Ctrl+G)', 'aria-label': 'Ir à próxima que espera você', onclick: () => proximaPendencia() }, icone('play', 14)))
  }
  private linha(c: Chat, trecho: string) {
    const ativo = app.tela === 'conversas' && painelAtivo()?.chat === c.id, vivo = c.turno && !c.pedido, e = estadoDoChat(c)
    if (renomeando === c.id) {
      const campo = h('input', { class: 'linha-nome', value: c.titulo, 'aria-label': 'Nome do chat', onclick: (ev: Event) => ev.stopPropagation() })
      const fim = (vale: boolean) => { if (renomeando !== c.id) return; renomeando = null; if (vale && campo.value.trim()) c.titulo = campo.value.trim(); redesenhar() }
      campo.onblur = () => fim(true)
      campo.onkeydown = (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') fim(true); else if (ev.key === 'Escape') { ev.preventDefault(); fim(false) } }
      return h('div', { class: 'linha-caixa escolhida' }, h('div', { class: 'linha' }, campo))
    }
    const sub = trecho || (c.rascunho.trim() && !ativo ? `Rascunho: ${c.rascunho.trim()}` : '')
    const b = h('button', { class: 'linha', type: 'button', 'data-chat': c.id, 'aria-current': ativo ? 'true' : undefined, title: `${c.titulo}\n${c.pasta?.caminho ?? 'Sem pasta'}${DITO[e] ? `\n${DITO[e]}` : ''}` },
      h('span', { class: 'linha-meio' }, h('span', { class: 'linha-titulo' }, realcado(c.titulo, termo)), sub && h('span', { class: 'linha-sub' }, !trecho && icone('pencil', 12), realcado(sub, trecho ? termo : ''))),
      sinal(c), c.fixado && !e && icone('pin', 12), h('span', { class: 'linha-hora', ...(vivo ? { 'data-desde': c.turno!.desde } : {}) }, vivo ? relogio(Date.now() - c.turno!.desde) : haQuanto(c.em)))
    b.onclick = (ev) => { if (ev.ctrlKey || ev.metaKey) abrirAoLado(c.id); else selecionar(c.id) }
    b.ondblclick = () => renomear(c)
    b.onauxclick = (ev) => { if (ev.button === 1) { ev.preventDefault(); abrirAoLado(c.id) } }
    arrastar(b, c.id)
    const mais = h('button', { class: 'bi', type: 'button', title: 'Mais opções', 'aria-label': `Opções de ${c.titulo}`, onclick: () => abrirMenu(mais, itensDoChat(c), { largura: 230 }) }, icone('ellipsis', 15))
    const cx = h('div', { class: `linha-caixa ${e}${ativo ? ' escolhida' : ''}` }, b, h('div', { class: 'linha-acoes' },
      cabeOutro() && !app.paineis.some((p) => p.chat === c.id) && h('button', { class: 'bi', type: 'button', title: 'Abrir ao lado (Ctrl+clique)', 'aria-label': `Abrir ${c.titulo} ao lado`, onclick: () => abrirAoLado(c.id) }, icone('columns-2', 15)), mais))
    cx.oncontextmenu = (ev) => { ev.preventDefault(); abrirMenu({ x: ev.clientX, y: ev.clientY }, itensDoChat(c), { largura: 230 }) }
    return cx
  }

  // ------------------------------------------------------------ bots, canais e fluxos

  private bots() {
    const casa = (...t: string[]) => t.some((x) => sem(x).includes(sem(termo)))
    const topo = (nome: string, ...acoes: Node[]) => h('div', { class: 'grupo-topo do-time' }, h('span', { class: 'grupo-nome' }, nome), acoes)
    const acao = (i: Icone, dica: string, fazer: () => void) => h('button', { class: 'bi', type: 'button', title: dica, 'aria-label': dica, onclick: fazer }, icone(i, i === 'plus' ? 16 : 14))
    const soNoApp = (o: string) => () => aviso(`${o} fica no app. Aqui o time já vem pronto.`)
    const linha = (tipo: 'sala' | 'fluxo', id: string, marca: Node, nome: string, chip: string, quando: string, sub: string) =>
      h('button', { class: 'linha do-time', type: 'button', 'data-item': id, 'aria-current': time.aberto?.id === id ? 'true' : undefined, onclick: () => abrirNoTime(tipo, id) }, marca,
        h('span', { class: 'linha-meio' }, h('span', { class: 'linha-de-cima' }, h('span', { class: 'linha-titulo' }, realcado(nome, termo)), chip && h('span', { class: 'papel' }, chip), h('span', { class: 'folga' }), h('span', { class: 'linha-hora' }, quando)), h('span', { class: 'linha-sub' }, sub)))
    const ultima = (s: Sala) => { const f = s.falas.at(-1); if (!f) return 'Sem mensagens'; if (f.vivo && !f.texto) return s.tipo === 'canal' ? `${botDe(f.de)!.nome} está escrevendo…` : 'Escrevendo…'; return `${s.tipo === 'canal' ? `${f.de ? botDe(f.de)!.nome : 'Você'}: ` : ''}${f.texto}` }
    this.lista.replaceChildren(
      topo('Bots', acao('compass', 'Explorar bots prontos', soNoApp('Explorar bots prontos')), acao('pencil', 'Editar os bots', soNoApp('Editar os bots')), acao('plus', 'Novo bot', soNoApp('Criar um bot'))),
      ...BOTS.filter((b) => casa(b.nome, b.papel)).map((b) => { const s = salas.find((x) => x.id === b.id)!; return linha('sala', b.id, rosto(b.id, b.giro, 32, trabalhando(b.id) ? 'trabalhando' : 'parado'), b.nome, b.papel, haQuanto(quandoDaSala(s)), ultima(s)) }),
      topo('Canais', acao('plus', 'Novo canal', () => { const s = novoCanal(); abrirNoTime('sala', s.id) })),
      ...salas.filter((s) => s.tipo === 'canal' && casa(s.nome)).map((s) => linha('sala', s.id, marcaDoCanal(s), s.nome, '', haQuanto(quandoDaSala(s)), ultima(s))),
      topo('Fluxos', acao('plus', 'Novo fluxo', () => { const f = novoFluxo(); abrirNoTime('fluxo', f.id) })),
      ...fluxos.filter((f) => casa(f.nome)).map((f) => linha('fluxo', f.id, h('span', { class: 'marca-fluxo' }, icone('workflow', 16)), f.nome, '', f.rodando ? 'agora' : haQuanto(f.em), f.rodando ? f.estado : quandoRoda(f) || f.estado)))
  }
}
/** Até quatro rostos pequenos, em dois por dois. */
export const marcaDoCanal = (s: Sala) => h('span', { class: 'marca-canal' }, s.bots.slice(0, 4).map((id) => { const b = botDe(id)!; return rosto(b.id, b.giro, 15, trabalhando(id, s) ? 'trabalhando' : 'parado') }))
