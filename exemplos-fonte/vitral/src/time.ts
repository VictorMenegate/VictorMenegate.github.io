// O time de bots e o quadro de ideias: quem são, o que dizem no canal, o fluxo que roda por etapas. Tudo é roteiro local.
import { curto, ritmo } from './agente.ts'
import { agora, proximo, type Chat, type Marca } from './estado.ts'

const MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA
const limpo = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

let avisar: () => void = () => {}
export const aoMudarOTime = (f: () => void) => { avisar = f }

// ---------------------------------------------------------------- bots e canais

export type Bot = { id: string; nome: string; papel: string; giro: number; marca: Marca }
export const BOTS: Bot[] = [
  { id: 'botpesq130', nome: 'Pesquisa', papel: 'Pesquisa', giro: 0.666, marca: 'claude' },
  { id: 'botescr102', nome: 'Redação', papel: 'Textos', giro: 0, marca: 'gemini' },
  { id: 'botrevi017', nome: 'Revisão', papel: 'Revisão', giro: 0.333, marca: 'codex' },
]
export const botDe = (id: string) => BOTS.find((b) => b.id === id)
const [PESQUISA, REDACAO, REVISAO] = BOTS as [Bot, Bot, Bot]

/** `de` vazio é você. `vivo` enquanto o bot trabalha ou escreve. */
export type Fala = { id: number; de: string; texto: string; em: number; vivo?: boolean }
/** Um canal com vários bots ou a conversa com um só. Sem líder, a fala sem @nome vai para todos. */
export type Sala = { id: string; tipo: 'canal' | 'bot'; nome: string; bots: string[]; lider: string; falas: Fala[]; rascunho: string }
const fala = (de: string, texto: string, em: number): Fala => ({ id: proximo(), de, texto, em })
const ha = (min: number) => agora() - min * MIN

export const salas: Sala[] = [
  ...BOTS.map((b): Sala => ({ id: b.id, tipo: 'bot', nome: b.nome, bots: [b.id], lider: b.id, rascunho: '', falas: [fala('', 'O que tem na sua lista hoje?', ha(21)), fala(b.id, 'Nada pendente.', ha(20))] })),
  {
    id: 'lancamento', tipo: 'canal', nome: 'Lançamento', bots: BOTS.map((b) => b.id), lider: PESQUISA.id, rascunho: '', falas: [
      fala('', 'O cupom vai ao ar na sexta. O que ainda falta?', ha(29)),
      fala(PESQUISA.id, 'O cupom funciona e os 10 testes passam. Falta o e-mail que avisa os clientes e uma última revisão do carrinho. @Redação, escreve o e-mail? @Revisão, olha o carrinho?', ha(28)),
      fala(REDACAO.id, 'Rascunho pronto: “15% no seu próximo pedido. Use SEXTA15 até domingo.” Assunto: “15% só neste fim de semana”.', ha(24)),
      fala(REVISAO.id, 'Carrinho revisado. Um acerto antes de ir ao ar: cupom vencido dava erro 500; agora mostra “Este cupom venceu.” do lado do campo. Pode ir.', ha(19)),
      fala('', 'Ótimo. @Redação, programa o e-mail para sexta às 9h.', ha(12)),
      fala(REDACAO.id, 'Programado para sexta às 9h, para quem comprou nos últimos 6 meses.', ha(11)),
    ],
  },
]
export const quandoDaSala = (s: Sala) => s.falas.at(-1)?.em ?? agora()
export const salaDe = (id: string) => salas.find((s) => s.id === id)
export const trabalhando = (id: string, s?: Sala) => (s ? [s] : salas).some((x) => x.falas.some((f) => f.vivo && f.de === id))
export function novoCanal(): Sala {
  const usados = salas.filter((s) => s.tipo === 'canal').length
  const s: Sala = { id: `canal${proximo()}`, tipo: 'canal', nome: `Canal ${usados + 1}`, bots: BOTS.map((b) => b.id), lider: PESQUISA.id, falas: [], rascunho: '' }
  salas.push(s); return s
}

const ASSUNTOS = {
  texto: /(e-?mail|texto|escrev|assunto|titulo|post|legenda|banner|mensagem|frase|slogan|encurt|curt)/,
  revisao: /(revis|teste|erro|bug|confer|carrinho|quebr|celular|valida)/,
}
type Regra = [RegExp, string | ((t: string) => string)]
const QUANDO = /((?:segunda|terca|quarta|quinta|sexta|sabado|domingo|amanha|hoje)[^,.;?!]*?(?:\d{1,2} ?h(?:\d{2})?|\d{1,2}:\d{2})|(?:as )\d{1,2} ?h(?:\d{2})?|segunda|terca|quarta|quinta|sexta|sabado|domingo|amanha|hoje)/
const DIAS: Record<string, string> = { terca: 'terça', sabado: 'sábado', amanha: 'amanhã', as: 'às' }
const comAcento = (t: string) => t.replace(/\b(terca|sabado|amanha)\b|(?<=\w )as\b/g, (x) => DIAS[x] ?? x)
const DE_VERDADE: Regra = [/(quem e voce|voce e (uma ia|real|de verdade)|que modelo|como voce funciona)/, 'Sou uma resposta pronta deste exemplo. No Vitral, cada bot é um agente de verdade, com memória e pasta próprias.']
const CURTA = '15% até domingo. Use SEXTA15.'

const SABE: Record<string, { regras: Regra[]; resto: string }> = {
  [PESQUISA.id]: {
    regras: [DE_VERDADE,
      [/(falta|pendente|pronto|status|andamento|lista|tudo certo)/, 'Do lado do código, nada. O carrinho foi revisado e o e-mail está programado para sexta às 9h. Só não esqueça de ligar o cupom.'],
      [/(pedido|receita|vend|fatur|semana|numero)/, 'Na última semana foram 1.312 pedidos e R$ 48.210 de receita, 12% acima da anterior. O jogo de canecas lidera.'],
      [/(queda|caiu|menos)/, 'Não houve queda: a receita subiu 12% e os pedidos, 9%.'],
      [/(frete|entrega)/, 'O frete grátis vale a partir de R$ 200, menos para item grande. O cupom não muda isso: o frete olha o total antes do desconto.'],
      [/(cupom|desconto|sexta15|codigo|limite|validade)/, 'O SEXTA15 tira 15%, vale de sexta a domingo e cada cliente usa uma vez.'],
      [/(client|publico|quem recebe|comprou)/, 'O e-mail vai para quem comprou nos últimos 6 meses. Quem pediu para não receber fica de fora.']],
    resto: 'Anotei. Neste exemplo eu sei dos pedidos da semana, do cupom, do frete e do que falta para sexta.',
  },
  [REDACAO.id]: {
    regras: [DE_VERDADE,
      [/(program|agend|envi|mand|dispar|muda.*hora|adia)/, (t) => { const q = t.match(QUANDO)?.[0]; return q ? `Programado para ${comAcento(q.trim())}, para quem comprou nos últimos 6 meses.` : 'Para quando? Hoje o e-mail está para sexta às 9h.' }],
      [/(curt|encurt|menor|resum)/, `Versão curta: “${CURTA}” Ficou com ${CURTA.length} letras.`],
      [/(assunto|titulo|opcoes|opcao)/, 'Três opções de assunto: “15% só neste fim de semana”, “Seu cupom vale até domingo” e “SEXTA15: 15% no próximo pedido”.'],
      [/(post|legenda|instagram|rede|story)/, 'Legenda: “De sexta a domingo, 15% no pedido inteiro. Use SEXTA15 no carrinho.”'],
      [/(banner|site|topo|faixa)/, 'Texto da faixa: “15% até domingo com SEXTA15”. Cabe numa linha no celular.'],
      [/(e-?mail|texto|escrev|rascunho|mensagem)/, 'Rascunho: “15% no seu próximo pedido. Use SEXTA15 até domingo.” O botão leva direto ao carrinho.'],
      [/(falta|pendente|lista|pronto)/, 'O e-mail está programado para sexta às 9h. Da minha parte é só isso.']],
    resto: 'Posso escrever. Neste exemplo eu faço o e-mail, o assunto, a legenda e a faixa do cupom.',
  },
  [REVISAO.id]: {
    regras: [DE_VERDADE,
      [/(e-?mail|texto|assunto|legenda)/, 'Li o texto: o código e o prazo batem com o cupom. O link leva ao carrinho certo.'],
      [/(celular|tela|mobile)/, 'No celular o campo do cupom cabe na tela, e o erro quebra a linha sem cortar.'],
      [/(teste|passa)/, 'Rodei de novo: os 10 testes passam.'],
      [/(erro|bug|quebr|venc|valida|esgot)/, 'Testei cupom vencido, esgotado e código errado. Os três avisam do lado do campo, e o que o cliente digitou continua lá.'],
      [/(carrinho|revis|confer|olha|cupom)/, 'Revisei o carrinho de novo. O desconto não deixa o total negativo e o cupom vencido avisa na hora. Pode ir.'],
      [/(pagamento|numero|relatorio)/, 'Pedidos e pagamentos batem. Duas devoluções de domingo seguem pendentes no banco.'],
      [/(falta|pendente|lista|pronto)/, 'Nada pendente comigo. O carrinho foi revisado.']],
    resto: 'Olhei e não achei problema. Neste exemplo eu reviso o carrinho, os testes, o e-mail e a tela do celular.',
  },
}
function responde(b: Bot, texto: string): string {
  const t = limpo(texto)
  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|opa)\b/.test(t) && t.length < 24) return 'Oi! Em que posso ajudar?'
  if (/^(obrigad|valeu|otimo|perfeito|show|boa)\b/.test(t) && t.length < 26) return 'De nada.'
  const { regras, resto } = SABE[b.id]!
  const r = regras.find(([re]) => re.test(t))?.[1] ?? resto
  return typeof r === 'string' ? r : r(t)
}
const esperar = (ms: number, s?: AbortSignal) => new Promise<void>((ok, nao) => {
  if (s?.aborted) return nao(new Error('parou'))
  const t = setTimeout(ok, ms * ritmo.fator); s?.addEventListener('abort', () => { clearTimeout(t); nao(new Error('parou')) }, { once: true })
})

async function dizer(s: Sala, b: Bot, texto: string) {
  const f = fala(b.id, '', agora()); f.vivo = true
  s.falas.push(f); avisar()
  await esperar(1000 + Math.min(1400, texto.length * 7))
  f.em = agora()
  for (let k = 0; k < texto.length;) { k = Math.min(texto.length, k + 4 + (k % 4)); f.texto = texto.slice(0, k); avisar(); await esperar(18) }
  f.vivo = false; avisar()
}
/** Quem a mensagem chama pelo nome, na ordem em que aparece. */
const chamados = (s: Sala, texto: string) => {
  const t = limpo(texto)
  return s.bots.map((id) => botDe(id)!).map((b) => ({ b, i: t.indexOf(`@${limpo(b.nome)}`) })).filter((x) => x.i >= 0).sort((a, b) => a.i - b.i).map((x) => x.b)
}
const fila = new Map<string, Promise<void>>()
/** Você fala no canal: com @nome responde quem foi chamado; sem, o líder responde ou passa a um colega. */
export function falar(s: Sala, texto: string) {
  s.falas.push(fala('', texto, agora())); s.rascunho = ''; avisar()
  const vez = (fila.get(s.id) ?? Promise.resolve()).then(() => atender(s, texto))
  fila.set(s.id, vez)
}
async function atender(s: Sala, texto: string) {
  const alvo = chamados(s, texto), t = limpo(texto), sem = texto.replace(/@[\p{L}]+,?\s*/gu, '')
  if (s.tipo === 'bot') return dizer(s, botDe(s.bots[0]!)!, inedito(s, responde(botDe(s.bots[0]!)!, texto)))
  if (alvo.length || !s.lider) { await Promise.all((alvo.length ? alvo : s.bots.map((id) => botDe(id)!)).map(async (b, i) => { await esperar(i * 700); await dizer(s, b, inedito(s, responde(b, sem))) })); return }
  const lider = botDe(s.lider) ?? botDe(s.bots[0]!)!
  const colega = ASSUNTOS.texto.test(t) ? REDACAO : ASSUNTOS.revisao.test(t) ? REVISAO : null
  if (!colega || colega === lider || !s.bots.includes(colega.id)) return dizer(s, lider, inedito(s, responde(lider, texto)))
  await dizer(s, lider, colega === REDACAO ? `Isso é com quem escreve. @${colega.nome}, pode fazer?` : `Melhor alguém conferir. @${colega.nome}, dá uma olhada?`)
  await dizer(s, colega, inedito(s, responde(colega, sem)))
}
/** O mesmo bot não repete a mesma frase inteira como se fosse nova. */
const inedito = (s: Sala, texto: string) => (s.falas.some((f) => f.texto === texto) && texto.length > 40 ? `Continua igual. ${texto}` : texto)

// ---------------------------------------------------------------- fluxos

export type Etapa = { id: number; bot: string; pedido: string; se: string; campos: string; espera: boolean; junto: boolean; estado: '' | 'rodando' | 'espera' | 'pulada' | 'feita'; saida: string }
type Passada = { em: number; feita: boolean; resumo: string; segundos: number }
export type Gatilho = 'sem' | 'dia' | 'uteis' | 'cada'
export type Fluxo = {
  id: string; nome: string; gatilho: Gatilho; hora: string; cada: string; etapas: Etapa[]; passadas: Passada[]; estado: string; em: number
  rodando?: { parar: () => void; desde: number; aprovar?: () => void }
}
export const novaEtapa = (bot = PESQUISA.id, extra: Partial<Etapa> = {}): Etapa => ({ id: proximo(), bot, pedido: '', se: '', campos: '', espera: false, junto: false, estado: '', saida: '', ...extra })
const RECEITA = 'Receita de R$ 48.210 (+12%), 1.312 pedidos (+9%). Mais vendido: o jogo de canecas.'
const RELATORIO = 'Receita de R$ 48.210, 12% acima da semana anterior. 1.312 pedidos. O jogo de canecas liderou de novo. O cupom vai ao ar na sexta.'
const PRONTAS: [string, string][] = [
  ['Levante os pedidos, a receita e os 10 mais vendidos da semana, comparados com a anterior.', RECEITA],
  ['Confira os números de {{1}} com o relatório de pagamentos e aponte o que não bate.', 'Pedidos e pagamentos batem. Duas devoluções de domingo seguem pendentes no banco.'],
  ['Escreva o relatório para a equipe em cinco linhas curtas, começando pela receita: {{1.receita}}.', RELATORIO],
  ['Escreva uma nota à parte explicando a queda e o que olhar primeiro.', 'A queda veio da quarta-feira, com o site fora por duas horas. Olhe primeiro os pedidos parados no pagamento.'],
]
const P = PRONTAS.map(([p]) => p) as [string, string, string, string]
export const fluxos: Fluxo[] = [{
  id: 'relatorio', nome: 'Relatório da semana', gatilho: 'dia', hora: '08:00', cada: '2 h', estado: 'Terminou', em: agora() - DIA - HORA,
  etapas: [
    novaEtapa(PESQUISA.id, { pedido: P[0], campos: 'receita: número, pedidos: número, queda: sim/não', saida: PRONTAS[0]![1], estado: 'feita' }),
    novaEtapa(REVISAO.id, { pedido: P[1], junto: true, saida: PRONTAS[1]![1], estado: 'feita' }),
    novaEtapa(REDACAO.id, { pedido: P[2], espera: true, saida: RELATORIO, estado: 'feita' }),
    novaEtapa(REDACAO.id, { pedido: P[3], se: 'queda = sim', estado: 'pulada' }),
  ],
  passadas: [
    { em: agora() - 2 * DIA, feita: true, resumo: 'Receita de R$ 48.210, 12% acima da semana anterior.', segundos: 272 },
    { em: agora() - 9 * DIA, feita: true, resumo: 'Receita de R$ 43.020 (+3%), 1.204 pedidos.', segundos: 248 },
    { em: agora() - 16 * DIA, feita: false, resumo: 'Falhou na etapa 2: o relatório de pagamentos não estava pronto', segundos: 95 },
    { em: agora() - 23 * DIA, feita: true, resumo: 'Receita de R$ 41.870 (+4%), 1.150 pedidos.', segundos: 260 },
  ],
}]
export const fluxoDe = (id: string) => fluxos.find((f) => f.id === id)
export function novoFluxo(): Fluxo {
  const f: Fluxo = { id: `fluxo${proximo()}`, nome: `Fluxo ${fluxos.length + 1}`, gatilho: 'sem', hora: '08:00', cada: '2 h', etapas: [novaEtapa()], passadas: [], estado: 'Nunca rodou', em: agora() }
  fluxos.push(f); return f
}
export const quandoRoda = (f: Fluxo) => ({ sem: '', dia: `às ${f.hora}`, uteis: `dias úteis às ${f.hora}`, cada: `a cada ${f.cada}` })[f.gatilho]

/** As etapas que rodam juntas, em grupos, na ordem. */
export function grupos(f: Fluxo): Etapa[][] {
  const g: Etapa[][] = []
  f.etapas.forEach((e, i) => { if (i && e.junto) g.at(-1)!.push(e); else g.push([e]) })
  return g
}
const CONHECIDOS: Record<string, string> = { receita: '48210', pedidos: '1312', queda: 'não', total: '48210', aprovado: 'sim' }
/** “receita: número, queda: sim/não” vira os campos que a etapa devolve. */
const camposDe = (e: Etapa): Record<string, string> => Object.fromEntries(e.campos.split(',').map((c) => c.split(':').map((x) => x.trim()) as [string, string?]).filter(([n]) => n).map(([n, tipo]) => [limpo(n), CONHECIDOS[limpo(n)] ?? (/sim/.test(tipo ?? '') ? 'sim' : '10')]))
function vale(se: string, dados: Record<string, string>): boolean {
  if (!se.trim()) return true
  const [, nome, sinal, valor] = se.match(/^\s*(?:\d+\.)?([\p{L}\w]+)\s*(!=|=|>|<)\s*(.+?)\s*$/u) ?? []
  const tem = nome && dados[limpo(nome)]
  if (tem === undefined || !valor) return false
  const n = Number(valor.replace(/\./g, '').replace(',', '.'))
  return sinal === '>' ? Number(tem) > n : sinal === '<' ? Number(tem) < n : (limpo(tem as string) === limpo(valor)) === (sinal === '=')
}
export function rodar(f: Fluxo) {
  if (f.rodando || !f.etapas.length) return
  const fim = new AbortController(), s = fim.signal, n = (e: Etapa) => f.etapas.indexOf(e) + 1, total = f.etapas.length
  f.rodando = { parar: () => fim.abort(), desde: agora() }
  for (const e of f.etapas) { e.estado = ''; e.saida = '' }
  const saidas: Record<string, string> = {}, dados: Record<string, string> = {}
  const preencher = (t: string) => t.replace(/\{\{(\d+)(?:\.([\p{L}\w]+))?\}\}/gu, (_, k: string, c?: string) => (c ? dados[limpo(c)] : saidas[k]) ?? '')
  const correr = async () => {
    for (const g of grupos(f)) {
      const vivas = g.filter((e) => { const ok = vale(e.se, dados); if (!ok) e.estado = 'pulada'; return ok })
      if (!vivas.length) { avisar(); continue }
      const quem = vivas.find((e) => e.espera)
      if (quem) {
        quem.estado = 'espera'; f.estado = `Etapa ${n(quem)} espera você aprovar`
        await new Promise<void>((ok, nao) => { f.rodando!.aprovar = ok; s.addEventListener('abort', () => nao(new Error('parou')), { once: true }); avisar() })
        if (f.rodando) delete f.rodando.aprovar
      }
      for (const e of vivas) e.estado = 'rodando'
      f.estado = vivas.length > 1 ? `${vivas.length} etapas rodando juntas` : `Etapa ${n(vivas[0]!)} de ${total} com ${botDe(vivas[0]!.bot)!.nome}`
      avisar()
      await Promise.all(vivas.map(async (e, i) => {
        await esperar(1900 + i * 900, s)
        const texto = PRONTAS.find(([p]) => p === e.pedido)?.[1] ?? responde(botDe(e.bot)!, preencher(e.pedido))
        for (let k = 0; k < texto.length;) { k = Math.min(texto.length, k + 5); e.saida = texto.slice(0, k); avisar(); await esperar(20, s) }
        e.estado = 'feita'; saidas[n(e)] = texto; Object.assign(dados, camposDe(e)); avisar()
      }))
    }
    f.estado = 'Terminou'
  }
  void correr().catch(() => { const e = f.etapas.find((x) => x.estado === 'rodando' || x.estado === 'espera'); f.estado = `Parado na etapa ${e ? n(e) : 1}`; for (const x of f.etapas) if (x.estado === 'rodando' || x.estado === 'espera') x.estado = '' }).then(() => {
    const ultima = f.etapas.findLast((e) => e.estado === 'feita'), feita = f.estado === 'Terminou'
    f.passadas.unshift({ em: agora(), feita, resumo: feita ? curto(ultima?.saida ?? 'Todas as etapas foram puladas.', 160) : f.estado, segundos: Math.max(1, Math.round((agora() - f.rodando!.desde) / 1000)) })
    f.em = agora(); delete f.rodando; avisar()
  })
}

// ---------------------------------------------------------------- ideias

export type Raia = 'ideias' | 'proximas' | 'fazendo' | 'feitas'
export type Ideia = { id: number; titulo: string; detalhe: string; raia: Raia; pasta: string; chat?: string }
const ideia = (titulo: string, detalhe: string, raia: Raia, pasta: string): Ideia => ({ id: proximo(), titulo, detalhe, raia, pasta })
export const ideias: Ideia[] = [
  ideia('O cupom só vale em compra a partir de R$ 80', 'Abaixo disso o desconto come a margem.', 'ideias', 'loja'),
  ideia('Avise também quando o pedido chegar', 'Hoje o aviso só sai no envio.', 'ideias', 'app'),
  ideia('Mostre o preço com 5% de desconto no Pix', '', 'proximas', 'site'),
]
export const novaIdeia = (titulo: string, pasta: string) => { const i = ideia(titulo, '', 'ideias', pasta); ideias.unshift(i); return i }
/** Ligar uma ideia a uma conversa pronta, na abertura do exemplo. */
export function ligarIdeia(titulo: string, detalhe: string, raia: Raia, c: Chat) { ideias.push({ ...ideia(titulo, detalhe, raia, c.pasta?.projeto.nome ?? ''), chat: c.id }) }
