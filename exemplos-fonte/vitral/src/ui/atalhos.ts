import { celular, h, teclas } from '../dom.ts'
import { app, chatAtivo, MODELOS, painelAtivo } from '../estado.ts'
import { abrirDireita, arquivar, chatNovo, desarquivar, fecharAba, fecharDireita, parar, proximaPendencia, reabrirAba, redesenhar, selecionar } from './acoes.ts'
import { vistaDe } from './conversa.ts'
import type { Lateral } from './lateral.ts'
import { vistaAtiva } from './painel.ts'
import { dialogo, menuAberto } from './sobrepostos.ts'

const LISTA: [string, [string, string, string?][]][] = [
  ['Conversas', [
    ['Ctrl+N', 'Novo chat', 'app'], ['Ctrl+K', 'Buscar na lista de chats'], ['Ctrl+B', 'Mostrar ou esconder a lista'], ['Alt+↓', 'Chat de baixo na lista'], ['Alt+↑', 'Chat de cima na lista'],
    ['Ctrl+G', 'Próximo que espera você'], ['Ctrl+Alt+A', 'Arquivar o chat'],
  ]],
  ['Painéis', [
    ['Ctrl+clique', 'Abrir ao lado'], ['Alt+1', 'Ir ao painel 1, 2, 3 ou 4'], ['Ctrl+Shift+Enter', 'Só este painel'], ['Alt+Shift+PgDn', 'Próxima aba'], ['Ctrl+W', 'Fechar a aba', 'app'], ['Ctrl+Shift+T', 'Reabrir aba', 'app'], ['Ctrl+J', 'Este chat e os arquivos'],
  ]],
  ['Na conversa', [
    ['Enter', 'Enviar ou permitir'], ['Shift+Enter', 'Quebrar a linha'], ['Ctrl+Enter', 'Parar e mandar já'], ['Esc', 'Parar a resposta'], ['Tab', 'Usar a sugestão'], ['↑', 'Última mensagem'],
    ['Shift+Tab', 'Modo de permissão'], ['Ctrl+Shift+M', 'Trocar o modelo'], ['Ctrl+E', 'Abrir ou fechar os passos'], ['Ctrl+F', 'Buscar na conversa'], ['F3', 'Próximo achado'], ['Ctrl+End', 'Ir ao fim'],
  ]],
]
export function abrirAtalhos() {
  dialogo('Atalhos do teclado', 'Os mesmos do app. Os marcados o navegador guarda para ele.', [h('div', { class: 'atalhos' }, LISTA.map(([nome, l]) => h('section', null, h('div', { class: 'rotulo' }, nome),
    h('dl', null, l.map(([t, o, so]) => h('div', { class: so ? 'so-app' : '' }, h('dt', null, o, so && h('span', { class: 'selo' }, 'só no app')), h('dd', null, teclas(t))))))))], 'largo')
}

export function ligarTeclado(lateral: Lateral) {
  const naOrdem = () => [...lateral.raiz.querySelectorAll<HTMLElement>('.linha[data-chat]')].map((e) => e.dataset.chat!)
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || document.querySelector('dialog[open]')) return
    const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey, p = painelAtivo(), c = chatAtivo(), v = vistaAtiva()
    const em = document.activeElement as HTMLElement | null, digitando = Boolean(em?.matches('input, textarea'))
    const usar = (f: () => void) => { e.preventDefault(); f() }

    if (e.key === 'Escape') {
      if (menuAberto()) return
      if (app.gaveta) return usar(() => { app.gaveta = false; redesenhar() })
      if (p?.busca) return usar(() => v?.fecharBusca())
      if (app.direita && celular()) return usar(fecharDireita)
      if (app.tela !== 'conversas') return
      if (c?.turno) return usar(() => parar(c))
      if (app.cheio) return usar(() => { app.cheio = false; redesenhar() })
      return
    }
    if (ctrl && e.altKey && k === 'a') return usar(() => { if (c && !c.arquivado) arquivar(c); else desarquivar() })
    if (ctrl && e.shiftKey && k === 'enter') return usar(() => { if (app.paineis.length > 1) { app.cheio = !app.cheio; redesenhar({ foco: true }) } })
    if (ctrl && e.shiftKey && k === 'm') return usar(() => { if (c && !c.turno) { const i = MODELOS.findIndex((m) => m.id === c.modelo); c.modelo = MODELOS[(i + 1) % MODELOS.length]!.id; redesenhar() } })
    if (ctrl && e.shiftKey && k === 't') return usar(reabrirAba)
    if (ctrl && !e.altKey && !e.shiftKey) {
      if (k === 'k') return usar(() => { if (celular()) app.gaveta = true; else app.lista = true; redesenhar({ lista: true }); lateral.campo.focus(); lateral.campo.select() })
      if (k === 'f' && app.tela === 'conversas') return usar(() => v?.abrirBusca())
      if (k === 'b') return usar(() => { if (celular()) app.gaveta = !app.gaveta; else app.lista = !app.lista; redesenhar() })
      if (k === 'g') return usar(() => proximaPendencia())
      if (k === 'n') return usar(chatNovo)
      if (k === 'w') return usar(() => { if (p) fecharAba(p, p.chat) })
      if (k === 'j') return usar(() => { if (app.direita) fecharDireita(); else if (c) abrirDireita() })
      if (k === 'e') return usar(() => { if (c) { const l = c.itens.flatMap((i, n) => (i.tipo === 'voce' ? [`p${n + 1}`] : [])), abrir = !l.every((x) => c.grupos.get(x)); for (const x of l) c.grupos.set(x, abrir); redesenhar() } })
      if (k === 'end') return usar(() => { if (c) vistaDe(c).aoFim(true) })
    }
    if (e.key === 'F3') return usar(() => { if (p?.busca) v?.andar(e.shiftKey ? -1 : 1); else v?.abrirBusca() })
    if (e.altKey && !ctrl && !e.shiftKey && /^[1-4]$/.test(e.key)) return usar(() => { const x = app.paineis[Number(e.key) - 1]; if (x) { app.ativo = x.id; redesenhar({ foco: true }) } })
    if (e.altKey && !ctrl && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) return usar(() => { const l = naOrdem(), i = l.indexOf(p?.chat ?? ''); if (l.length) selecionar(l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]!) })
    if (e.altKey && e.shiftKey && (e.key === 'PageDown' || e.key === 'PageUp') && p) return usar(() => { const i = p.abas.indexOf(p.chat), n = p.abas.length; selecionar(p.abas[(i + (e.key === 'PageDown' ? 1 : -1) + n) % n]!) })
    if (digitando || ctrl || e.altKey) return
    if (e.key === '?') return usar(abrirAtalhos)
    // Digitar em qualquer lugar escreve na caixa.
    if (e.key.length === 1 && e.key !== ' ' && !em?.closest('.menu, select')) { if (app.tela === 'conversas') c && vistaDe(c).campo.focus(); else if (app.tela === 'bots') document.querySelector<HTMLElement>('.sala textarea')?.focus() }
  })
}
