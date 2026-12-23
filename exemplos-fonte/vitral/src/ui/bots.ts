// A aba Bots: a conversa com um canal (ou com um bot só) e o quadro de um fluxo, com "Rodar agora".
import { celular, h, haQuanto, hora, icone, relogio, REPOSITORIO } from '../dom.ts'
import { app } from '../estado.ts'
import type { Icone } from '../icones.ts'
import { corDoBot, rosto } from '../malha.ts'
import { BOTS, botDe, falar, fluxoDe, fluxos, grupos, novaEtapa, rodar, salaDe, trabalhando, type Etapa, type Fala, type Fluxo, type Gatilho, type Sala } from '../time.ts'
import { irPara, redesenhar, time } from './acoes.ts'
import { marcaDoCanal } from './lateral.ts'
import { abrirMenu, aviso } from './sobrepostos.ts'

export const painelDoTime = h('section', { class: 'time', hidden: true })
let vista: VistaDaSala | VistaDoFluxo | null = null

export function desenharTime(foco = false) {
  const a = app.tela === 'bots' ? time.aberto : null
  painelDoTime.hidden = app.tela !== 'bots'
  if (!a) { vista = null; painelDoTime.replaceChildren(); return }
  if (vista?.id !== a.id) {
    const s = salaDe(a.id), f = fluxoDe(a.id)
    vista = s ? new VistaDaSala(s) : f ? new VistaDoFluxo(f) : null
    painelDoTime.replaceChildren(...(vista ? [vista.raiz] : [])); painelDoTime.ariaLabel = s?.nome ?? f?.nome ?? 'Bots'
  }
  vista?.desenhar()
  if (foco && vista instanceof VistaDaSala) vista.campo.focus({ preventScroll: true })
}
const bi = (i: Icone, dica: string, fazer: (e: Event) => void, classe = '') => h('button', { class: `bi ${classe}`, type: 'button', title: dica, 'aria-label': dica, onclick: fazer }, icone(i, 15))
const gaveta = () => celular() && bi('menu', 'Mostrar a lista', () => { app.gaveta = true; redesenhar() })
const sair = () => bi('x', 'Voltar às conversas', () => irPara('conversas'))

// ---------------------------------------------------------------- canal e bot

/** O texto com cada @nome na cor do bot. */
function comNomes(texto: string): (Node | string)[] {
  const nomes = new RegExp(`(@(?:${BOTS.map((b) => b.nome).join('|')}))`, 'i')
  return texto.split(nomes).map((p) => (nomes.test(p) ? h('span', { class: 'chamado' }, p) : p))
}
class VistaDaSala {
  readonly id: string
  raiz: HTMLElement
  private s: Sala
  private marca = h('span', { class: 'sala-marca' })
  private titulo = h('h2', null)
  private sub = h('p', null)
  private lista = h('div', { class: 'falas', role: 'log' })
  private rola = h('div', { class: 'falas-rola' }, this.lista)
  private ajustes = h('div', { class: 'ajustes', hidden: true })
  campo = h('textarea', { rows: 1, spellcheck: 'false' })
  private envia = h('button', { class: 'envia', type: 'button', title: 'Enviar (Enter)', 'aria-label': 'Enviar', onclick: () => this.enviar() }, icone('arrow-up', 16))
  private feitas = new Map<number, { versao: string; el: HTMLElement }>()
  constructor(s: Sala) {
    this.s = s; this.id = s.id
    this.campo.value = s.rascunho
    this.campo.oninput = () => { s.rascunho = this.campo.value; this.crescer(); this.sugerir() }
    this.campo.onkeydown = (e) => {
      if (e.isComposing) return
      const menu = document.querySelector<HTMLElement>('.menu .item')
      if ((e.key === 'Enter' || e.key === 'Tab') && menu && /@[\p{L}]*$/u.test(this.antes())) { e.preventDefault(); menu.click(); return }
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.enviar() }
    }
    this.raiz = h('div', { class: 'sala' }, h('header', null, gaveta(), this.marca, h('div', { class: 'sala-nome' }, this.titulo, this.sub), h('span', { class: 'folga' }), s.tipo === 'canal' && bi('settings', 'Ajustes do canal', () => { this.ajustes.hidden = !this.ajustes.hidden; this.desenharAjustes() }), sair()),
      this.rola, h('div', { class: 'sala-pe' }, h('div', { class: 'caixa' }, h('div', { class: 'miolo' }, this.campo, this.envia)), celular() && h('a', { class: 'honesto-pe', href: REPOSITORIO, target: '_blank', rel: 'noopener' }, 'Respostas simuladas')), this.ajustes)
  }
  private antes() { return this.campo.value.slice(0, this.campo.selectionStart) }
  private crescer() { const c = this.campo; c.style.height = '0'; c.style.height = `${Math.min(160, Math.max(20, c.scrollHeight))}px` }
  private enviar() { const t = this.campo.value.trim(); if (!t) return; this.campo.value = ''; this.crescer(); falar(this.s, t); this.rola.scrollTop = this.rola.scrollHeight }
  /** "@" abre os bots do canal; escolher escreve o nome. */
  private sugerir() {
    const m = this.antes().match(/@([\p{L}]*)$/u)
    if (!m || this.s.tipo === 'bot') return
    const l = this.s.bots.map((id) => botDe(id)!).filter((b) => b.nome.normalize('NFD').toLowerCase().startsWith(m[1]!.normalize('NFD').toLowerCase()))
    if (!l.length) return
    abrirMenu(this.raiz.querySelector('.caixa')!, l.map((b) => ({ titulo: b.nome, texto: b.papel, icone: h('span', null, rosto(b.id, b.giro, 20)), fazer: () => { const a = this.antes(), v = `${a.slice(0, a.length - m[0].length)}@${b.nome}, `; this.campo.value = v + this.campo.value.slice(a.length); this.s.rascunho = this.campo.value; this.campo.focus(); this.campo.setSelectionRange(v.length, v.length) } })), { acima: true, titulo: 'Chamar', largura: 230, semFoco: true })
  }
  desenhar() {
    const { s } = this, colado = this.rola.scrollHeight - this.rola.clientHeight - this.rola.scrollTop < 60 || !this.lista.firstChild, lider = botDe(s.lider), eu = botDe(s.bots[0] ?? '')
    this.marca.replaceChildren(s.tipo === 'canal' ? marcaDoCanal(s) : rosto(eu!.id, eu!.giro, 32, trabalhando(eu!.id, s) ? 'trabalhando' : 'parado'))
    this.titulo.textContent = s.nome
    this.sub.textContent = s.tipo === 'canal' ? `${s.bots.length} ${s.bots.length === 1 ? 'bot' : 'bots'} · ${lider ? `líder ${lider.nome}` : 'todos respondem'}` : `Bot de ${eu!.papel.toLowerCase()}`
    this.campo.placeholder = `Mensagem para ${s.nome}`; this.campo.ariaLabel = this.campo.placeholder
    const vivas = new Set(s.falas.map((f) => f.id))
    for (const [id, e] of this.feitas) if (!vivas.has(id)) { e.el.remove(); this.feitas.delete(id) }
    for (const f of s.falas) {
      let e = this.feitas.get(f.id); const versao = `${f.texto.length}${f.vivo}`
      if (e?.versao === versao) continue
      if (!e) { e = { versao, el: this.balao(f) }; this.feitas.set(f.id, e); this.lista.append(e.el) }
      else { const novo = this.balao(f); if (f.texto && f.vivo && e.el.querySelector('.balao')) e.el.querySelector('.balao')!.replaceWith(novo.querySelector('.balao')!); else { e.el.replaceWith(novo); e.el = novo } }
      e.versao = versao
    }
    this.lista.classList.toggle('vazia', !s.falas.length)
    if (!s.falas.length) this.lista.replaceChildren(h('p', { class: 'nada' }, 'Os bots do canal respondem aqui.')); else this.lista.querySelector('.nada')?.remove()
    if (colado) this.rola.scrollTop = this.rola.scrollHeight
  }
  private balao(f: Fala) {
    if (!f.de) return h('div', { class: 'fala minha' }, h('div', { class: 'balao' }, comNomes(f.texto)))
    const b = botDe(f.de)!
    return h('div', { class: 'fala' }, rosto(b.id, b.giro, 28, f.vivo ? 'trabalhando' : 'parado'), h('div', { class: 'fala-meio' }, h('div', { class: 'fala-quem' }, h('b', { style: `color:${corDoBot(b.giro)}` }, b.nome), h('span', null, hora(f.em))),
      h('div', { class: 'balao' }, f.texto ? comNomes(f.texto) : h('span', { class: 'digitando', 'aria-label': `${b.nome} está escrevendo` }, h('i', null), h('i', null), h('i', null)))))
  }
  private desenharAjustes() {
    const { s } = this, muda = (f: () => void) => () => { f(); this.desenharAjustes(); redesenhar() }, lider = botDe(s.lider)
    this.ajustes.replaceChildren(h('header', null, h('h3', null, 'Ajustes do canal'), h('span', { class: 'folga' }), bi('x', 'Fechar', () => { this.ajustes.hidden = true })),
      h('label', { class: 'campo-nome' }, 'Nome', h('input', { type: 'text', value: s.nome, oninput: (e: Event) => { s.nome = (e.target as HTMLInputElement).value.trim() || 'Canal'; redesenhar() } })),
      h('div', { class: 'campo-nome' }, 'Bots', h('div', { class: 'escolhas' }, BOTS.map((b) => { const tem = s.bots.includes(b.id); return h('button', { class: 'escolha-bot', type: 'button', 'aria-pressed': String(tem), disabled: tem && s.bots.length === 1, onclick: muda(() => { s.bots = BOTS.filter((x) => (x.id === b.id ? !tem : s.bots.includes(x.id))).map((x) => x.id); if (!s.bots.includes(s.lider)) s.lider = s.lider && s.bots[0]! }) }, rosto(b.id, b.giro, 18), b.nome, tem && icone('check', 13)) }))),
      h('div', { class: 'campo-nome' }, 'Líder', h('div', { class: 'escolhas' }, [...s.bots.map((id) => botDe(id)!).map((b) => h('button', { class: 'escolha-bot', type: 'button', 'aria-pressed': String(s.lider === b.id), onclick: muda(() => { s.lider = b.id }) }, b.nome)), h('button', { class: 'escolha-bot', type: 'button', 'aria-pressed': String(!s.lider), onclick: muda(() => { s.lider = '' }) }, 'Todos respondem')])),
      h('p', { class: 'motivo' }, lider ? `A fala sem @nome vai só para ${lider.nome}, que responde ou passa a um colega.` : 'A fala sem @nome vai para todos os bots do canal.'))
  }
}

// ---------------------------------------------------------------- fluxo

const GATILHOS: [Gatilho, string][] = [['sem', 'Sem hora'], ['dia', 'Todo dia'], ['uteis', 'Dias úteis'], ['cada', 'A cada']]
const CHIP: Partial<Record<Etapa['estado'], string>> = { rodando: 'rodando', espera: 'espera você', pulada: 'pulada' }
class VistaDoFluxo {
  readonly id: string
  raiz: HTMLElement
  private f: Fluxo
  private status = h('p', { role: 'status' })
  private botoes = h('div', { class: 'fluxo-botoes' })
  private corpo = h('div', { class: 'fluxo-corpo' })
  private forma = ''
  private vivas = new Map<number, { el: HTMLElement; chip: HTMLElement; saida: HTMLElement }>()
  private passadas = h('div', { class: 'no passadas' })
  constructor(f: Fluxo) {
    this.f = f; this.id = f.id
    const nome = h('input', { class: 'fluxo-nome', type: 'text', value: f.nome, 'aria-label': 'Nome do fluxo', spellcheck: 'false', oninput: () => { f.nome = nome.value.trim() || 'Fluxo'; redesenhar() } })
    this.raiz = h('div', { class: 'fluxo' }, h('header', null, gaveta(), h('span', { class: 'fluxo-ico' }, icone('workflow', 18)), h('div', { class: 'sala-nome' }, nome, this.status), h('span', { class: 'folga' }), this.botoes, bi('trash', 'Apagar o fluxo', () => this.apagar(), 'so-largo'), sair()), this.corpo)
  }
  private apagar() {
    const i = fluxos.indexOf(this.f); this.f.rodando?.parar(); fluxos.splice(i, 1); time.aberto = { tipo: 'sala', id: 'lancamento' }; redesenhar()
    aviso('Fluxo apagado', { rotulo: 'Desfazer', fazer: () => { fluxos.splice(i, 0, this.f); time.aberto = { tipo: 'fluxo', id: this.f.id }; redesenhar() } })
  }
  desenhar() {
    const { f } = this, r = f.rodando
    this.status.replaceChildren(r && !r.aprovar ? h('i', { class: 'sinal rodando' }) : '', f.estado, r ? h('span', { 'data-desde': r.desde }, relogio(Date.now() - r.desde)) : '')
    const b = `${Boolean(r)}${Boolean(r?.aprovar)}`
    if (this.botoes.dataset.v !== b) {
      this.botoes.dataset.v = b
      this.botoes.replaceChildren(...(r ? [r.aprovar ? this.aprovar() : '', h('button', { class: 'b', type: 'button', onclick: () => r.parar() }, icone('square', 13), 'Parar')]
        : [h('button', { class: 'b azul', type: 'button', disabled: !f.etapas.length, onclick: () => { rodar(f); this.corpo.querySelector('.etapa')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }) } }, icone('circle-play', 16), 'Rodar agora')]))
    }
    const forma = [f.gatilho, r ? 1 : 0, celular(), ...f.etapas.map((e) => `${e.id}${e.bot}${e.espera}${e.junto}`)].join('|')
    if (forma !== this.forma) { this.forma = forma; this.montar() }
    for (const e of f.etapas) {
      const v = this.vivas.get(e.id); if (!v) continue
      v.el.dataset.estado = e.estado
      const chip = CHIP[e.estado] ?? ''; if (v.chip.textContent !== chip) v.chip.textContent = chip
      v.chip.hidden = !chip
      const s = e.saida || (e.estado === 'rodando' ? '…' : ''); if (v.saida.lastChild!.textContent !== s) v.saida.lastChild!.textContent = s
      v.saida.hidden = !s
      const ap = this.corpo.querySelector<HTMLButtonElement>(`[data-aprova="${e.id}"]`); if (ap) ap.hidden = !(e.estado === 'espera' && r?.aprovar)
    }
    this.passadas.hidden = !f.passadas.length
    this.passadas.replaceChildren(h('div', { class: 'no-topo' }, icone('rotate-ccw-clock', 14), 'Passadas'), ...f.passadas.slice(0, 6).map((p) => h('div', { class: 'passada' }, h('div', null, h('b', null, haQuanto(p.em) === 'agora' ? 'agora' : `${new Date(p.em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${f.gatilho === 'sem' ? hora(p.em) : f.hora}`), h('span', { class: p.feita ? 'feita' : 'falhou' }, p.feita ? 'terminou' : 'não terminou'), h('span', null, relogio(p.segundos * 1000))), h('p', null, p.resumo))))
  }
  private aprovar = () => h('button', { class: 'b azul', type: 'button', onclick: () => this.f.rodando?.aprovar?.() }, icone('circle-check-big', 15), 'Aprovar')
  private montar() {
    const { f } = this, saida: Node[] = [this.gatilho()]
    this.vivas.clear()
    const liga = (texto = '') => h('div', { class: 'liga', 'aria-hidden': texto ? undefined : 'true' }, h('i', null), h('b', null), h('i', null), texto && h('span', null, texto))
    for (const g of grupos(f)) {
      const espera = g.find((e) => e.espera)
      if (espera) saida.push(liga(), h('div', { class: 'no aprovacao' }, h('div', { class: 'no-topo' }, icone('hand', 14), 'Aprovação'), h('p', null, `Espera você aprovar antes da etapa ${f.etapas.indexOf(espera) + 1}.`),
        h('button', { class: 'b azul', type: 'button', 'data-aprova': espera.id, hidden: true, onclick: () => f.rodando?.aprovar?.() }, icone('circle-check-big', 15), 'Aprovar')))
      saida.push(liga(g.length > 1 ? 'Rodam juntas' : ''), h('div', { class: `lado-a-lado n${Math.min(3, g.length)}` }, g.map((e) => this.etapa(e))))
    }
    saida.push(liga(), h('button', { class: 'adicionar', type: 'button', disabled: Boolean(f.rodando), onclick: () => { f.etapas.push(novaEtapa()); redesenhar(); this.corpo.querySelector('.lado-a-lado:last-of-type textarea') } }, icone('plus', 15), 'Adicionar etapa'),
      h('p', { class: 'explica' }, 'Cada etapa recebe o que a anterior devolveu. No pedido, ', h('code', null, '{{1}}'), ' vira o resultado da etapa 1 e ', h('code', null, '{{1.total}}'), ', um campo dela.'), this.passadas)
    this.corpo.replaceChildren(h('div', { class: 'tabuleiro' }, saida))
  }
  private gatilho() {
    const { f } = this, campo = (chave: 'hora' | 'cada', rotulo: string) => h('label', { class: 'as' }, rotulo, h('input', { type: 'text', value: f[chave], oninput: (e: Event) => { f[chave] = (e.target as HTMLInputElement).value; quando.textContent = this.quando(); redesenhar() } })), quando = h('span', null, this.quando())
    return h('div', { class: 'no gatilho' }, h('div', { class: 'no-topo' }, icone('zap', 14), 'Gatilho'),
      h('div', { class: 'segmentos', role: 'radiogroup', 'aria-label': 'Quando roda' }, GATILHOS.map(([g, nome]) => h('button', { class: 'segmento', type: 'button', role: 'radio', 'aria-checked': String(f.gatilho === g), onclick: () => { f.gatilho = g; redesenhar() } }, nome))),
      f.gatilho === 'cada' ? campo('cada', 'De') : f.gatilho !== 'sem' && campo('hora', 'Às'), h('p', { class: 'roda' }, icone('clock', 14), quando), h('code', { class: 'linha-de-comando' }, `vitral --fluxo "${f.nome}"`))
  }
  private quando() { const { f } = this; return f.gatilho === 'sem' ? 'Roda pelo “Rodar agora” ou pela linha de comando.' : f.gatilho === 'cada' ? `Roda a cada ${f.cada}.` : f.gatilho === 'uteis' ? `Roda de segunda a sexta, às ${f.hora}.` : `Roda todo dia, às ${f.hora}.` }
  private etapa(e: Etapa) {
    const { f } = this, n = f.etapas.indexOf(e) + 1, parada = Boolean(f.rodando), b = botDe(e.bot)!
    const texto = (chave: 'se' | 'campos', rotulo: string, dica: string) => h('label', { class: 'etapa-campo' }, h('span', null, rotulo), h('input', { type: 'text', value: e[chave], placeholder: dica, disabled: parada, spellcheck: 'false', oninput: (x: Event) => { e[chave] = (x.target as HTMLInputElement).value } }))
    const liga = (chave: 'espera' | 'junto', rotulo: string) => h('button', { class: 'marcar', type: 'button', role: 'checkbox', 'aria-checked': String(e[chave]), disabled: parada, onclick: () => { e[chave] = !e[chave]; redesenhar() } }, icone(e[chave] ? 'circle-check' : 'circle', 14), rotulo)
    const pedido = h('textarea', { rows: 3, 'aria-label': `Pedido da etapa ${n}`, placeholder: 'O que este bot faz nesta etapa', disabled: parada, spellcheck: 'false', oninput: () => { e.pedido = pedido.value; altura() } }), altura = () => { pedido.style.height = '0'; pedido.style.height = `${Math.max(75, pedido.scrollHeight + 2)}px` }
    pedido.value = e.pedido; requestAnimationFrame(altura)
    const chip = h('span', { class: 'chip-etapa', hidden: true }), saida = h('div', { class: 'ultima', hidden: true }, h('span', null, 'Última resposta'), h('p', null, ''))
    const quem = h('button', { class: 'quem-faz', type: 'button', disabled: parada, 'aria-haspopup': 'menu', onclick: () => abrirMenu(quem, BOTS.map((x) => ({ titulo: x.nome, texto: x.papel, icone: h('span', null, rosto(x.id, x.giro, 20)), marcado: x.id === e.bot, fazer: () => { e.bot = x.id; redesenhar() } })), { largura: 220 }) }, b.nome, icone('chevron-down', 13))
    const el = h('div', { class: 'no etapa' }, h('div', { class: 'no-topo' }, icone('bot', 14), `Etapa ${n}`, chip), h('div', { class: 'etapa-quem' }, rosto(b.id, b.giro, 22), quem, h('span', { class: 'folga' }), h('button', { class: 'bi', type: 'button', title: 'Tirar a etapa', 'aria-label': `Tirar a etapa ${n}`, disabled: parada, onclick: () => { f.etapas.splice(n - 1, 1); redesenhar() } }, icone('x', 15))),
      pedido, h('div', { class: 'etapa-campos' }, texto('se', 'Só se', 'aprovado = sim'), texto('campos', 'Campos', 'aprovado: sim/não, total: número')), h('div', { class: 'etapa-marcas' }, n === 1 || !e.junto ? liga('espera', 'Espera você antes') : '', n > 1 && liga('junto', 'Junto com a anterior')), saida)
    this.vivas.set(e.id, { el, chip, saida: saida.lastElementChild!.parentElement! })
    return el
  }
}
