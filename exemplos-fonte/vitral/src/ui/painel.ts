// As conversas lado a lado: abas em pílula, busca na conversa e a divisória que arrasta.
import { celular, h, icone, sem } from '../dom.ts'
import { app, chatDe, type Painel } from '../estado.ts'
import { abrirDireita, chatNovo, escolherPasta, fecharAba, fecharPainel, redesenhar, selecionar } from './acoes.ts'
import { arrastar } from './arrastar.ts'
import { vistaDe } from './conversa.ts'
import { estadoDoChat, itensDoChat, sinal } from './lateral.ts'
import { abrirMenu, aviso } from './sobrepostos.ts'

type Marcas = { set: (n: string, h: unknown) => void; delete: (n: string) => void }
const marcas = (CSS as unknown as { highlights?: Marcas }).highlights
const Marca = (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight

class VistaDoPainel {
  raiz: HTMLElement
  private abas = h('div', { class: 'abas', role: 'tablist' })
  private topo: HTMLElement
  private corpo = h('div', { class: 'painel-corpo' })
  private buscaEl: HTMLElement | null = null
  private campo = h('input', { type: 'text', placeholder: 'Buscar na conversa', 'aria-label': 'Buscar na conversa', spellcheck: 'false', autocomplete: 'off' })
  private conta = h('span', { class: 'busca-conta' })
  private limpa = h('button', { class: 'bi', type: 'button', title: 'Limpar', 'aria-label': 'Limpar a busca', onclick: () => { this.campo.value = ''; this.campo.focus(); if (this.p.busca) { this.p.busca.termo = ''; this.buscar(false) } } }, icone('x', 12))
  private achados: Range[] = []
  mostrado = ''
  p: Painel
  constructor(p: Painel) {
    this.p = p
    this.topo = h('header', { class: 'painel-topo' })
    this.raiz = h('section', { class: 'painel', 'data-painel': p.id, 'aria-label': 'Painel de conversa' }, this.topo, this.corpo)
    // Desenha só depois do clique: trocar o botão entre o apertar e o soltar perde o clique.
    this.raiz.addEventListener('pointerdown', () => { if (app.ativo !== p.id) { app.ativo = p.id; addEventListener('pointerup', () => setTimeout(() => redesenhar({ lista: true })), { once: true }) } }, true)
    this.raiz.addEventListener('focusin', () => { if (app.ativo !== p.id) { app.ativo = p.id; redesenhar({ lista: true }) } })
    this.campo.oninput = () => { if (p.busca) { p.busca.termo = this.campo.value; p.busca.atual = -1; this.buscar(true) } }
    this.campo.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); this.andar((e.key === 'Enter' && !e.shiftKey) || e.key === 'ArrowDown' ? 1 : -1) }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.fecharBusca() }
    }
  }
  desenhar(ultimo: boolean) {
    const { p } = this, c = chatDe(p.chat)
    this.raiz.classList.toggle('ativo', app.ativo === p.id)
    this.raiz.style.flexGrow = String(p.largura)
    this.abas.replaceChildren(...p.abas.map((id) => chatDe(id)!).filter(Boolean).map((x) => {
      const eu = x.id === p.chat, e = estadoDoChat(x)
      const b = h('button', { class: 'aba', type: 'button', role: 'tab', 'aria-selected': String(eu), title: `${x.titulo}\n${x.pasta?.caminho ?? 'Sem pasta'}`, onclick: () => selecionar(x.id) }, (e === 'rodando' || e === 'espera') && sinal(x), h('span', { class: 'aba-nome' }, x.titulo))
      b.onauxclick = (ev) => { if (ev.button === 1) { ev.preventDefault(); fecharAba(p, x.id) } }
      arrastar(b, x.id)
      const cx = h('div', { class: `aba-caixa${eu ? ' escolhida' : e ? ` ${e}` : ''}` }, b, h('button', { class: 'aba-x', type: 'button', title: 'Fechar a aba', 'aria-label': `Fechar a aba ${x.titulo}`, onclick: () => fecharAba(p, x.id) }, icone('x', 12)))
      cx.oncontextmenu = (ev) => { ev.preventDefault(); abrirMenu({ x: ev.clientX, y: ev.clientY }, this.itensDaAba(x.id), { largura: 240 }) }
      return cx
    }))
    const bi = (classe: string, i: Parameters<typeof icone>[0], dica: string, fazer: () => void, filho?: Node | false) => h('button', { class: `bi ${classe}`, type: 'button', title: dica, 'aria-label': dica, onclick: fazer }, icone(i, i === 'square' ? 13 : 16), filho)
    const espera = celular() && app.chats.some((x) => !x.arquivado && x.id !== p.chat && (x.pedido || x.naoLido))
    this.topo.replaceChildren(
      (celular() || !app.lista) && app.paineis[0] === p ? bi('abre-lista', 'menu', 'Mostrar a lista (Ctrl+B)', () => { if (celular()) app.gaveta = true; else app.lista = true; redesenhar() }, espera && h('i', { class: 'sinal nova' })) : '',
      this.abas, h('span', { class: 'folga' }), bi('novo-chat', 'plus', 'Novo chat (Ctrl+N)', () => { app.ativo = p.id; chatNovo() }),
      ...(ultimo && !celular() ? [bi('', 'minus', 'Minimizar', () => aviso('No app, este botão minimiza a janela.')), bi('', 'square', 'Tela cheia', telaCheia), app.paineis.length > 1 ? bi('', 'x', 'Fechar este painel', () => fecharPainel(p)) : bi('', 'x', 'Fechar', () => aviso('No app, este botão fecha a janela.'))] : []))
    this.apertar()
    if (!c) { this.corpo.replaceChildren(); this.mostrado = ''; return }
    const v = vistaDe(c)
    if (this.mostrado !== c.id || v.raiz.parentElement !== this.corpo) { this.corpo.replaceChildren(v.raiz); this.mostrado = c.id; v.desenhar(); v.mostrar() } else v.desenhar()
    this.busca()
  }
  /** As abas que não cabem viram um "+2" com a lista delas. A escolhida fica sempre à vista. */
  apertar() {
    this.abas.querySelector('.aba-mais')?.remove()
    const l = [...this.abas.querySelectorAll<HTMLElement>('.aba-caixa')], cabem = () => this.abas.scrollWidth <= this.abas.clientWidth + 1
    for (const e of l) e.hidden = false
    this.abas.classList.remove('uma')
    if (cabem()) return
    const fora: number[] = [], mais = h('button', { class: 'aba-mais', type: 'button', title: 'Outras abas', 'aria-haspopup': 'menu' })
    this.abas.append(mais)
    for (let i = l.length - 1; i >= 0 && !cabem(); i--) if (!l[i]!.classList.contains('escolhida')) { l[i]!.hidden = true; fora.unshift(i); mais.textContent = `+${fora.length}` }
    if (!fora.length) mais.remove()
    if (fora.length === l.length - 1) this.abas.classList.add('uma')
    mais.classList.toggle('nova', fora.some((i) => chatDe(this.p.abas[i]!)?.naoLido || chatDe(this.p.abas[i]!)?.pedido))
    mais.onclick = () => abrirMenu(mais, fora.map((i) => chatDe(this.p.abas[i]!)!).map((x) => ({ titulo: x.titulo, icone: (sinal(x) || undefined) as HTMLElement | undefined, fazer: () => selecionar(x.id) })).map(({ icone: i, ...r }) => (i ? { ...r, icone: i } : r)), { largura: 260, direita: true })
  }
  private itensDaAba(id: string) {
    const { p } = this, c = chatDe(id)!
    return [...itensDoChat(c), { titulo: 'Este chat', icone: 'list-tree' as const, atalho: 'Ctrl+J', separa: true, fazer: () => { selecionar(id); abrirDireita() } }, { titulo: 'Fechar a aba', icone: 'x' as const, atalho: 'Ctrl+W', fazer: () => fecharAba(p, id) }]
  }

  // ------------------------------------------------------------ busca na conversa

  abrirBusca() { this.p.busca ??= { termo: '', atual: -1 }; this.busca(); this.campo.focus(); this.campo.select() }
  fecharBusca() { this.p.busca = undefined; this.busca(); if (!celular()) this.foco() }
  foco() { const c = chatDe(this.p.chat); if (c) vistaDe(c).campo.focus({ preventScroll: true }) }
  /** Ao abrir: dá o foco sem puxar a página de fora do iframe. */
  campoSemRolar() { if (window === parent) this.foco() }
  private busca() {
    const b = this.p.busca
    if (!b) { if (this.buscaEl) { this.buscaEl.remove(); this.buscaEl = null; this.achados = []; this.campo.value = ''; pintarAchados() } return }
    if (!this.buscaEl) {
      this.buscaEl = h('div', { class: 'busca-conversa', role: 'search' }, h('label', { class: 'busca-campo' }, icone('search', 13), this.campo, this.limpa), this.conta,
        h('button', { class: 'bi', type: 'button', title: 'Anterior (Shift+F3)', 'aria-label': 'Achado anterior', onclick: () => this.andar(-1) }, icone('chevron-up', 16)),
        h('button', { class: 'bi', type: 'button', title: 'Próximo (F3)', 'aria-label': 'Próximo achado', onclick: () => this.andar(1) }, icone('chevron-down', 16)),
        h('button', { class: 'bi', type: 'button', title: 'Fechar (Esc)', 'aria-label': 'Fechar a busca', onclick: () => this.fecharBusca() }, icone('x', 16)))
      this.raiz.append(this.buscaEl); this.campo.value = b.termo; this.campo.focus()
    }
    this.buscar(false)
  }
  private buscar(ir: boolean) {
    const b = this.p.busca!, c = chatDe(this.p.chat), t = sem(b.termo.trim())
    this.achados = []
    if (t && c) {
      const raiz = vistaDe(c).coluna, anda = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
      // Junta o texto de cada bloco, para achar também o que atravessa um trecho em negrito ou em código.
      for (const bloco of raiz.querySelectorAll('.faixa-texto, .b-texto p, .b-texto li, .b-texto pre, .passo-nome, .saida, .diff-miolo > div')) {
        anda.currentNode = bloco
        const nos: [Text, number][] = []; let tudo = ''
        for (let n = anda.nextNode() as Text | null; n && bloco.contains(n); n = anda.nextNode() as Text | null) { nos.push([n, tudo.length]); tudo += n.data }
        // Tirar acento não muda o número de letras quando cada letra é tratada sozinha.
        const plano = [...tudo].map((x) => sem(x).slice(0, x.length).padEnd(x.length)).join('')
        const ponto = (k: number, fim: boolean): [Text, number] => { const [n, de] = nos.findLast(([, d]) => (fim ? d < k : d <= k))!; return [n, k - de] }
        for (let k = plano.indexOf(t); k >= 0; k = plano.indexOf(t, k + t.length)) { const r = document.createRange(); r.setStart(...ponto(k, false)); r.setEnd(...ponto(k + t.length, true)); this.achados.push(r) }
      }
    }
    const n = this.achados.length
    if (ir && n) b.atual = n - 1; else b.atual = n ? Math.min(Math.max(b.atual, 0), n - 1) : -1
    this.conta.textContent = !t ? '' : n ? `${b.atual + 1} de ${n}` : 'nada'
    this.limpa.hidden = !b.termo
    this.conta.classList.toggle('zero', Boolean(t) && !n)
    pintarAchados(); if (ir) this.mostrarAchado()
  }
  andar(passo: number) {
    const b = this.p.busca, n = this.achados.length
    if (!b || !n) return
    b.atual = (b.atual + passo + n) % n; this.conta.textContent = `${b.atual + 1} de ${n}`; pintarAchados(); this.mostrarAchado()
  }
  private mostrarAchado() {
    const r = this.achados[this.p.busca!.atual], c = chatDe(this.p.chat); if (!r || !c) return
    const rol = vistaDe(c).rolagem, q = r.getBoundingClientRect(), v = rol.getBoundingClientRect()
    if (q.top < v.top + 90 || q.bottom > v.bottom - 60) rol.scrollTop += q.top - v.top - v.height * 0.4
  }
  /** Os achados deste painel: o atual e os outros. */
  marcasDaBusca() { const a = this.p.busca?.atual ?? -1; return { atual: this.achados[a], outros: this.achados.filter((_, i) => i !== a) } }
}
function pintarAchados() {
  if (!marcas || !Marca) return
  const m = [...vistasDosPaineis.values()].map((v) => v.marcasDaBusca())
  marcas.set('achado', new Marca(...m.flatMap((x) => x.outros))); marcas.set('achado-atual', new Marca(...m.flatMap((x) => (x.atual ? [x.atual] : []))))
}

const vistasDosPaineis = new Map<number, VistaDoPainel>()
export const fileira = h('main', { class: 'fileira', 'aria-label': 'Conversas abertas' })
export function desenharPaineis() {
  const vivos = app.cheio && app.paineis.length > 1 ? app.paineis.filter((p) => p.id === app.ativo) : app.paineis
  for (const [id, v] of vistasDosPaineis) if (!vivos.some((p) => p.id === id)) { v.raiz.remove(); if (!app.paineis.some((p) => p.id === id)) vistasDosPaineis.delete(id) }
  const ordem: HTMLElement[] = []
  vivos.forEach((p, i) => {
    let v = vistasDosPaineis.get(p.id)
    if (!v) { v = new VistaDoPainel(p); vistasDosPaineis.set(p.id, v) }
    if (i) ordem.push(divisoria(vivos[i - 1]!, p))
    ordem.push(v.raiz)
  })
  if (!vivos.length) ordem.push(h('div', { class: 'sem-painel' }, h('div', null, h('h2', null, 'Nenhuma conversa aberta'), h('p', null, 'Escolha uma na lista ou comece outra.'), h('button', { class: 'b claro', type: 'button', onclick: () => { const c = app.chats.find((x) => !x.arquivado); if (c) selecionar(c.id); else escolherPasta() } }, 'Abrir a última'))))
  const atuais = [...fileira.children].filter((e) => !e.classList.contains('divisoria')), querem = ordem.filter((e) => !e.classList.contains('divisoria'))
  // Só mexe no lugar dos painéis quando a ordem muda: tirar e pôr perderia o foco e a rolagem.
  if (atuais.length !== querem.length || atuais.some((e, i) => e !== querem[i])) { fileira.replaceChildren(...ordem); for (const v of vistasDosPaineis.values()) v.mostrado = '' }
  for (const p of vivos) vistasDosPaineis.get(p.id)!.desenhar(p === vivos.at(-1))
}
function telaCheia() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else document.documentElement.requestFullscreen?.().catch(() => aviso('No app, este botão enche a tela.'))
}
export const vistaAtiva = () => vistasDosPaineis.get(app.ativo) ?? vistasDosPaineis.get(app.paineis[0]?.id ?? -1)

function divisoria(a: Painel, b: Painel) {
  const d = h('div', { class: 'divisoria', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Largura dos painéis', tabindex: 0 }, h('i', null))
  const por = (dx: number) => {
    const ea = vistasDosPaineis.get(a.id)!.raiz, eb = vistasDosPaineis.get(b.id)!.raiz, la = ea.offsetWidth, lb = eb.offsetWidth, soma = a.largura + b.largura
    const nova = Math.min(la + lb - 300, Math.max(300, la + dx)); a.largura = (soma * nova) / (la + lb); b.largura = soma - a.largura
    ea.style.flexGrow = String(a.largura); eb.style.flexGrow = String(b.largura)
    vistasDosPaineis.get(a.id)!.apertar(); vistasDosPaineis.get(b.id)!.apertar()
  }
  d.onpointerdown = (e) => { d.setPointerCapture(e.pointerId); let x = e.clientX; d.onpointermove = (m) => { por(m.clientX - x); x = Math.min(Math.max(m.clientX, 0), innerWidth) }; d.onpointerup = d.onpointercancel = () => { d.onpointermove = null } }
  d.ondblclick = () => { a.largura = b.largura = 1; redesenhar() }
  d.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); por(e.key === 'ArrowLeft' ? -24 : 24) } }
  return d
}
