// Uma conversa: a coluna de leitura e a caixa de mensagem. Uma por chat, montada uma vez e atualizada por blocos:
// só o que mudou de versão é refeito, para o fluxo não piscar nem perder a seleção do texto.
import { contar } from '../diff.ts'
import { celular, h, hora, icone, REPOSITORIO, tecla } from '../dom.ts'
import { AGENTES, ESFORCOS, MODELOS, modeloDe, MODOS, painelAtivo, type Chamada, type Chat, type Item, type Pedido } from '../estado.ts'
import type { Icone } from '../icones.ts'
import { falta, mudou } from '../pasta.ts'
import { copiar, markdown, vistaDoDiff } from '../texto.ts'
import claude from '../claude-glifo.svg'
import codex from '../codex-glifo.svg'
import gemini from '../gemini-glifo.svg'
import { abrirArquivo, abrirDireita, escolherPasta, mandar, parar, redesenhar, seguir } from './acoes.ts'
import { abrirMenu, aviso, fecharMenus, type ItemDeMenu } from './sobrepostos.ts'

const VERBOS: Record<Chamada['nome'], [string, string, string, string, Icone]> = {
  // fazendo, feito, sem efeito, esperando você, ícone
  Read: ['Lendo', 'Leu', 'Não leu', 'Ler', 'book-open'], Grep: ['Buscando', 'Buscou', 'Não buscou', 'Buscar', 'text-search'],
  Glob: ['Listando', 'Listou', 'Não listou', 'Listar', 'folder-search'], Edit: ['Editando', 'Editou', 'Não editou', 'Editar', 'file-pen-line'],
  Write: ['Gravando', 'Gravou', 'Não gravou', 'Gravar', 'file-plus'], Bash: ['Rodando', 'Rodou', 'Não rodou', 'Rodar', 'terminal'],
}
const muda = (c: Chamada) => c.nome === 'Edit' || c.nome === 'Write'
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const duracao = (ms: number) => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s / 60} min` }
const MAX_EDITADOS = 5
type Bloco = { chave: string; versao: string; classe: string; fazer: () => (Node | string | false)[] }

const GLIFOS = { claude, codex, gemini }
export const glifo = (marca: keyof typeof GLIFOS, lado = 14) => h('span', { class: `glifo ${marca}`, style: `--lado:${lado}px;--glifo:url("${GLIFOS[marca]}")` })
export const barras = (esforco: number) => h('span', { class: 'barras' }, [1, 2, 3, 4, 5].map((n) => h('i', { class: n <= esforco ? 'cheia' : '', style: `height:${2 + n * 2.4}px` })))
/** "+6 −1" nas duas cores, em letra de código. */
export const contas = (x: { entram: number; saem: number }) => h('span', { class: 'contas' }, x.entram > 0 && h('i', { class: 'entra' }, `+${x.entram}`), x.saem > 0 && h('i', { class: 'sai' }, `-${x.saem}`))
export const vistas = new Map<string, Conversa>()
export function vistaDe(c: Chat) { let v = vistas.get(c.id); if (!v) { v = new Conversa(c); vistas.set(c.id, v) } return v }

export class Conversa {
  chat: Chat
  raiz: HTMLElement
  rolagem = h('div', { class: 'rolagem', tabindex: -1 })
  coluna = h('div', { class: 'coluna', role: 'log', 'aria-label': 'Conversa' })
  private acima = h('div', { class: 'acima' })
  private novas = h('button', { class: 'novas', type: 'button', hidden: true, title: 'Ir ao fim (Ctrl+End)', 'aria-label': 'Ir ao fim da conversa', onclick: () => this.aoFim(true) }, icone('arrow-down', 15))
  campo = h('textarea', { rows: 1, spellcheck: 'false', 'aria-label': 'Mensagem' })
  private usar = h('button', { class: 'usar', type: 'button', title: 'Usar a sugestão', onpointerdown: (e: Event) => { e.preventDefault(); this.escrever(this.chat.sugestao) } }, celular() ? 'Usar' : tecla('Tab'))
  private chips = h('div', { class: 'chips' })
  private pe = h('div', { class: 'caixa-pe' })
  private blocos = new Map<string, { versao: string; el: HTMLElement }>()
  private turnos = new Map<string, HTMLElement>()
  private colado = true
  private topo = 0
  private pedidoVisto = 0
  private pedidoVersao = ''

  constructor(chat: Chat) {
    this.chat = chat
    this.rolagem.append(this.coluna)
    this.rolagem.addEventListener('scroll', () => {
      const r = this.rolagem; if (!r.isConnected || !r.clientHeight) return
      this.topo = r.scrollTop; this.colado = r.scrollHeight - r.clientHeight - r.scrollTop < 48
      this.novas.hidden = this.colado
    }, { passive: true })
    const c = this.campo
    c.oninput = () => { chat.rascunho = c.value; this.crescer(); this.sugerirComandos(); this.desenharChips(); this.dica() }
    c.onkeydown = (e) => this.tecla(e)
    c.onfocus = c.onblur = () => this.dica()
    this.raiz = h('div', { class: 'conversa' }, this.rolagem,
      h('div', { class: 'doca' }, h('div', { class: 'luz', 'aria-hidden': 'true' }), this.novas, this.acima,
        h('div', { class: 'caixa' }, h('div', { class: 'miolo', onclick: (e: Event) => { if (e.target === e.currentTarget) c.focus() } }, h('div', { class: 'campo' }, c, this.usar), this.chips), this.pe)))
    new ResizeObserver(() => { if (this.colado) this.aoFim(); this.crescer() }).observe(this.rolagem)
  }
  aoFim(suave = false) { this.colado = true; this.novas.hidden = true; this.rolagem.scrollTo({ top: this.rolagem.scrollHeight, behavior: suave && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' }) }
  /** Ao voltar para a tela, a rolagem fica onde estava. */
  mostrar() { if (this.colado) this.aoFim(); else this.rolagem.scrollTop = this.topo; this.crescer() }
  escrever(texto: string) { this.chat.rascunho = texto; this.campo.value = texto; this.campo.focus(); this.campo.setSelectionRange(texto.length, texto.length); this.crescer(); this.desenharChips(); this.dica() }
  crescer() { const c = this.campo; if (!c.isConnected) return; c.style.height = '0'; c.style.height = `${Math.min(189, Math.max(21, c.scrollHeight))}px` }

  // ------------------------------------------------------------ blocos

  /** Cada turno: a sua mensagem em faixa, quem responde, os passos (abertos enquanto roda, depois num resumo) e a resposta. */
  private montar(): { chave: string; blocos: Bloco[] }[] {
    const { itens } = this.chat, saida: { chave: string; blocos: Bloco[] }[] = []
    if (!itens.length) return [{ chave: 'vazio', blocos: [{ chave: 'vazio', versao: `${this.chat.pasta?.caminho}${this.chat.pasta ? falta(this.chat.pasta).length : ''}`, classe: 'b-vazio', fazer: () => this.vazio() }] }]
    for (let i = 0; i < itens.length;) {
      let f = i + 1
      while (f < itens.length && itens[f]!.tipo !== 'voce') f++
      const blocos: Bloco[] = [], p = itens[i]!, temVoce = p.tipo === 'voce', vivo = Boolean(this.chat.turno) && f === itens.length
      if (p.tipo === 'voce') blocos.push(this.faixa(p, i), this.quem(p, i, f, vivo))
      this.corpoDoTurno(blocos, temVoce ? i + 1 : i, f, temVoce ? p : null, vivo)
      saida.push({ chave: `T${i}`, blocos })
      i = f
    }
    return saida
  }
  private corpoDoTurno(blocos: Bloco[], de: number, ate: number, pergunta: Extract<Item, { tipo: 'voce' }> | null, vivo: boolean) {
    const itens = this.chat.itens, todos = Array.from({ length: ate - de }, (_, k) => de + k), marcos = todos.filter((n) => itens[n]!.tipo === 'marco')
    const uteis = todos.filter((n) => itens[n]!.tipo !== 'marco'), ult = uteis.at(-1), fim = ult === undefined ? undefined : itens[ult]
    const resposta = fim?.tipo === 'texto' ? ult! : -1, passos = uteis.filter((n) => n !== resposta), t = this.chat.turno
    const chave = `p${de}`, aberto = this.chat.grupos.get(chave) ?? vivo
    if (passos.length) {
      const resumo = vivo ? 'Trabalhando' : this.resumo(passos.map((n) => itens[n]!), pergunta?.levou ?? 0)
      blocos.push({ chave, versao: `${resumo}|${aberto}|${vivo ? passos.length : ''}`, classe: 'b-passo', fazer: () => [h('button', { class: `passo resumo${vivo ? ' vivo' : ''}`, type: 'button', 'aria-expanded': String(aberto), onclick: () => { this.chat.grupos.set(chave, !aberto); this.desenhar() } },
        vivo ? h('i', { class: 'sinal rodando' }) : icone('clock', 14), h('span', { class: 'passo-resumo' }, resumo), vivo && h('span', { class: 'apagado' }, plural(passos.length, 'passo', 'passos')), icone(aberto ? 'chevron-down' : 'chevron-right', 14))] })
      if (aberto) for (const n of passos) blocos.push(this.passo(itens[n]!, n))
      else {
        // Recolhido, ficam os arquivos que mudaram: um por linha, com a conta somada.
        const editados = new Map<string, { n: number; entram: number; saem: number; novo: boolean }>()
        for (const n of passos) { const c = itens[n]!; if (c.tipo !== 'chamada' || !muda(c) || c.estado !== 'ok' || !c.diff) continue; const v = contar(c.diff), a = editados.get(c.arquivo!); editados.set(c.arquivo!, { n, entram: v.entram + (a?.entram ?? 0), saem: v.saem + (a?.saem ?? 0), novo: a?.novo ?? c.nome === 'Write' }) }
        const l = [...editados]
        for (const [arquivo, x] of l.slice(0, MAX_EDITADOS)) blocos.push({ chave: `e${x.n}`, versao: `${x.entram}${x.saem}`, classe: 'b-passo dentro', fazer: () => [this.editado(arquivo, x)] })
        if (l.length > MAX_EDITADOS) blocos.push({ chave: `e+${de}`, versao: `${l.length}`, classe: 'b-passo dentro', fazer: () => [h('span', { class: 'passo apagado' }, `e mais ${plural(l.length - MAX_EDITADOS, 'arquivo', 'arquivos')}`)] })
      }
    }
    if (vivo && t && !this.chat.pedido && resposta < 0 && !(fim?.tipo === 'chamada' && fim.estado === 'rodando') && !(fim?.tipo === 'raciocinio' && fim.vivo))
      blocos.push({ chave: 'pensando', versao: t.atividade, classe: `b-passo${passos.length ? ' dentro' : ''}`, fazer: () => [h('span', { class: 'passo' }, h('i', { class: 'sinal rodando' }), h('span', { class: 'brilha' }, t.atividade))] })
    if (resposta >= 0) blocos.push(this.texto(itens[resposta] as Extract<Item, { tipo: 'texto' }>, resposta))
    for (const n of marcos) { const m = itens[n] as Extract<Item, { tipo: 'marco' }>; blocos.push({ chave: `m${n}`, versao: `${m.versao}`, classe: 'b-marco', fazer: () => [h('span', null, m.texto)] }) }
    if (this.chat.parado && ate === itens.length) blocos.push({ chave: 'parado', versao: '1', classe: 'b-parado', fazer: () => [h('span', null, 'Você parou'), h('button', { class: 'b claro', type: 'button', onclick: () => { seguir(this.chat); this.aoFim() } }, icone('play', 12), 'Continuar')] })
  }
  private faixa(i: Extract<Item, { tipo: 'voce' }>, n: number): Bloco {
    return {
      chave: `v${n}`, versao: `${i.em}`, classe: 'b-voce', fazer: () => {
        const texto = h('div', { class: 'faixa-texto' }, i.texto), seta = h('button', { class: 'faixa-seta', type: 'button', hidden: true, 'aria-label': 'Mostrar a mensagem inteira', onclick: () => { faixa.classList.toggle('aberta'); seta.replaceChildren(icone(faixa.classList.contains('aberta') ? 'chevron-up' : 'chevron-down', 14)) } }, icone('chevron-down', 14)), faixa = h('div', { class: 'faixa' }, texto, seta)
        new ResizeObserver(() => { if (!faixa.classList.contains('aberta')) seta.hidden = texto.scrollHeight <= texto.clientHeight + 2 }).observe(texto)
        return [faixa]
      },
    }
  }
  /** Quem responde, e à direita, no ponteiro, a hora e o que fazer com a mensagem. */
  private quem(i: Extract<Item, { tipo: 'voce' }>, n: number, ate: number, vivo: boolean): Bloco {
    const { marca } = modeloDe(this.chat), r = this.chat.itens[ate - 1], md = !vivo && r?.tipo === 'texto' ? r.md.replace(/\[([^\]]+)\]\(#pedir\)/g, '$1') : ''
    return { chave: `a${n}`, versao: `${marca}${md.length}`, classe: 'b-quem', fazer: () => [glifo(marca, 16), h('b', null, AGENTES[marca]), h('span', { class: 'folga' }), h('span', { class: 'quem-acoes' }, h('span', null, hora(i.em)),
      h('button', { class: 'bi', type: 'button', title: 'Usar esta mensagem de novo', 'aria-label': 'Usar esta mensagem de novo', onclick: () => this.escrever(i.texto) }, icone('pencil', 13)), md && copiar(md, 'Copiar a resposta'))] }
  }
  private resumo(passos: Item[], levou: number) {
    const cs = passos.filter((i) => i.tipo === 'chamada').filter((c) => c.estado === 'ok'), conta = (...n: Chamada['nome'][]) => cs.filter((c) => n.includes(c.nome)).length
    const editou = new Set(cs.filter(muda).map((c) => c.arquivo)).size, testou = cs.findLast((c) => c.nome === 'Bash' && /test/.test(c.detalhe))
    return [levou ? `Trabalhou ${duracao(levou)}` : 'Trabalhou', conta('Bash') && plural(conta('Bash'), 'comando', 'comandos'), testou && (/^Erro/.test(testou.saida ?? '') ? 'testes falharam' : 'testes passaram'),
      editou ? `editou ${plural(editou, 'arquivo', 'arquivos')}` : conta('Read') && `leu ${plural(conta('Read'), 'arquivo', 'arquivos')}`].filter(Boolean).join(' · ')
  }
  private editado(arquivo: string, x: { entram: number; saem: number; novo: boolean }) {
    return h('button', { class: 'passo editado', type: 'button', title: `${arquivo}\nVer as mudanças ao lado`, onclick: () => this.chat.pasta && abrirArquivo(this.chat.pasta, arquivo, undefined, true) }, icone(x.novo ? 'file-plus' : 'file-pen-line', 14), h('span', { class: 'passo-nome' }, arquivo.split('/').pop()!), contas(x), x.novo && h('span', { class: 'novo' }, 'novo'))
  }
  private texto(i: Extract<Item, { tipo: 'texto' }>, n: number, dentro = false): Bloco {
    return { chave: `t${n}`, versao: `${i.versao}`, classe: `b-texto${i.vivo ? ' vivo' : ''}${dentro ? ' dentro' : ''}`, fazer: () => markdown(i.md, this.chat.pasta, { pedir: (t) => this.escrever(t), abrir: (a, l) => this.chat.pasta && abrirArquivo(this.chat.pasta, a, l) }) }
  }
  private passo(i: Item, n: number): Bloco {
    if (i.tipo === 'texto') return this.texto(i, n, true)
    const chave = `c${n}`, aberta = this.chat.grupos.get(chave) ?? false, alternar = () => { this.chat.grupos.set(chave, !aberta); this.desenhar() }
    if (i.tipo === 'raciocinio') return { chave, versao: `${i.versao}${aberta}`, classe: 'b-passo dentro', fazer: () => [
      h('button', { class: 'passo', type: 'button', disabled: Boolean(i.vivo), 'aria-expanded': String(aberta), onclick: alternar }, i.vivo ? h('i', { class: 'sinal rodando' }) : icone('lightbulb', 14), h('span', { class: i.vivo ? 'brilha' : '' }, i.vivo ? 'Pensando' : `Pensou por ${(i.levou / 1000).toFixed(1).replace('.', ',')} s`), !i.vivo && icone(aberta ? 'chevron-down' : 'chevron-right', 14)),
      aberta && h('p', { class: 'raciocinio' }, i.texto)] }
    const c = i as Chamada, espera = c.estado === 'rodando' && Boolean(this.chat.pedido), corpo = Boolean(c.diff || c.saida) && c.estado !== 'parada' && !(espera && c.diff), p = this.chat.pasta
    return {
      chave, versao: `${c.versao}${c.estado}${aberta}${espera}`, classe: `b-passo dentro${aberta && corpo ? ' aberto' : ''}`, fazer: () => {
        const v = VERBOS[c.nome], verbo = espera ? v[3] : c.estado === 'rodando' ? v[0] : c.estado === 'negada' || c.estado === 'parada' ? v[2] : v[1], edita = muda(c), abre = edita && c.estado === 'ok' && p
        const n1 = c.diff && c.estado !== 'negada' && c.estado !== 'parada' ? contar(c.diff) : null, codigo = c.nome === 'Bash' || c.nome === 'Grep' || c.nome === 'Glob'
        const seta = corpo && icone(aberta ? 'chevron-down' : 'chevron-right', 14)
        const linha = h('div', { class: `passo ${c.estado}` }, h('button', { class: 'passo-b', type: 'button', disabled: !corpo, title: abre ? 'Ver as mudanças ao lado' : undefined, 'aria-expanded': corpo && !abre ? String(aberta) : undefined, onclick: () => { if (abre) abrirArquivo(p, c.arquivo!, undefined, true); else alternar() } },
          c.estado === 'rodando' && !espera ? h('i', { class: 'sinal rodando' }) : icone(v[4], 14), h('span', { class: 'passo-verbo' }, verbo), h('span', { class: `passo-nome${codigo || edita ? ' mono' : ''}` }, c.arquivo ? c.arquivo.split('/').pop()! : c.detalhe),
          n1 && contas(n1), c.nome === 'Write' && c.estado === 'ok' && h('span', { class: 'novo' }, 'novo'),
          espera && h('span', { class: 'passo-nota espera' }, 'esperando você'), c.estado === 'negada' && h('span', { class: 'passo-nota' }, 'você negou'), c.estado === 'parada' && h('span', { class: 'passo-nota' }, 'você parou'), !abre && seta),
          abre && h('button', { class: 'bi', type: 'button', title: aberta ? 'Recolher o diff' : 'Mostrar o diff aqui', 'aria-label': aberta ? 'Recolher o diff' : 'Mostrar o diff aqui', 'aria-expanded': String(aberta), onclick: alternar }, seta))
        return [linha, aberta && corpo && (c.diff ? h('div', { class: 'corpo', tabindex: 0 }, vistaDoDiff(c.diff)) : h('pre', { class: 'corpo saida', tabindex: 0 }, c.saida!))]
      },
    }
  }
  private vazio() {
    const p = this.chat.pasta
    return [h('h2', null, 'O que vamos fazer?'),
      h('button', { class: 'b fantasma', type: 'button', onclick: () => escolherPasta(this.chat) }, icone(p ? 'folder' : 'message-circle', 14), p ? h('span', { class: 'mono' }, p.caminho) : 'Sem pasta: só conversa', icone('chevron-down', 13)),
      p !== null && falta(p).length > 0 && h('div', { class: 'ideias-do-chat' }, falta(p).filter((r) => !r.depende || !falta(p).some((x) => x.id === r.depende)).slice(0, 3).map((r) => h('button', { class: 'ideia', type: 'button', onclick: () => this.escrever(r.pedido) }, h('span', null, r.pedido), icone('arrow-up', 13))))]
  }

  desenhar() {
    const perto = this.colado, novos = this.montar(), vivos = new Set<string>(), turnos = new Set<string>()
    let secaoAntes: HTMLElement | null = null
    for (const t of novos) {
      turnos.add(t.chave)
      let sec = this.turnos.get(t.chave)
      if (!sec) { sec = h('section', { class: 'turno' }); this.turnos.set(t.chave, sec) }
      const lugar: ChildNode | null = secaoAntes ? secaoAntes.nextSibling : this.coluna.firstChild
      if (lugar !== sec) this.coluna.insertBefore(sec, lugar)
      secaoAntes = sec
      let antes: HTMLElement | null = null
      for (const b of t.blocos) {
        vivos.add(b.chave)
        let e = this.blocos.get(b.chave)
        if (!e) { e = { versao: '', el: h('div', null) }; this.blocos.set(b.chave, e) }
        if (e.versao !== b.versao || e.el.className !== `bloco ${b.classe}`) { e.versao = b.versao; e.el.className = `bloco ${b.classe}`; e.el.replaceChildren(...b.fazer().filter((x) => x !== false)) }
        const aqui: ChildNode | null = antes ? antes.nextSibling : sec.firstChild
        if (aqui !== e.el) sec.insertBefore(e.el, aqui)
        antes = e.el
      }
    }
    for (const [k, e] of this.blocos) if (!vivos.has(k)) { e.el.remove(); this.blocos.delete(k) }
    for (const [k, e] of this.turnos) if (!turnos.has(k)) { e.remove(); this.turnos.delete(k) }
    this.desenharAcima(); this.desenharChips(); this.desenharPe()
    if (this.campo.value !== this.chat.rascunho) { this.campo.value = this.chat.rascunho; this.crescer() }
    this.dica()
    if (!this.rolagem.isConnected) return
    if (perto) this.aoFim(); else this.novas.hidden = false
  }
  /** Em repouso a caixa diz "Mensagem"; com o foco nela, a sugestão, que o Tab escreve. */
  private dica() {
    const c = this.chat, foco = document.activeElement === this.campo, sug = c.sugestao && !c.turno && !c.pedido && foco && !this.campo.value ? c.sugestao : ''
    this.campo.placeholder = c.pedido ? 'Escreva para negar e explicar' : sug || 'Mensagem'
    this.usar.hidden = !sug
  }

  // ------------------------------------------------------------ acima da caixa: fila e pedido

  private desenharAcima() {
    const p = this.chat.pedido, versao = `${p?.id}|${this.chat.fila.join('\n')}`
    if (versao === this.pedidoVersao) return
    this.pedidoVersao = versao
    const partes: Node[] = []
    if (this.chat.fila.length) partes.push(h('div', { class: 'fila' }, this.chat.fila.map((t, i) => h('div', { class: 'na-fila' }, icone('clock', 13), h('span', { class: 'na-fila-texto' }, t),
      h('button', { class: 'bi', type: 'button', title: 'Tirar da fila', 'aria-label': 'Tirar da fila', onclick: () => { this.chat.fila.splice(i, 1); this.desenhar() } }, icone('x', 13))))))
    if (p) partes.push(this.cartao(p))
    this.acima.replaceChildren(...partes)
    if (p && p.id !== this.pedidoVisto) { this.pedidoVisto = p.id; this.colado = true }
  }
  private cartao(p: Pedido) {
    const perigo = Boolean(p.perigosos?.length), plano = p.tipo === 'plano'
    const responder = (sim: boolean, modo?: Chat['modo']) => { this.campo.focus({ preventScroll: true }); if (celular()) this.campo.blur(); p.responder(modo ? { sim, modo } : { sim }) }
    const comando = p.comando && h('div', { class: 'comando' }, h('span', { class: 'cifra' }, '$'), h('code', null, this.pintarPerigo(p.comando, p.perigosos ?? [])))
    const botoes = plano
      ? [h('button', { class: 'b fantasma', type: 'button', 'data-nao': '', onclick: () => responder(false) }, 'Só o plano'), h('button', { class: 'b fantasma', type: 'button', onclick: () => responder(true, 'manual') }, 'Aprovar e perguntar antes'), h('button', { class: 'b claro', type: 'button', 'data-sim': '', onclick: () => responder(true, 'edicoes') }, 'Aprovar')]
      : [h('button', { class: 'b fantasma', type: 'button', 'data-nao': '', onclick: () => responder(false) }, 'Negar'),
          p.rotuloDaRegra && h('button', { class: 'b fantasma', type: 'button', 'data-sempre': '', onclick: () => { p.marcado = true; responder(true) } }, `Sempre: ${p.rotuloDaRegra}`),
          perigo ? this.segurar(() => responder(true)) : h('button', { class: 'b claro', type: 'button', 'data-sim': '', onclick: () => responder(true) }, 'Permitir')]
    return h('section', { class: `cartao${perigo ? ' perigo' : ''}`, 'aria-label': `Esperando você: ${p.titulo}` },
      h('div', { class: 'cartao-miolo' },
        h('header', null, h('span', { class: 'azulejo' }, icone(perigo ? 'triangle-alert' : plano ? 'map' : p.tipo === 'edicao' ? 'file-pen-line' : 'terminal', 14)), h('h3', null, p.titulo), p.etiqueta && h('span', { class: 'etiqueta' }, p.etiqueta)),
        comando, p.motivo && h('p', { class: 'motivo' }, p.motivo),
        p.plano && h('ol', { class: 'plano' }, p.plano.map((x) => h('li', null, ...markdown(x, null, { pedir: () => {}, abrir: () => {} }).flatMap((n) => [...n.childNodes])))),
        p.diff && h('div', { class: 'corpo', tabindex: 0 }, vistaDoDiff(p.diff)),
        perigo && h('p', { class: 'motivo alerta' }, 'O trecho em vermelho apaga, força ou roda algo difícil de desfazer.'),
        h('footer', null, h('span', { class: 'motivo' }, plano ? 'Ou escreva na caixa para pedir mudanças' : 'Ou escreva na caixa para negar explicando'), h('div', { class: 'cartao-botoes' }, botoes))))
  }
  private pintarPerigo(comando: string, perigosos: string[]) {
    let resto = comando; const saida: (Node | string)[] = []
    for (const p of perigosos) { const i = resto.indexOf(p); if (i < 0) continue; saida.push(resto.slice(0, i), h('mark', { class: 'risco' }, p)); resto = resto.slice(i + p.length) }
    return [...saida, resto] as (Node | string)[]
  }
  /** O que é difícil de desfazer não sai num clique: segura 0,9 s, ou Enter duas vezes. */
  private segurar(fazer: () => void) {
    let t = 0, armado = false
    const rotulo = h('span', null, 'Segure para permitir')
    const b = h('button', { class: 'b vermelho segura', type: 'button', 'data-sim': '' }, h('i', null), rotulo)
    const soltar = () => { clearTimeout(t); b.classList.remove('segurando') }
    b.onpointerdown = (e) => { if (e.button) return; b.setPointerCapture(e.pointerId); b.classList.add('segurando'); t = setTimeout(() => { soltar(); fazer() }, 900) as unknown as number }
    b.onpointerup = b.onpointercancel = b.onblur = soltar
    b.oncontextmenu = (e) => e.preventDefault()
    b.onclick = (e) => { if (e.detail !== 0) return; if (armado) { fazer(); return } armado = true; rotulo.textContent = 'Enter de novo para permitir'; setTimeout(() => { armado = false; rotulo.textContent = 'Segure para permitir' }, 3000) }
    return b
  }

  // ------------------------------------------------------------ a caixa

  enviar() {
    const t = this.campo.value.trim()
    if (!t) return
    this.campo.value = ''; this.colado = true; fecharMenus(); this.crescer(); mandar(this.chat, t)
  }
  private botao = h('button', { class: 'envia', type: 'button', onclick: () => { if (this.chat.turno && !this.campo.value.trim()) parar(this.chat); else this.enviar(); if (!celular()) this.campo.focus() } })
  private chipsVersao = ''
  private desenharChips() {
    const c = this.chat, vazia = !this.campo.value.trim(), para = Boolean(c.turno) && vazia
    const v = [c.modo, c.modelo, c.esforco, para, vazia].join('|')
    if (v === this.chipsVersao) return
    this.chipsVersao = v
    const modo = MODOS.find((m) => m.id === c.modo)!, modelo = modeloDe(c), mudar = (f: () => void) => () => { f(); this.desenhar(); redesenhar(); if (!celular()) this.campo.focus() }
    this.botao.className = `envia${para ? ' para' : vazia ? '' : ' pronto'}`; this.botao.title = para ? 'Parar (Esc)' : 'Enviar (Enter)'; this.botao.ariaLabel = para ? 'Parar a resposta' : 'Enviar'
    this.botao.replaceChildren(para ? h('span', { class: 'quadrado' }) : icone('arrow-up', 16))
    this.chips.replaceChildren(
      h('button', { class: `chip modo ${c.modo}`, type: 'button', title: `${modo.nome} (Shift+Tab troca)`, 'aria-label': `Permissões: ${modo.nome}`, 'aria-haspopup': 'menu', onclick: (e: Event) => abrirMenu(e.currentTarget as Element, MODOS.map((m) => ({ titulo: m.nome, texto: m.texto, icone: m.icone, marcado: m.id === c.modo, fazer: mudar(() => { c.modo = m.id }) })), { acima: true, titulo: 'Permissões', largura: 344 }) }, icone(modo.icone, 16)),
      h('button', { class: 'chip modelo', type: 'button', title: 'Quem responde', 'aria-haspopup': 'menu', onclick: (e: Event) => abrirMenu(e.currentTarget as Element, MODELOS.map((m) => ({ titulo: m.nome, texto: m.texto, icone: glifo(m.marca, 16), marcado: m.id === c.modelo, fazer: mudar(() => { c.modelo = m.id }) })), { acima: true, titulo: 'Quem responde', largura: 270 }) }, glifo(modelo.marca, 16), modelo.curto),
      h('button', { class: 'chip esforco', type: 'button', title: `Esforço ${ESFORCOS[c.esforco]!.toLowerCase()}`, 'aria-label': `Esforço: ${ESFORCOS[c.esforco]}`, 'aria-haspopup': 'menu', onclick: (e: Event) => abrirMenu(e.currentTarget as Element, ESFORCOS.map((n, i) => ({ titulo: n, marcado: i === c.esforco, fazer: mudar(() => { c.esforco = i }) })), { acima: true, titulo: 'Esforço', largura: 180 }) }, barras(c.esforco)),
      h('span', { class: 'folga' }),
      h('button', { class: 'bi', type: 'button', title: 'Mais opções', 'aria-label': 'Mais opções', onclick: (e: Event) => this.menuDeMais(e.currentTarget as Element) }, icone('ellipsis', 16)),
      h('button', { class: 'bi', type: 'button', title: 'Ditar', 'aria-label': 'Ditar', onclick: () => aviso('No app, você fala e o texto aparece aqui.') }, icone('mic', 16)),
      this.botao)
  }
  private menuDeMais(a: Element) {
    const c = this.chat
    abrirMenu(a, [
      { titulo: 'Comandos', icone: 'square-slash', atalho: '/', fazer: () => { this.escrever('/'); this.sugerirComandos() } },
      { titulo: 'Citar um arquivo', icone: 'at-sign', atalho: '@', fazer: () => this.menuDeArquivos(a) },
      { titulo: 'O que mudou na pasta', icone: 'git-branch', desligado: !c.pasta && 'Este chat não tem pasta', fazer: () => { this.colado = true; mandar(c, 'O que mudou nesta pasta?') } },
      { titulo: 'Buscar na conversa', icone: 'search', atalho: 'Ctrl+F', fazer: () => { const p = painelAtivo(); if (p) { p.busca = { termo: '', atual: 0 }; redesenhar() } } },
      { titulo: 'Este chat', icone: 'list-tree', atalho: 'Ctrl+J', fazer: () => abrirDireita() },
      { titulo: 'Compactar a conversa', icone: 'square-slash', separa: true, desligado: (!c.itens.length || Boolean(c.turno)) && 'Só com a conversa parada', fazer: () => { this.colado = true; mandar(c, '/compact') } },
      { titulo: 'Limpar a conversa', icone: 'trash', desligado: Boolean(c.turno) && 'Pare a resposta antes', fazer: () => mandar(c, '/clear') },
    ], { acima: true, direita: true, largura: 250 })
  }
  private menuDeArquivos(a: Element, filtro = '', depois?: (nome: string) => void) {
    const p = this.chat.pasta, comeca = (n: string) => n.split('/').pop()!.toLowerCase().startsWith(filtro)
    const l = p ? Object.keys(p.arquivos).filter((n) => n.toLowerCase().includes(filtro)).sort((x, y) => Number(comeca(y)) - Number(comeca(x))).slice(0, 8) : []
    const por = depois ?? ((n: string) => { const c = this.campo, s = c.selectionStart, antes = c.value.slice(0, s); this.escrever(`${antes}${antes && !antes.endsWith(' ') ? ' ' : ''}@${n} ${c.value.slice(s)}`) })
    if (depois && !l.length) { fecharMenus(); return }
    abrirMenu(a, l.length ? l.map((n) => ({ titulo: n, icone: 'file-code' as const, fazer: () => por(n) })) : [{ titulo: p ? 'A pasta está vazia' : 'Este chat não tem pasta', desligado: 'Nada para citar' }], { acima: true, titulo: 'Arquivos da pasta', largura: 270, semFoco: Boolean(depois) })
  }
  private comandos = false
  /** "/" no começo abre os comandos; "@" em qualquer lugar abre os arquivos. As setas e o Enter escolhem, o foco fica no campo. */
  private sugerirComandos() {
    const v = this.campo.value, s = this.campo.selectionStart, arroba = v.slice(0, s).match(/(?:^|\s)@([\w./-]*)$/)
    if (/^\/\w*$/.test(v)) {
      const l = ([['/compact', 'Resume a conversa e libera contexto', 'square-slash'], ['/clear', 'Começa a conversa de novo', 'trash'], ['/review', 'Revisa o que mudou na pasta', 'git-branch']] as const).filter(([n]) => n.startsWith(v))
      fecharMenus()
      if (!l.length) { this.comandos = false; return }
      this.comandos = true
      abrirMenu(this.raiz.querySelector('.caixa')!, l.map(([titulo, texto, ic]): ItemDeMenu => ({ titulo, texto, icone: ic, fazer: () => { this.escrever(titulo); this.enviar() } })), { acima: true, titulo: 'Comandos', largura: 320, semFoco: true, aoFechar: () => { this.comandos = false } })
    } else if (arroba) {
      fecharMenus()
      const ini = s - arroba[1]!.length
      this.menuDeArquivos(this.raiz.querySelector('.caixa')!, arroba[1]!.toLowerCase(), (n) => { this.escrever(`${v.slice(0, ini)}${n} ${v.slice(s)}`) })
      this.comandos = Boolean(document.querySelector('.menu'))
    } else if (this.comandos) { fecharMenus(); this.comandos = false }
  }
  private tecla(e: KeyboardEvent) {
    if (e.isComposing) return
    const c = this.campo, vazia = !c.value, ch = this.chat
    if (this.comandos && (e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) {
      const b = document.querySelector<HTMLElement>('.menu .item:not(:disabled)')
      if (b) { e.preventDefault(); b.click(); return }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      e.preventDefault(); e.stopPropagation()
      const sim = this.acima.querySelector<HTMLButtonElement>('[data-sim]')
      if (vazia && sim) { sim.click(); return }
      if (e.ctrlKey && ch.turno && !vazia) { const t = c.value.trim(); c.value = ''; ch.rascunho = ''; ch.fila.unshift(t); parar(ch); this.colado = true; return }
      this.enviar()
    } else if (e.key === 'Tab' && !e.shiftKey && vazia && ch.sugestao && !ch.turno) { e.preventDefault(); this.escrever(ch.sugestao) }
    else if (e.key === 'Tab' && e.shiftKey) { e.preventDefault(); const i = MODOS.findIndex((m) => m.id === ch.modo); ch.modo = MODOS[(i + 1) % MODOS.length]!.id; this.desenhar() }
    else if (e.key === 'ArrowUp' && vazia && !e.altKey) { const u = ch.itens.findLast((i) => i.tipo === 'voce'); if (u?.tipo === 'voce') { e.preventDefault(); this.escrever(u.texto) } }
  }
  private peVersao = ''
  /** A linha preta de baixo: o que mudou na pasta. No celular, também o aviso de que é um exemplo. */
  desenharPe() {
    const p = this.chat.pasta, l = p ? mudou(p) : [], soma = { entram: l.reduce((a, x) => a + x.entram, 0), saem: l.reduce((a, x) => a + x.saem, 0) }, v = `${l.length}|${soma.entram}|${soma.saem}|${celular()}`
    if (v === this.peVersao) return
    this.peVersao = v
    this.pe.hidden = !l.length && !celular()
    this.pe.replaceChildren(l.length ? h('button', { class: 'mudancas', type: 'button', title: 'Ver as mudanças', onclick: () => abrirDireita() }, icone('file-diff', 12), plural(l.length, 'arquivo', 'arquivos'), contas(soma)) : '', h('span', { class: 'folga' }),
      celular() ? h('a', { class: 'honesto-pe', href: REPOSITORIO, target: '_blank', rel: 'noopener' }, 'Respostas simuladas') : '')
  }
}
