// A barra de baixo: o menu do Vitral, o uso de cada agente, o contexto do chat, a revisão e o que espera você.
import { anel, h, icone } from '../dom.ts'
import { app, chatAtivo, modeloDe } from '../estado.ts'
import { logo } from '../malha.ts'
import { mudou } from '../pasta.ts'
import { REPOSITORIO } from '../dom.ts'
import { chatNovo, desarquivar, escolherPasta, irPara, mandar, pendentes, responder, selecionar } from './acoes.ts'
import { abrirAtalhos } from './atalhos.ts'
import { honesto, sinal } from './lateral.ts'
import { abrirMenu, aviso, fecharMenus } from './sobrepostos.ts'

const USO = [{ marca: 'claude', nome: 'Claude', sessao: 24, semana: 38 }, { marca: 'codex', nome: 'Codex', sessao: 8, semana: 9 }, { marca: 'gemini', nome: 'Gemini', sessao: 30, semana: 12 }]
export const barra = h('footer', { class: 'barra', 'aria-label': 'Barra de baixo' })
let mostrada = ''

function menuDoVitral(ancora: Element) {
  const arq = app.chats.filter((c) => c.arquivado)
  abrirMenu(ancora, [
    { titulo: 'Novo chat', icone: 'plus', atalho: 'Ctrl+N', fazer: chatNovo },
    { titulo: 'Novo chat em outra pasta…', icone: 'folder-open', fazer: () => escolherPasta() },
    ...(arq.length ? [{ titulo: `Arquivados (${arq.length})`, icone: 'archive' as const, fazer: () => abrirMenu(ancora, arq.map((c) => ({ titulo: c.titulo, icone: 'archive-restore' as const, texto: 'Voltar para a lista', fazer: () => desarquivar(c) })), { acima: true, titulo: 'Arquivados', largura: 270 }) }] : []),
    { titulo: 'Atalhos do teclado', icone: 'keyboard', atalho: '?', separa: true, fazer: abrirAtalhos },
    { titulo: 'Código no GitHub', icone: 'external-link', fazer: () => { open(REPOSITORIO, '_blank', 'noopener') } },
    { titulo: 'Recomeçar o exemplo', icone: 'rotate-ccw', separa: true, fazer: () => location.reload() },
  ], { largura: 260, acima: true })
}
function sino(ancora: Element) {
  const l = pendentes()
  abrirMenu(ancora, l.length ? l.map((c) => ({ titulo: c.titulo, icone: h('span', null, sinal(c)), texto: c.pedido ? (c.pedido.comando ?? c.pedido.titulo) : c.naoLido ? 'Resposta nova' : 'Parado por você', fazer: () => selecionar(c.id) }))
    : [{ titulo: 'Nada esperando você', info: true }], { acima: true, direita: true, titulo: 'Esperando você', largura: 290 })
  const itens = document.querySelectorAll('.menu .item')
  l.forEach((c, i) => {
    if (c.pedido?.tipo !== 'comando' || c.pedido.perigosos?.length) return
    itens[i]?.after(h('div', { class: 'sino-acoes' }, h('button', { class: 'b fantasma', type: 'button', onclick: () => { fecharMenus(); responder(c, false) } }, 'Negar'), h('button', { class: 'b claro', type: 'button', onclick: () => { fecharMenus(); responder(c, true) } }, 'Permitir')))
  })
}

export function desenharBarra() {
  const c = chatAtivo(), pct = Math.round(c?.contexto ?? 0), n = pendentes().length, muda = c?.pasta ? mudou(c.pasta).length : 0
  const chave = [pct, n, muda, c?.id, c?.modelo, Boolean(c?.turno)].join('|')
  if (chave === mostrada) return
  mostrada = chave
  const uso = USO.map((u) => {
    const b = h('button', { class: `uso ${u.marca}`, type: 'button', title: `Uso do ${u.nome} (valores de exemplo)`, 'aria-haspopup': 'menu', onclick: () => abrirMenu(b, [
      { titulo: `Sessão: ${u.sessao}%`, texto: 'Volta ao zero em 2 h', info: true }, { titulo: `Semana: ${u.semana}%`, texto: 'Volta ao zero na segunda', info: true }], { acima: true, titulo: `Uso do ${u.nome} · exemplo`, largura: 230 }) }, anel(u.sessao), u.nome, h('span', null, `${u.sessao}%`))
    return b
  })
  const contexto = h('button', { class: 'uso contexto', type: 'button', title: 'Quanto da conversa já está na memória do modelo', 'aria-haspopup': 'menu', onclick: () => abrirMenu(contexto, [
    { titulo: `${pct}% usado`, texto: c?.titulo ?? '', info: true }, { titulo: 'Compactar a conversa', texto: 'Resume o que passou e libera espaço', icone: 'square-slash', desligado: (!c?.itens.length || Boolean(c.turno)) && 'Só com a conversa parada', fazer: () => { if (c) { irPara('conversas'); mandar(c, '/compact') } } }], { acima: true, titulo: 'Contexto', largura: 270 }) }, anel(pct), 'Contexto', h('span', null, `${pct}%`))
  const revisao = h('button', { class: 'revisao', type: 'button', 'aria-haspopup': 'menu', onclick: () => abrirMenu(revisao, [
    { titulo: 'Revisar as mudanças agora', texto: muda ? `${muda} ${muda === 1 ? 'arquivo' : 'arquivos'} desde o último commit` : 'Nada mudou desde o último commit', icone: 'check-check', desligado: (!muda && 'Nada para revisar') || (Boolean(c?.turno) && 'Espere a resposta terminar'), fazer: () => { if (c) { irPara('conversas'); mandar(c, '/review') } } },
    { titulo: 'Escolher quem revisa', texto: `Hoje o Codex revisa o ${c ? modeloDe(c).nome : 'Claude'}`, icone: 'settings', fazer: () => aviso('No app, um segundo agente revisa cada mudança do primeiro.') }], { acima: true, direita: true, titulo: 'Revisão', largura: 290 }) }, icone('check-check', 14), 'Revisão')
  const sininho = h('button', { class: 'bi', type: 'button', title: 'O que espera você (Ctrl+G vai à próxima)', 'aria-label': n ? `${n} esperando você` : 'Nada esperando você', onclick: () => sino(sininho) }, icone('bell', 16), n > 0 && h('i', { class: 'ponto-sino' }, n > 1 && n))
  const marca = h('button', { class: 'logo', type: 'button', title: 'Menu do Vitral', 'aria-label': 'Menu do Vitral', 'aria-haspopup': 'menu', onclick: () => menuDoVitral(marca) }, logo(22))
  barra.replaceChildren(marca, h('div', { class: 'usos' }, uso, contexto), h('span', { class: 'folga' }), honesto(), revisao, sininho)
}
