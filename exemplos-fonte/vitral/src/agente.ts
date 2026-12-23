// O agente de mentira: um roteiro local que lê a mensagem, escolhe o que fazer na pasta e devolve tudo em fluxo.
// Nenhum modelo é chamado. Os arquivos, os diffs e as saídas vêm da pasta em memória (projetos.ts e pasta.ts).
import { contar, diff } from './diff.ts'
import { agora, chatDe, proximo, tique, type Chamada, type Chat, type Modo, type Pasta, type Pedido, type Resposta } from './estado.ts'
import { anotarPasso, anotarTroca, falta, feito, funcao, gravar, linguagem, mudancasDe, mudou, procurar, stat, sumiu, temPalavra, testes, trocarNome } from './pasta.ts'
import type { Recurso } from './projetos.ts'

class Parou extends Error {}
export const ritmo = { fator: 1 }
let avisar: (c: Chat, motivo: 'item' | 'estado') => void = () => {}
export const aoMudar = (f: typeof avisar) => { avisar = f }

const limpo = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const conta = (x: { entram: number; saem: number }) => [x.entram && `+${x.entram}`, x.saem && `−${x.saem}`].filter(Boolean).join(' ') || 'sem mudança de linha'
export const curto = (t: string, n = 34) => { const u = t.replace(/\s+/g, ' ').trim(); return u.length > n ? u.slice(0, n - 1).trimEnd() + '…' : u }

const PERIGOSOS = [/\brm -rf?\b/g, /\bsudo\b/g, /\| sh\b/g, /--force\b/g, /\breset --hard\b/g]
const trechosPerigosos = (c: string) => PERIGOSOS.flatMap((r) => c.match(r) ?? [])

/** As mãos do agente num turno. O que já terminou fica no registro: continuar depois de parar não repete nada. */
class Mao {
  private n = 0
  readonly fim = new AbortController()
  chat: Chat
  registro: unknown[]
  constructor(chat: Chat, registro: unknown[]) { this.chat = chat; this.registro = registro }
  get pasta(): Pasta { return this.chat.pasta! }

  esperar(ms: number) {
    const s = this.fim.signal
    return new Promise<void>((ok, nao) => {
      if (s.aborted) return nao(new Parou())
      const t = setTimeout(() => { s.removeEventListener('abort', corta); ok() }, ms * ritmo.fator)
      const corta = () => { clearTimeout(t); nao(new Parou()) }
      s.addEventListener('abort', corta, { once: true })
    })
  }
  private async passo<T>(f: () => Promise<T> | T): Promise<T> {
    const i = this.n++
    if (i < this.registro.length) return this.registro[i] as T
    if (this.fim.signal.aborted) throw new Parou()
    const v = await f()
    this.registro.push(v)
    return v
  }
  nota<T>(f: () => T) { return this.passo(f) }
  atividade(t: string) { if (this.chat.turno) this.chat.turno.atividade = t; avisar(this.chat, 'estado') }

  private demora(ms: number) { return ms * (this.chat.modelo === 'haiku' ? 0.5 : 1) * (1 + this.chat.esforco * 0.15) }
  /** Pensa. Com um texto, o raciocínio fica na trilha. */
  pensar(ms = 800, texto = '') {
    return this.passo(async () => {
      this.atividade('Pensando')
      if (!texto) { await this.esperar(this.demora(ms)); return 0 }
      const i = { tipo: 'raciocinio' as const, texto, levou: 0, vivo: true, versao: proximo() }, de = agora()
      this.chat.itens.push(i); avisar(this.chat, 'item')
      try { await this.esperar(this.demora(ms)) } finally { i.vivo = false; i.levou = Math.max(200, agora() - de); tique(i); avisar(this.chat, 'item') }
      return 0
    })
  }
  dizer(md: string) {
    return this.passo(async () => {
      this.atividade('Escrevendo')
      const i = { tipo: 'texto' as const, md: '', vivo: true, versao: proximo(), em: agora() }
      this.chat.itens.push(i)
      try {
        for (let k = 0; k < md.length;) {
          k = Math.min(md.length, k + 3 + ((k * 7) % 6))
          i.md = md.slice(0, k); tique(i); avisar(this.chat, 'item')
          await this.esperar(this.chat.modelo === 'haiku' ? 11 : 17)
        }
      } finally { i.vivo = false; tique(i); this.chat.contexto = Math.min(96, this.chat.contexto + md.length / 700); avisar(this.chat, 'item') }
      return 0
    })
  }
  private async chamar(c: Omit<Chamada, 'tipo' | 'estado' | 'desde' | 'versao'>, fazendo: string, ms: number, fim: () => Partial<Chamada>, antes?: () => Promise<Resposta>) {
    const i: Chamada = { tipo: 'chamada', estado: 'rodando', desde: agora(), versao: proximo(), ...c }
    this.chat.itens.push(i)
    this.atividade(fazendo); avisar(this.chat, 'item')
    try {
      if (antes) {
        const r = await antes()
        if (!r.sim) { i.estado = 'negada'; return r }
        this.atividade(fazendo)
      }
      await this.esperar(ms)
      Object.assign(i, { estado: 'ok' }, fim())
      return { sim: true } as Resposta
    } catch (e) { i.estado = 'parada'; throw e } finally { tique(i); this.chat.contexto = Math.min(96, this.chat.contexto + 0.6); avisar(this.chat, 'item') }
  }
  ler(arquivo: string) {
    return this.passo(() => this.chamar({ nome: 'Read', detalhe: arquivo, arquivo }, `Lendo ${arquivo}`, 380, () => ({ saida: (this.pasta.arquivos[arquivo] ?? '').trimEnd() })))
  }
  buscar(termo: string) {
    return this.passo(async () => {
      let achados = [] as ReturnType<typeof procurar>
      await this.chamar({ nome: 'Grep', detalhe: termo }, `Buscando ${termo}`, 340, () => {
        achados = procurar(this.pasta.arquivos, termo)
        return { saida: achados.map((a) => `${a.arquivo}:${a.linha}: ${a.texto}`).join('\n') || 'Nada encontrado.' }
      })
      return achados
    })
  }
  listar() {
    return this.passo(() => this.chamar({ nome: 'Glob', detalhe: '**/*' }, 'Listando os arquivos', 260, () => ({ saida: Object.keys(this.pasta.arquivos).sort().join('\n') || '(pasta vazia)' })))
  }
  mudar(arquivo: string, texto: string) {
    return this.passo(() => {
      const de = this.pasta.arquivos[arquivo] ?? '', novo = !(arquivo in this.pasta.arquivos), d = diff(de, texto)
      return this.chamar(
        { nome: novo ? 'Write' : 'Edit', detalhe: arquivo, arquivo, diff: d }, `${novo ? 'Gravando' : 'Editando'} ${arquivo}`, 460,
        () => { gravar(this.pasta, arquivo, texto); return {} },
        this.pergunta('edicao', 'edicoes') ? () => this.pedir({
          tipo: 'edicao', titulo: `${novo ? 'Gravar' : 'Editar'} ${arquivo.split('/').pop()}`, etiqueta: novo ? 'write' : 'edit',
          motivo: novo ? `${arquivo} · ${plural(contar(d).entram, 'linha', 'linhas')}` : arquivo, diff: d, regra: 'edicoes', rotuloDaRegra: 'edições nesta conversa',
        }) : undefined)
    })
  }
  apagar(arquivo: string) { return this.passo(() => { anotarPasso(this.pasta); delete this.pasta.arquivos[arquivo]; return 0 }) }
  rodar(comando: string, motivo: string, ms: number, saida: () => string, livre = false) {
    return this.passo(() => {
      const perigosos = trechosPerigosos(comando)
      return this.chamar({ nome: 'Bash', detalhe: comando }, `Rodando ${curto(comando, 40)}`, ms, () => ({ saida: saida() }),
        !livre && this.pergunta(perigosos.length ? 'perigo' : 'comando', comando) ? () => this.pedir({
          tipo: 'comando', titulo: 'Rodar um comando', etiqueta: 'bash', motivo, comando, perigosos, ...(perigosos.length ? {} : { regra: comando, rotuloDaRegra: 'este comando' }),
        }) : undefined)
    })
  }
  plano(itens: string[]) {
    return this.passo(() => this.pedir({ tipo: 'plano', titulo: 'Plano para aprovar', etiqueta: '', plano: itens }))
  }
  private pergunta(o: 'edicao' | 'comando' | 'perigo', regra: string) {
    const m = this.chat.modo
    if (m === 'livre') return false
    if (o === 'perigo') return true
    return !(m === 'auto' || (o === 'edicao' && m === 'edicoes') || this.chat.regras.has(regra))
  }
  private pedir(p: Omit<Pedido, 'id' | 'responder'>) {
    return new Promise<Resposta>((ok, nao) => {
      const s = this.fim.signal, c = this.chat
      const corta = () => { c.pedido = undefined; nao(new Parou()) }
      if (s.aborted) return corta()
      s.addEventListener('abort', corta, { once: true })
      c.pedido = {
        ...p, id: proximo(), responder: (r) => {
          s.removeEventListener('abort', corta)
          if (r.sim && c.pedido?.marcado && p.regra) c.regras.add(p.regra)
          if (r.modo) c.modo = r.modo
          c.pedido = undefined; c.em = agora()
          ok(r); avisar(c, 'estado')
        },
      }
      c.em = agora()
      avisar(c, 'estado')
    })
  }
}

// ---------------------------------------------------------------- o turno

export function enviar(chat: Chat, texto: string) {
  const t = texto.trim()
  if (!t) return
  if (chat.pedido) {
    // Escrever com um pedido aberto responde a ele: nega e leva a explicação.
    chat.fila.unshift(t); chat.pedido.responder({ sim: false }); chat.turno?.parar()
    return
  }
  if (chat.turno) { chat.fila.push(t); avisar(chat, 'estado'); return }
  if (t === '/clear') { Object.assign(chat, { itens: [], contexto: 6, titulo: 'Nova conversa', parado: undefined }); chat.grupos.clear(); avisar(chat, 'item'); return }
  chat.itens.push({ tipo: 'voce', texto: t, em: agora(), versao: proximo() })
  if (chat.titulo === 'Nova conversa' && !t.startsWith('/')) chat.titulo = curto(t[0]!.toUpperCase() + t.slice(1), 44)
  void rodarTurno(chat, t, [])
}
export function continuar(chat: Chat) {
  const p = chat.parado
  if (!p || chat.turno) return
  chat.parado = undefined
  void rodarTurno(chat, p.texto, p.registro)
}

async function rodarTurno(chat: Chat, texto: string, registro: unknown[]) {
  const mao = new Mao(chat, registro)
  chat.parado = undefined; chat.sugestao = ''; chat.em = agora(); chat.naoLido = false
  chat.turno = { texto, desde: agora(), parar: () => mao.fim.abort(), registro, atividade: 'Pensando' }
  const pergunta = chat.itens.findLast((i) => i.tipo === 'voce')
  if (chat.pasta) chat.pasta.lote = proximo()
  avisar(chat, 'item')
  let parou = false
  try { await responder(mao, texto) } catch (e) { if (!(e instanceof Parou)) throw e; parou = true }
  if (pergunta) { pergunta.levou = (pergunta.levou ?? 0) + agora() - chat.turno.desde; tique(pergunta) }
  chat.turno = undefined; chat.pedido = undefined; chat.em = agora()
  if (!chatDe(chat.id)) return
  const dafila = chat.fila.shift()
  if (parou && dafila === undefined) chat.parado = { texto, registro: mao.registro }
  chat.sugestao = proximaSugestao(chat)
  avisar(chat, 'item')
  if (dafila === undefined) return aoTerminar(chat)
  chat.itens.push({ tipo: 'voce', texto: dafila, em: agora(), versao: proximo() })
  void rodarTurno(chat, dafila, [])
}
let aoTerminar: (c: Chat) => void = () => {}
export const quandoTerminar = (f: typeof aoTerminar) => { aoTerminar = f }

/** O que o recurso precisa antes dele já está na pasta. */
const pode = (p: Pasta, r: Recurso) => { const d = p.projeto.recursos.find((x) => x.id === r.depende); return !d || feito(p, d) }
export function proximaSugestao(c: Chat): string {
  if (!c.pasta) return c.itens.length ? '' : 'O que você faz?'
  return falta(c.pasta).find((r) => pode(c.pasta!, r))?.pedido ?? (mudou(c.pasta).length ? 'Faz o commit do que mudou' : 'O que mudou nesta pasta?')
}

// ---------------------------------------------------------------- o roteiro

const semPonto = (t: string) => limpo(t).trim().replace(/[?!.]+$/, '')
/** O pedido escrito igual ganha; senão, vale quem tem todas as palavras de um grupo. */
function quais(p: Pasta, t: string): Recurso[] {
  const l = p.projeto.recursos, igual = l.find((r) => semPonto(r.pedido) === t)
  return igual ? [igual] : l.filter((r) => r.palavras.some((g) => g.every((x) => t.includes(x))))
}
const bloco = (codigo: string, arquivo: string) => '```' + linguagem(arquivo) + '\n' + codigo.trimEnd() + '\n```'
const lista = (l: string[]) => l.map((x) => `- ${x}`).join('\n')

async function responder(m: Mao, texto: string) {
  const t = semPonto(texto), p = m.chat.pasta
  await m.pensar()
  if (t.startsWith('/compact')) {
    await m.pensar(900)
    await m.nota(() => { m.chat.contexto = 7; m.chat.itens.push({ tipo: 'marco', texto: 'Conversa compactada', versao: proximo() }); return 0 })
    return
  }
  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|opa|hey|hello)\b/.test(t) && t.length < 24) {
    await m.dizer(p ? `Oi! Estou na pasta \`${p.projeto.nome}\`. ${ideias(p)}` : 'Oi! Este chat não tem pasta, então aqui a gente só conversa. Para eu mexer em código, abra um chat numa pasta pelo **+**.')
    return
  }
  if (/^(obrigad[oa]|valeu|brigad[oa]|show|legal|otimo|perfeito|massa|top)\b/.test(t) && t.length < 30) { await m.dizer(p ? `De nada. ${ideias(p)}` : 'De nada.'); return }
  if (/(quem e voce|o que voce (faz|sabe)|voce e (uma ia|real|o claude|de verdade)|que modelo|e de verdade|como voce funciona|^ajuda$|^help$)/.test(t)) {
    await m.dizer(`Sou um roteiro que roda no seu navegador. No Vitral de verdade, quem responde aqui é o Claude Code, o Codex ou o Gemini instalado no computador.\n\nNeste exemplo eu sei:\n\n${lista(['ler, procurar e explicar os arquivos desta pasta', 'fazer mudanças de verdade nos arquivos, com o diff de cada uma', 'rodar os testes e outros comandos, pedindo permissão conforme o modo'])}${p ? `\n\n${ideias(p)}` : ''}`)
    return
  }
  if (!p) { await m.dizer(`Sem pasta eu só converso, e neste exemplo a conversa é curta: não tenho resposta pronta para “${curto(texto, 60)}”.\n\nPara me ver trabalhar, clique no **+** e escolha \`loja\`, \`site\` ou \`app\`.`); return }

  if (t.startsWith('/review')) return revisar(m, p)
  const troca = texto.trim().match(/^(?:pode )?(?:troc|renome|substitu|mud)\w*\s+(?:o nome (?:de|da|do)\s+|a palavra\s+|o texto\s+)?["'`“]?(.+?)["'`”]?\s+(?:por|para|pra)\s+["'`“]?(.+?)["'`”]?[.!]?$/i)
  if (troca && Object.values(p.arquivos).some((x) => temPalavra(x, troca[1]!))) return trocar(m, p, troca[1]!, troca[2]!)
  if (/(apag|limp|remov|delet|exclu)/.test(t) && !/botao/.test(t) && !quais(p, t).some((r) => !feito(p, r))) return limpar(m, p, texto)
  if (/(desfaz|desfac|desfazer|reverte|volta atras|\bundo\b)/.test(t) && !/botao/.test(t)) return desfazer(m, p)
  if (/\bcommit/.test(t)) return commitar(m, p)
  if (/(o que mudou|mudancas|git (status|diff)|\bdiff\b|que voce (fez|mudou))/.test(t)) return mostrarMudancas(m, p)

  const cor = 'estilo.css' in p.arquivos && /(cor|fundo|background|pinta)/.test(t) && (t.match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/)?.[0] ?? Object.keys(CORES).find((c) => t.includes(c)))
  if (cor) return pintar(m, p, cor)

  const pergunta = /^(onde|como|o que|qual|quais|quando|quanto|que dia|vai |por ?que|explica|me explica|procura|busca|busque|acha|ache|abre|abra|le |leia|ler|mostra o arquivo|cade|quem)/.test(t)
  if (!pergunta) {
    // “Pode valer também para promoção”: é como já está, e não um pedido de mudança.
    if (p.projeto.id === 'loja' && /(vale|valer|pode|entra)\b.*(todos|tudo|promoc|tambem)/.test(t) && !/(nao|fora)\b/.test(t)) {
      await m.pensar(500); await m.dizer(`Então fica como está: o cupom vale para o carrinho inteiro, com ou sem promoção. ${ideias(p)}`); return
    }
    const ids = await m.nota(() => quais(p, t).map((r) => r.id))
    if (ids.length) return implementar(m, p, ids.slice(0, 2))
    if (/^(sim|pode|isso|manda|vai|bora|ok|beleza|claro|faz isso|quero)\b/.test(t) && t.length < 28) {
      const prox = await m.nota(() => falta(p).find((r) => pode(p, r))?.id ?? '')
      if (prox) return implementar(m, p, [prox])
    }
  }
  const citado = Object.keys(p.arquivos).find((a) => t.includes(limpo(a)) || t.includes(limpo(a.split('/').pop()!)))
  if (/test/.test(t) && p.projeto.teste && !(citado && pergunta)) { const r = await rodarTestes(m, p); await m.dizer(r ?? 'Certo, não rodei. Quando quiser, é só pedir de novo.'); return }
  const novo = texto.match(/(?:cri|faz|faça|gera|escrev)\w*\s.*?([\w-]+\.(?:md|txt|js|ts|py|css|html|json))/i)
  if (novo && !(novo[1]! in p.arquivos)) return criar(m, novo[1]!, texto)
  if (/readme/.test(t)) return readme(m, p)
  if (citado) {
    await m.ler(citado)
    const l = p.arquivos[citado]!.trimEnd().split('\n')
    await m.dizer(`O \`${citado}\` tem ${plural(l.length, 'linha', 'linhas')}${l.length > 26 ? '. O começo dele' : ''}:\n\n${bloco(l.slice(0, 26).join('\n'), citado)}`); return
  }
  const busca = t.match(/^(?:onde (?:esta|fica|tem|e que|aparece)|procur\w*|busc\w*|busque|ach[ae]|cade|encontr\w*)\s+(?:o |a |os |as |por |pelo |pela |onde |um |uma )*["'`]?([^"'`]+)/)
  if (busca) { const i = t.lastIndexOf(busca[1]!); return achar(m, texto.trim().slice(i, i + busca[1]!.length).trim()) }
  if (/(explic|como (isso |isto |o projeto |ele )?funciona|o que (faz|e|tem)|resum|entend|me fala|sobre)/.test(t)) return explicar(m, p)
  if (/(arquivos|estrutura|pasta|lista)/.test(t)) { await m.listar(); await m.dizer(`${plural(Object.keys(p.arquivos).length, 'arquivo', 'arquivos')} na pasta:\n\n${lista(Object.keys(p.arquivos).sort().map((a) => `\`${a}\``)) || 'nada ainda'}`); return }
  const ids = quais(p, t).map((r) => r.id)
  if (ids.length) return implementar(m, p, ids.slice(0, 1))

  if (p.projeto.principal) await m.ler(p.projeto.principal)
  await m.dizer(`Neste exemplo eu sigo um roteiro, e “${curto(texto, 60)}” não está nele. No Vitral de verdade o agente tentaria.\n\nO que dá para pedir aqui:\n\n${lista([...falta(p).filter((r) => pode(p, r)).slice(0, 3).map((r) => r.pedido), ...(p.projeto.teste ? ['Roda os testes'] : []), ...(p.projeto.principal ? ['Explica como o projeto funciona'] : [])].map((x) => `[${x}](#pedir)`))}`)
}

const ideias = (p: Pasta) => { const f = falta(p).filter((r) => pode(p, r)); return f.length ? `Se quiser, posso começar por isto: [${f[0]!.pedido}](#pedir).` : 'Já fiz tudo o que sei fazer nesta pasta.' }

async function implementar(m: Mao, p: Pasta, ids: string[]) {
  const por = (id: string) => p.projeto.recursos.find((r) => r.id === id)!
  // O que o pedido precisa vem antes dele: sem o cupom não há mínimo nem teto.
  const comAntes = await m.nota(() => ids.flatMap((id) => { const d = por(id).depende; return d && !ids.includes(d) && !feito(p, por(d)) ? [d, id] : [id] }))
  const todos = comAntes.map(por)
  const prontos = await m.nota(() => todos.filter((r) => feito(p, r)).map((r) => r.id))
  const alvos = todos.filter((r) => !prontos.includes(r.id))
  if (!alvos.length) {
    const r = todos[0]!
    for (const a of r.ler.slice(0, 1)) await m.ler(a)
    await m.dizer(`Isso já está feito nesta pasta. ${r.pronto.replace(/:$/, '.')}`)
    return
  }
  const some = await m.nota(() => sumiu(p) ?? '')
  if (some && !alvos.some((r) => r.mudancas.some((x) => x.arquivo === some))) { await m.dizer(`Falta o \`${some}\`, que foi apagado, e esta mudança depende dele. Peça “desfaz” para trazer de volta.`); return }
  for (const a of [...new Set(alvos.flatMap((r) => r.ler))]) await m.ler(a)
  for (const r of alvos) if (r.buscar) await m.buscar(r.buscar)
  await m.pensar(1100, alvos.map((r) => r.achei.replaceAll('`', '')).join(' '))
  if (await m.nota(() => m.chat.modo === 'planejar')) {
    const r = await m.plano(alvos.flatMap((x) => x.plano))
    if (!r.sim) { await m.dizer('Certo, fica só o plano. Não mexi em nenhum arquivo.'); return }
    await m.nota(() => { if (m.chat.modo === 'planejar') m.chat.modo = 'edicoes' as Modo; return 0 })
  }
  const mexidos = new Map<string, string>()
  for (const r of alvos) {
    for (const { arquivo, texto } of await m.nota(() => mudancasDe(p, r))) {
      const ok = await m.mudar(arquivo, texto)
      if (!ok.sim) {
        await m.dizer(`Certo, deixei o \`${arquivo}\` como estava${mexidos.size ? ` e parei aqui. O que já mudou: ${[...mexidos.keys()].map((a) => `\`${a}\``).join(', ')}. Para voltar, peça “desfaz”` : ''}. Se preferir outro caminho, me diga qual.`)
        return
      }
      mexidos.set(arquivo, texto)
    }
  }
  const rodou = p.projeto.teste ? await rodarTestes(m, p) : null
  const inteira = alvos.length === 1 && rodou ? alvos[0]!.resposta : undefined
  if (inteira) { await m.dizer(inteira); return }
  const mostra = alvos.length === 1 ? alvos[0]!.mostra : undefined, f = mostra ? funcao(p, mostra) : null
  const pronto = alvos.map((r) => r.pronto).join('\n\n')
  await m.dizer(`${f ? pronto : pronto.replace(/:$/, '.')}${f ? `\n\n${bloco(f.codigo, f.arquivo)}` : ''}\n\n${p.projeto.teste ? (rodou ?? 'Não rodei os testes, como você pediu. As mudanças estão nos arquivos.') : `Mexi em ${[...mexidos.keys()].map((a) => `\`${a}\``).join(' e ')}.`}`)
}

async function rodarTestes(m: Mao, p: Pasta): Promise<string | null> {
  if (!(p.projeto.teste!.arquivo in p.arquivos)) {
    await m.buscar('def test_')
    return `Não há testes nesta pasta agora. Eles vêm junto com o próximo pedido. ${ideias(p)}`
  }
  const some = await m.nota(() => sumiu(p) ?? '')
  const t = p.projeto.teste!, r = await m.rodar(t.comando, 'Roda os testes desta pasta', 1300, () => (some ? `Erro: arquivo não encontrado: ${some}` : testes(p).saida))
  if (some && r.sim) return `Os testes não rodam sem o \`${some}\`, que foi apagado. Peça “desfaz” para trazer de volta.`
  return r.sim ? `**${plural(testes(p).n, 'teste passou', 'testes passaram')}**, nenhum falhou.` : null
}

async function explicar(m: Mao, p: Pasta) {
  await m.listar()
  if (p.projeto.principal) await m.ler(p.projeto.principal)
  const feitos = p.projeto.recursos.filter((r) => feito(p, r))
  await m.dizer(p.projeto.linguagem === 'vazio' ? `A pasta tem ${plural(Object.keys(p.arquivos).length, 'arquivo', 'arquivos')}${Object.keys(p.arquivos).length ? `: ${Object.keys(p.arquivos).map((a) => `\`${a}\``).join(', ')}` : ''}. ${ideias(p)}`
    : `${p.projeto.sobre}${feitos.length ? `\n\nJá entrou depois:\n\n${lista(feitos.map((r) => r.pedido))}` : ''}`)
}

/** O que a pessoa chama de um jeito e o código de outro. */
const SINONIMOS: Record<string, string> = { preco: 'preco', total: 'def total', desconto: 'desconto', cupom: 'cupom', botao: 'button', erro: 'CupomInvalido', frete: 'frete', aviso: 'aviso', imagem: 'img', foto: 'img', login: 'entrar' }
const VAGAS = /^(regra|parte|funcao|codigo|arquivo|coisa|lugar|trecho|para|como|esse|essa|isso|pelo|pela|fica)$/
async function achar(m: Mao, termo: string) {
  const palavras = termo.split(/\s+/).filter((x) => x.length > 3 && !VAGAS.test(limpo(x))).sort((a, b) => b.length - a.length)
  let achados: ReturnType<typeof procurar> = []
  const tentar = [...new Set([palavras.length || /\s/.test(termo) ? '' : termo, termo.includes(' ') && palavras.length > 1 ? termo : '', ...palavras, ...palavras.map((x) => limpo(x)), ...palavras.map((x) => SINONIMOS[limpo(x)] ?? '')])].filter(Boolean)
  for (const x of tentar.length ? tentar.slice(0, 4) : [termo]) { achados = await m.buscar(x); if (achados.length) break }
  const arquivos = [...new Set(achados.map((a) => a.arquivo))]
  await m.dizer(achados.length
    ? `Achei ${plural(achados.length, 'ocorrência', 'ocorrências')} em ${plural(arquivos.length, 'arquivo', 'arquivos')}:\n\n${lista(achados.slice(0, 6).map((a) => `\`${a.arquivo}:${a.linha}\` com \`${curto(a.texto, 52).replaceAll('`', '')}\``))}${achados.length > 6 ? `\n\nE mais ${achados.length - 6}.` : ''}`
    : `Procurei em todos os arquivos e não achei “${curto(termo, 40)}”.`)
}

async function trocar(m: Mao, p: Pasta, de: string, para: string) {
  await m.buscar(de)
  const { novos, existia } = await m.nota(() => ({ novos: trocarNome(p, de, para), existia: Object.values(p.arquivos).some((x) => temPalavra(x, para)) }))
  if (existia) await m.dizer(`Já existe \`${para}\` nesta pasta. Vou trocar assim mesmo, mas confira se os dois não viraram um só.`)
  const feitos: string[] = []
  for (const { arquivo, texto } of novos) {
    if (!(await m.mudar(arquivo, texto)).sim) { await m.dizer(`Certo, parei no \`${arquivo}\`.${feitos.length ? ' Os anteriores já tinham mudado: peça “desfaz” para voltar.' : ''}`); return }
    feitos.push(arquivo)
  }
  await m.nota(() => { anotarTroca(p, de, para, existia); return 0 })
  const r = p.projeto.teste ? await rodarTestes(m, p) : null
  await m.dizer(`Troquei \`${de}\` por \`${para}\` em ${plural(feitos.length, 'arquivo', 'arquivos')}.${r ? ` ${r}` : ''}`)
}

async function limpar(m: Mao, p: Pasta, texto: string) {
  const alvo = Object.keys(p.arquivos).find((a) => texto.includes(a) || texto.includes(a.split('/').pop()!)) ?? (p.lixo ? p.projeto.lixo : undefined)
  if (!alvo) { await m.listar(); await m.dizer('Não achei nada para apagar: não sobrou pasta gerada, e o resto é código.'); return }
  const gerada = alvo === p.projeto.lixo
  const r = await m.rodar(`rm -rf ${alvo}`, gerada ? 'Apaga uma pasta gerada, que volta sozinha quando precisar' : 'Apaga um arquivo do projeto', 420, () => '(sem saída)')
  if (!r.sim) { await m.dizer(`Não apaguei nada. O \`${alvo}\` continua lá.`); return }
  if (gerada) { await m.nota(() => { p.lixo = false; return 0 }); await m.dizer(`Apaguei a pasta \`${alvo}\`. Ela é gerada, não faz parte do código.`) }
  else { await m.apagar(alvo); await m.dizer(`Apaguei o \`${alvo}\`. Se foi engano, peça “desfaz”.`) }
}

async function desfazer(m: Mao, p: Pasta) {
  // Volta o último pedido inteiro: desfazer um arquivo de cada vez deixaria a pasta quebrada no meio.
  const i = await m.nota(() => p.passos.findIndex((x) => x.lote === p.passos.at(-1)!.lote))
  if (i < 0) { await m.dizer('Não há mudança minha para desfazer nesta pasta.'); return }
  const { alvo, trocas, nomes } = await m.nota(() => {
    const { arquivos: alvo, trocas } = p.passos[i]!
    return { alvo, trocas, nomes: [...new Set([...Object.keys(alvo), ...Object.keys(p.arquivos)])].filter((n) => alvo[n] !== p.arquivos[n]).sort() }
  })
  for (const n of nomes) {
    const de = alvo[n]
    const r = de === undefined ? await m.rodar(`rm ${n}`, 'Apaga o arquivo que eu tinha criado', 300, () => '(sem saída)') : await m.mudar(n, de)
    if (!r.sim) { await m.dizer(`Certo, parei no \`${n}\`. O que já voltou, voltou.`); return }
    if (de === undefined) await m.apagar(n)
  }
  await m.nota(() => { p.passos.length = i; p.trocas = [...trocas]; return 0 })
  await m.dizer(`Desfiz o último pedido: ${nomes.map((n) => `\`${n}\``).join(', ')} ${nomes.length > 1 ? 'voltaram' : 'voltou'} ao que ${nomes.length > 1 ? 'eram' : 'era'}.${await m.nota(() => p.passos.length) ? ' Peça de novo para voltar mais um.' : ''}`)
}

const CORES: Record<string, [string, string?]> = { azul: ['#dbeafe'], verde: ['#dcfce7'], rosa: ['#fce7f3'], amarel: ['#fef9c3'], vermelh: ['#fee2e2'], rox: ['#ede9fe'], laranja: ['#ffedd5'], cinza: ['#e5e7eb'], branc: ['#ffffff'], pret: ['#111827', '#f9fafb'], escur: ['#111827', '#f9fafb'] }
async function pintar(m: Mao, p: Pasta, cor: string) {
  await m.ler('estilo.css')
  // Num código de cor escuro a letra também clareia.
  const escura = cor[0] === '#' && [...(cor.length === 4 ? cor.slice(1).replace(/./g, '$&$&') : cor.slice(1)).matchAll(/../g)].reduce((a, x, i) => a + parseInt(x[0], 16) * [0.3, 0.59, 0.11][i]!, 0) < 128
  const [fundo, letra]: [string, string?] = cor[0] === '#' ? (escura ? [cor, '#f9fafb'] : [cor]) : CORES[cor]!
  const novo = await m.nota(() => p.arquivos['estilo.css']!.replace(/body \{\n([\s\S]*?)\}/, (_, miolo: string) => `body {\n${miolo.replace(/^ {2}(background|color): .*\n/gm, '')}  background: ${fundo};\n${letra ? `  color: ${letra};\n` : ''}}`))
  if (novo === p.arquivos['estilo.css']) { await m.dizer(`O fundo já é \`${fundo}\`.`); return }
  const r = await m.mudar('estilo.css', novo)
  await m.dizer(!r.sim ? 'Certo, a cor fica como estava.' : letra ? `O fundo ficou \`${fundo}\` e a letra, clara, para continuar legível.` : `O fundo ficou \`${fundo}\`, claro, para a letra escura continuar legível.${cor[0] === '#' ? '' : ' Se quiser outro tom, me diga o código da cor.'}`)
}

async function mostrarMudancas(m: Mao, p: Pasta) {
  await m.rodar('git diff --stat', 'Resume o que mudou desde o último commit', 260, () => stat(mudou(p)), true)
  const l = mudou(p)
  await m.dizer(l.length ? `Desde o último commit mudaram ${plural(l.length, 'arquivo', 'arquivos')}:\n\n${lista(l.map((x) => `\`${x.arquivo}\`${x.novo ? ' (novo)' : ''}: ${conta(x)}`))}` : 'Nada mudou desde o último commit.')
}

async function commitar(m: Mao, p: Pasta) {
  const l = await m.nota(() => mudou(p))
  if (!l.length) { await m.rodar('git status --short', 'Vê o que há para gravar', 220, () => '(sem saída)', true); await m.dizer('Não há nada para gravar: a pasta está igual ao último commit.'); return }
  await m.rodar('git diff --stat', 'Resume o que mudou desde o último commit', 260, () => stat(mudou(p)), true)
  const feitos = p.projeto.recursos.filter((r) => feito(p, r) && !r.feito(p.commit))
  const msg = feitos.length ? feitos.map((r) => r.id).join(', ') : l.map((x) => x.arquivo).join(', ')
  const r = await m.rodar(`git add -A && git commit -m "${curto(msg, 48)}"`, 'Grava as mudanças num commit', 520, () => `[main ${Math.abs([...msg].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(16).padStart(7, '0').slice(0, 7)}] ${curto(msg, 48)}\n${stat(l).split('\n').pop()}`)
  if (r.sim) await m.nota(() => { p.commit = { ...p.arquivos }; p.passos = []; return 0 })
  await m.dizer(r.sim ? `Commit feito com ${plural(l.length, 'arquivo', 'arquivos')}. Não enviei para lugar nenhum.` : 'Certo, sem commit. As mudanças continuam nos arquivos.')
}

async function revisar(m: Mao, p: Pasta) {
  await m.rodar('git diff --stat', 'Resume o que mudou desde o último commit', 260, () => stat(mudou(p)), true)
  const l = await m.nota(() => mudou(p))
  if (!l.length) { await m.dizer('Não há mudança para revisar: a pasta está igual ao último commit.'); return }
  for (const x of l.filter((x) => !x.apagado).slice(0, 4)) await m.ler(x.arquivo)
  const mexeuNoCodigo = l.some((x) => /\.(js|ts|py)$/.test(x.arquivo) && x.arquivo !== p.projeto.teste?.arquivo), semTeste = p.projeto.teste && mexeuNoCodigo && !l.some((x) => x.arquivo === p.projeto.teste!.arquivo)
  await m.dizer(`Li ${plural(l.length, 'arquivo mudado', 'arquivos mudados')}, ${conta({ entram: l.reduce((a, x) => a + x.entram, 0), saem: l.reduce((a, x) => a + x.saem, 0) })} no total.\n\n${semTeste ? '**Falta teste:** o código mudou e o arquivo de testes não.' : `${mexeuNoCodigo && p.projeto.teste ? 'A mudança no código veio com teste junto. ' : ''}Não achei nada que impeça o commit.`}`)
}

async function readme(m: Mao, p: Pasta) {
  if (!('README.md' in p.arquivos)) { await m.dizer(`Esta pasta não tem README. ${ideias(p)}`); return }
  await m.ler('README.md')
  const novos = await m.nota(() => p.projeto.recursos.filter((r) => feito(p, r) && !p.arquivos['README.md']!.includes(r.pedido)).map((r) => r.pedido))
  if (!novos.length) { await m.dizer('O README está em dia com o código. Não mudei nada.'); return }
  const atual = p.arquivos['README.md']!.trimEnd(), texto = await m.nota(() => `${atual}\n${atual.includes('## Já pedido') ? '' : '\n## Já pedido\n\n'}${lista(novos)}\n`)
  const r = await m.mudar('README.md', texto)
  await m.dizer(r.sim ? 'Pus no README o que entrou desde que ele foi escrito.' : 'Certo, o README fica como está.')
}

async function criar(m: Mao, nome: string, texto: string) {
  const titulo = nome.replace(/\.\w+$/, ''), sobre = texto.match(/(?:com|dizendo|escrito)\s+["'`“]?(.{4,120}?)["'`”]?[.!]?$/i)?.[1] ?? 'Escreva aqui.'
  const corpo = ({
    md: `# ${titulo}\n\n${sobre}\n`, txt: `${sobre}\n`, js: `// ${sobre}\nexport {}\n`, ts: `// ${sobre}\nexport {}\n`, py: `"""${sobre}"""\n`,
    css: `/* ${sobre} */\n`, json: '{}\n', html: `<!doctype html>\n<html lang="pt-BR">\n<meta charset="utf-8">\n<title>${titulo}</title>\n<p>${sobre}</p>\n</html>\n`,
  } as Record<string, string>)[nome.split('.').pop()!] ?? '\n'
  const r = await m.mudar(nome, corpo)
  await m.dizer(r.sim ? `Criei o \`${nome}\`. Ele começa quase vazio: me diga o que vai nele, ou abra em **Arquivos**, no painel da direita.` : `Certo, não criei o \`${nome}\`.`)
}
