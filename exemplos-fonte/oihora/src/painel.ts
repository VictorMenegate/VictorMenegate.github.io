import { type Bloqueio, doDia, type Marcacao } from './agenda.ts'
import { circulo, traco } from './caneta.ts'
import { type Estado, ocupados, proximoMarco, recusaParaOProfissional } from './conversa.ts'
import { comArtigo, deQuem, NEGOCIOS, pausaDoDia, precoFalado, reguaDoNegocio, servicoDe, turnoDoDia } from './negocios.ts'
import { conflito, diaCheio, fimDe, minutosLivres, type Recusa, trechosLivres } from './regras.ts'
import { dataDoDia, dataLonga, type Dia, diaDaSemana, diaDe, diaFalado, duracaoFalada, feriado, horaDoRelogio, horaFalada, type Instante, instante, maiuscula, minutoDe, nomeDaSemana, semanaCurta } from './tempo.ts'
import { $, $$, botao, cria } from './util.ts'

export type Acoes = {
  encaixar: (p: { quem: string; servico: string; inicio: Instante }) => Recusa | undefined
  bloquear: (p: { inicio: Instante; duracao: number }) => Recusa | undefined
  desbloquear: (id: string) => void
  cancelar: (id: string) => void
  responder: (id: string, texto: string) => void
  focar: (dia: Dia) => void
}
type Selecao =
  | { modo: 'encaixar' | 'bloquear'; inicio: Instante; duracao: number; servico: string; quem: string; erro: string }
  | { modo: 'ver'; id: string }
  | null

const semana = $('.dias'), linhas = $('.linhas'), lateral = $('.lateral'), resumo = $('.resumo')
const largo = matchMedia('(min-width: 860px)')
const VISITAS = ['Sônia', 'Beto', 'Cida', 'Paulo', 'Lúcia']

let acoes: Acoes
let estado: Estado
let selecao: Selecao = null
let vistos = new Set<string>()
let ultimo: { negocio: string; dia: Dia } | null = null
let chaveLateral = ''
let visita = 0

export function ligarPainel(a: Acoes) {
  acoes = a
  for (const b of $$<HTMLButtonElement>('.seta')) b.addEventListener('click', () => acoes.focar(estado.foco + Number(b.dataset.passo)))
  let antes = ''
  new ResizeObserver(() => {
    const agora = `${linhas.clientWidth}x${largo.matches ? linhas.clientHeight : 0}`
    if (agora !== antes && estado && linhas.clientWidth) { antes = agora; desenharDia(false) }
  }).observe(linhas)
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && selecao) seleciona(null) })
}

const neg = () => NEGOCIOS[estado.negocio]
const classeDe = (o: Marcacao | Bloqueio) => ('motivo' in o ? 'bloqueio' : o.origem === 'voce' ? 'voce' : 'outro')

const existe = (id: string) => [...estado.marcacoes, ...estado.bloqueios].some((o) => o.id === id)

function seleciona(s: Selecao) {
  selecao = s?.modo === 'ver' && !existe(s.id) ? null : s
  desenharLateral()
  desenharDia(false)
  if (s) $<HTMLElement>('.ficha h4', lateral)?.focus({ preventScroll: true })
}

export function desenharPainel(e: Estado) {
  const trocouNegocio = estado?.negocio !== e.negocio
  estado = e
  if (trocouNegocio) { selecao = null; vistos = new Set([...e.marcacoes, ...e.bloqueios].map((o) => o.id)) }
  if (selecao?.modo === 'ver' && !existe(selecao.id)) selecao = null
  desenharTopo()
  desenharSemana()
  desenharResumo()
  desenharDia(true)
  desenharLateral()
  vistos = new Set([...e.marcacoes, ...e.bloqueios].map((o) => o.id))
}

function desenharTopo() {
  const n = neg(), hoje = diaDe(estado.agora), marco = proximoMarco(estado)
  $('.semana .legenda').textContent = `O que ${comArtigo(n)} vê`
  $('.semana .titulo').textContent = `Agenda ${deQuem(n)}`
  mostrarRelogio(estado.agora)
  const v = $<HTMLButtonElement>('.vespera')
  v.disabled = !marco
  v.textContent = marco ? NOME_DO_MARCO[marco.tipo] : 'Marque para ver o lembrete'
  v.title = marco ? `${maiuscula(diaFalado(diaDe(marco.em), hoje))}, às ${horaFalada(minutoDe(marco.em))}` : 'O lembrete sai na véspera do horário marcado'
}
export const NOME_DO_MARCO = { vespera: 'Avançar para a véspera', 'no-dia': 'Avançar até o lembrete', fim: 'Ir para depois do horário' }

export function mostrarRelogio(agora: Instante) {
  const t = $<HTMLTimeElement>('.relogio time')
  t.textContent = horaDoRelogio(minutoDe(agora))
  $('.relogio-dia').textContent = dataLonga(diaDe(agora))
}

/** Uma hora vira um tracinho; o que está tomado é grifado por cima, na proporção dos minutos. */
function tracinho(hora: number, dia: Dia, tomados: readonly (Marcacao | Bloqueio)[]) {
  const n = neg(), turno = turnoDoDia(n, dia), pausa = pausaDoDia(n, dia), el = cria('span', 'hora')
  const poe = (de: number, ate: number, classe: string) => {
    const a = Math.max(de, hora), b = Math.min(ate, hora + 60)
    if (b <= a) return
    const i = cria('i', classe)
    i.style.setProperty('--a', String((a - hora) / 60))
    i.style.setProperty('--b', String((b - hora) / 60))
    el.append(i)
  }
  if (turno) {
    if (pausa) { poe(turno.abre, pausa.de, 'vago'); poe(pausa.ate, turno.fecha, 'vago') } else poe(turno.abre, turno.fecha, 'vago')
  }
  for (const o of tomados) {
    const de = minutoDe(o.inicio)
    poe(de, de + o.duracao, `${classeDe(o)}${fimDe(o) <= estado.agora ? ' passou' : ''}${vistos.has(o.id) ? '' : ' novo'}`)
  }
  return el
}
const horasDaRegua = () => { const r = reguaDoNegocio(neg()), h: number[] = []; for (let m = Math.floor(r.abre / 60) * 60; m < r.fecha; m += 60) h.push(m); return h }
const segundaDe = (dia: Dia) => dia - ((diaDaSemana(dia) + 6) % 7)
const tomadosNo = (dia: Dia) => [...doDia(estado.marcacoes, dia), ...doDia(estado.bloqueios, dia)]

function desenharSemana() {
  const n = neg(), hoje = diaDe(estado.agora), seg = segundaDe(estado.foco), horas = horasDaRegua(), menor = Math.min(...n.servicos.map((s) => s.minutos))
  semana.replaceChildren()
  const regua = cria('div', 'regua')
  regua.setAttribute('aria-hidden', 'true')
  for (const h of horas) regua.append(cria('span', '', (h / 60) % 2 === (horas[0]! / 60) % 2 ? `${h / 60}h` : ''))
  semana.append(regua)
  for (let d = seg; d < seg + 7; d++) {
    const turno = turnoDoDia(n, d), gente = doDia(estado.marcacoes, d), b = botao(`dia${turno || gente.length ? '' : ' fechado'}${d === hoje ? ' hoje' : ''}${d < hoje ? ' foi' : ''}`, '', () => acoes.focar(d))
    if (d === estado.foco) b.setAttribute('aria-current', 'date')
    const topo = cria('span', 'dia-nome')
    topo.append(cria('span', '', d === hoje ? 'hoje' : semanaCurta(d)), cria('b', '', String(dataDoDia(d).dia)))
    const grade = cria('span', 'grade')
    grade.setAttribute('aria-hidden', 'true')
    for (const h of horas) grade.append(tracinho(h, d, tomadosNo(d)))
    const lotado = d >= hoje && diaCheio(n, ocupados(estado), estado.agora, d, menor) && turno
    const conta = feriado(d) ? 'feriado' : !turno && !gente.length ? 'fechado' : lotado && d > hoje ? 'lotado' : `${gente.length}`
    b.append(topo, grade, cria('span', 'conta', conta))
    b.setAttribute('aria-label', `${maiuscula(dataLonga(d))}: ${conta === 'fechado' || conta === 'feriado' ? conta : `${gente.length} ${gente.length === 1 ? 'marcado' : 'marcados'}${lotado ? ', lotado' : ''}`}`)
    semana.append(b)
  }
}

/** No celular a conversa ocupa a tela, então o dia de que se fala fica numa régua deitada em cima dela. */
function desenharResumo() {
  const d = estado.foco, gente = doDia(estado.marcacoes, d), regua = cria('span', 'regua-deitada')
  for (const h of horasDaRegua()) {
    const t = tracinho(h, d, tomadosNo(d))
    t.dataset.h = String(h / 60)
    regua.append(t)
  }
  for (const o of opcoesDeHora()) if (diaDe(o.inicio) === d) {
    const horas = horasDaRegua(), p = cria('b', 'marcador', String(o.numero))
    p.style.left = `${((minutoDe(o.inicio) - horas[0]!) / (horas.length * 60)) * 100}%`
    regua.append(p)
  }
  const texto = cria('span', 'resumo-texto')
  texto.append(cria('b', '', maiuscula(diaFalado(d, diaDe(estado.agora)))), document.createTextNode(` na agenda ${deQuem(neg())}: ${gente.length} ${gente.length === 1 ? 'marcado' : 'marcados'}`))
  resumo.replaceChildren(texto, regua)
}

/** As opções de horário que estão na conversa agora aparecem na agenda com o mesmo número. */
function opcoesDeHora(): { numero: number; inicio: Instante; duracao: number }[] {
  const n = neg(), r: { numero: number; inicio: Instante; duracao: number }[] = []
  estado.pendente?.opcoes.forEach((o, i) => {
    const a = o.acao, servico = a.t === 'vaga' ? a.servico : estado.rascunho.servico
    if ((a.t !== 'hora' && a.t !== 'marcar' && a.t !== 'vaga') || !servico) return
    const duracao = servicoDe(n, servico).minutos
    if (!conflito(ocupados(estado), a.inicio, duracao, estado.rascunho.remarca ?? undefined)) r.push({ numero: i + 1, inicio: a.inicio, duracao })
  })
  return r
}
export function acenderOpcao(numero: number | null) {
  for (const el of $$('.proposta', linhas)) el.classList.toggle('acesa', el.dataset.numero === String(numero))
}

/** O corte escolhido para cada dia fica guardado: a folha não pode mudar de lugar a cada mensagem. */
const cortes = new Map<string, number>()

/**
 * Divide o dia em duas colunas do tamanho mais parecido possível, numa hora cheia que não parta a pausa nem
 * alguém no meio. Um encaixe fora de hora estica a régua.
 */
function colunasDoDia(dia: Dia, quantas: number): { de: number; ate: number }[] {
  const n = neg(), turno = turnoDoDia(n, dia), pausa = pausaDoDia(n, dia)
  const tomados: { inicio: Instante; duracao: number }[] = [...tomadosNo(dia), ...opcoesDeHora().filter((o) => diaDe(o.inicio) === dia)]
  if (selecao && selecao.modo !== 'ver' && diaDe(selecao.inicio) === dia) tomados.push(selecao)
  if (!turno && !tomados.length) return []
  const de = Math.floor(Math.min(turno?.abre ?? 1440, ...tomados.map((o) => minutoDe(o.inicio))) / 60) * 60
  const ate = Math.ceil(Math.max(turno?.fecha ?? 0, ...tomados.map((o) => minutoDe(o.inicio) + o.duracao)) / 60) * 60
  if (quantas === 1 || ate - de < 180) return [{ de, ate }]
  const parte = (h: number) => tomados.filter((o) => minutoDe(o.inicio) < h && minutoDe(o.inicio) + o.duracao > h).length
  const chave = `${estado.negocio}:${dia}`
  let corte = cortes.get(chave), nota = Infinity
  if (corte === undefined || corte <= de || corte >= ate || parte(corte)) for (let h = de + 60; h < ate; h += 60) {
    const x = Math.max(h - de, ate - h) + (pausa && h > pausa.de && h < pausa.ate ? 999 : 0) + parte(h) * 130
    if (x < nota) { nota = x; corte = h }
  }
  cortes.set(chave, corte!)
  return [{ de, ate: corte! }, { de: corte!, ate }]
}

function desenharDia(animar: boolean) {
  const n = neg(), dia = estado.foco, hoje = diaDe(estado.agora), turno = turnoDoDia(n, dia), tomados = tomadosNo(dia), gente = tomados.filter((o) => !('motivo' in o))
  const mudou = !ultimo || ultimo.dia !== dia || ultimo.negocio !== estado.negocio, sentido = ultimo && ultimo.dia > dia ? 'volta' : 'vai'
  ultimo = { negocio: estado.negocio, dia }

  $('.folha-dia h3').textContent = maiuscula(dataLonga(dia))
  const livre = minutosLivres(trechosLivres(n, tomados, estado.agora, dia))
  const contas = `${gente.length} ${gente.length === 1 ? 'marcado' : 'marcados'}, ${livre ? `${duracaoFalada(livre)} ${livre === 60 ? 'livre' : 'livres'}` : 'sem folga'}`
  $('.folha-dia p').replaceChildren(cria('span', 'quando', dia === hoje ? 'Hoje, ' : dia === hoje + 1 ? 'Amanhã, ' : ''), dia < hoje ? 'Já passou' : feriado(dia) ? `Feriado: ${feriado(dia)}` : !turno ? 'Fechado' : contas)
  $<HTMLButtonElement>('.seta[data-passo="-1"]').disabled = dia <= segundaDe(hoje) && dia <= hoje

  const saindo = mudou ? [] : $$('.bloco', linhas).filter((b) => !b.classList.contains('sai') && !tomados.some((o) => o.id === b.dataset.id))
  const duas = linhas.clientWidth >= 460, colunas = colunasDoDia(dia, duas ? 2 : 1)
  const rolagem = linhas.scrollTop
  linhas.replaceChildren()
  linhas.classList.toggle('duas', colunas.length === 2)
  if (!colunas.length) {
    const v = cria('div', 'vazio')
    v.append(cria('p', '', feriado(dia) ? `${feriado(dia)}. ${maiuscula(comArtigo(n))} não atende.` : `${maiuscula(comArtigo(n))} não atende neste dia.`), cria('p', '', 'Quem pedir este dia na conversa recebe os próximos com vaga.'))
    linhas.append(v)
    return
  }
  const maior = Math.max(...colunas.map((c) => c.ate - c.de)) / 60
  const porHora = largo.matches ? Math.min(104, Math.max(54, (linhas.clientHeight - 26) / maior)) : 78
  for (const c of colunas) linhas.append(desenharColuna(c, porHora, tomados, animar && !mudou))
  for (const b of saindo) {
    b.classList.add('sai')
    linhas.querySelector(`.coluna[data-de="${b.parentElement?.dataset.de}"]`)?.append(b)
    setTimeout(() => b.remove(), 620)
  }
  if (mudou) { linhas.classList.remove('vai', 'volta'); void linhas.offsetWidth; linhas.classList.add(sentido); linhas.scrollTop = 0 } else linhas.scrollTop = rolagem
  // Bloco novo num dia que acabou de virar: a folha chega primeiro e a caneta passa depois.
  if (mudou && animar) for (const b of $$('.bloco', linhas)) if (!vistos.has(b.dataset.id!)) b.classList.add('novo', 'depois')
}

function desenharColuna(c: { de: number; ate: number }, porHora: number, tomados: (Marcacao | Bloqueio)[], animar: boolean) {
  const n = neg(), dia = estado.foco, turno = turnoDoDia(n, dia), pausa = pausaDoDia(n, dia), col = cria('div', 'coluna')
  col.dataset.de = String(c.de)
  const y = (m: number) => ((m - c.de) / 60) * porHora, largura = Math.max(80, (linhas.clientWidth - 8 - (linhas.classList.contains('duas') ? 26 : 0)) / (linhas.classList.contains('duas') ? 2 : 1) - 44)
  col.style.height = `${y(c.ate) + 12}px`
  for (let m = c.de; m <= c.ate; m += 60) {
    const l = cria('span', 'linha-hora')
    l.style.top = `${y(m)}px`
    l.append(cria('span', '', `${m / 60}h`))
    col.append(l)
  }
  const area = (de: number, ate: number, classe: string, texto = '') => {
    const a = Math.max(de, c.de), b = Math.min(ate, c.ate)
    if (b <= a) return
    const el = cria('div', classe, texto)
    el.style.top = `${y(a)}px`
    el.style.height = `${y(b) - y(a)}px`
    col.append(el)
    return el
  }
  if (turno) { area(c.de, turno.abre, 'fora'); area(turno.fecha, c.ate, 'fora') } else area(c.de, c.ate, 'fora')
  if (pausa) area(pausa.de, pausa.ate, 'pausa-do-dia', maiuscula(pausa.nome))

  for (const o of opcoesDeHora()) if (diaDe(o.inicio) === dia) {
    const m = minutoDe(o.inicio), el = m >= c.de && m < c.ate && area(m, m + o.duracao, 'proposta')
    if (!el) continue
    el.dataset.numero = String(o.numero)
    el.append(cria('b', '', String(o.numero)), cria('span', '', horaFalada(m)))
  }

  for (const o of tomados) {
    const m = minutoDe(o.inicio)
    if (m + o.duracao <= c.de || m >= c.ate) continue
    const altura = y(Math.min(c.ate, m + o.duracao)) - y(Math.max(c.de, m)), b = botao(`bloco ${classeDe(o)}`, '', () => seleciona(selecao?.modo === 'ver' && selecao.id === o.id ? null : { modo: 'ver', id: o.id }))
    b.dataset.id = o.id
    b.style.top = `${y(Math.max(c.de, m)) + 1}px`
    b.style.height = `${altura - 2}px`
    b.style.setProperty('--passadas', String(Math.max(1, Math.round(altura / 27))))
    if (altura < 44) b.classList.add('baixo')
    if (altura < 24) b.classList.add('fino')
    if (fimDe(o) <= estado.agora) b.classList.add('passou')
    if (selecao?.modo === 'ver' && selecao.id === o.id) b.classList.add('escolhido')
    if (animar && !vistos.has(o.id)) b.classList.add('novo')
    const das = `${horaFalada(m)} às ${horaFalada(m + o.duracao)}`
    if ('motivo' in o) {
      b.append(cria('strong', '', o.motivo), cria('span', '', das))
      b.setAttribute('aria-label', `Bloqueado, ${o.motivo}, das ${das}`)
    } else {
      const s = servicoDe(n, o.servico), quem = cria('strong', '', o.quem)
      b.innerHTML = traco(largura, altura - 2, o.id)
      if (o.origem === 'voce') { quem.innerHTML = `Você${circulo}` }
      b.append(quem, cria('span', '', altura < 44 ? `${horaFalada(m)}, ${s.nome.toLowerCase()}` : `${s.nome}, ${das}`))
      if (o.confirmado) { const ok = cria('span', 'ok'); ok.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'; b.append(ok) }
      b.setAttribute('aria-label', `${o.quem}, ${s.nome}, das ${das}${o.confirmado ? ', confirmado' : ''}`)
    }
    col.append(b)
  }

  if (selecao && selecao.modo !== 'ver' && diaDe(selecao.inicio) === dia) {
    const m = minutoDe(selecao.inicio), el = area(m, m + selecao.duracao, 'escolha')
    if (el) { el.append(cria('span', '', `${horaFalada(m)} às ${horaFalada(m + selecao.duracao)}`)); if (selecao.erro) el.classList.add('nao-cabe') }
  }
  const agora = minutoDe(estado.agora)
  if (dia === diaDe(estado.agora) && agora >= c.de && agora <= c.ate) {
    const l = cria('span', 'agora')
    l.style.top = `${y(agora)}px`
    l.append(cria('span', '', horaDoRelogio(agora)))
    col.append(l)
  }
  ligarSelecao(col, c, porHora)
  return col
}

/** Soltar o arrasto redesenha a coluna, e o clique que o navegador manda em seguida cai na nova: este é o jeito de ignorá-lo. */
let puxouEm = -Infinity
/** Apertar em cima de alguém e soltar fora não é pedir encaixe. */
let apertouVazio = true
const passoDoToque = () => Math.min(15, neg().passo)

/** Clique num vazio abre o encaixe naquela hora; arrastar com o mouse escolhe o trecho para bloquear. */
function ligarSelecao(col: HTMLElement, c: { de: number; ate: number }, porHora: number) {
  const passo = passoDoToque(), tomados = tomadosNo(estado.foco)
  /** Cola no fim de quem está logo acima: tocar no vão das 15h20 não pode começar às 15h10. */
  const minuto = (ev: PointerEvent | MouseEvent) => {
    const m = c.de + ((ev.clientY - col.getBoundingClientRect().top) / porHora) * 60, redondo = Math.min(c.ate - passo, Math.max(c.de, Math.floor(m / passo) * passo))
    const dono = tomados.find((o) => conflito([o], instante(estado.foco, redondo), passo))
    return dono && minutoDe(fimDe(dono)) <= m + passo ? minutoDe(fimDe(dono)) : redondo
  }
  let de: number | null = null, marca: HTMLElement | null = null
  col.addEventListener('pointerdown', (ev) => {
    apertouVazio = !(ev.target as Element).closest('.bloco')
    if (ev.pointerType !== 'mouse' || ev.button !== 0 || (ev.target as Element).closest('.bloco')) return
    de = minuto(ev)
    try { col.setPointerCapture(ev.pointerId) } catch { /* ponteiro que já soltou */ }
  })
  col.addEventListener('pointermove', (ev) => {
    if (de === null) return
    const m = minuto(ev), a = Math.min(de, m), b = Math.max(de, m) + passo
    if (b - a <= passo && !marca) return
    marca ??= col.appendChild(cria('div', 'escolha puxando'))
    marca.style.top = `${((a - c.de) / 60) * porHora}px`
    marca.style.height = `${((b - a) / 60) * porHora}px`
    marca.replaceChildren(cria('span', '', `${horaFalada(a)} às ${horaFalada(b)}`))
  })
  col.addEventListener('pointerup', (ev) => {
    if (de === null || !marca) { de = null; return }
    const m = minuto(ev), a = Math.min(de, m), b = Math.max(de, m) + passo
    de = null
    marca = null
    puxouEm = ev.timeStamp
    abrirFicha('bloquear', instante(estado.foco, a), b - a)
  })
  col.addEventListener('click', (ev) => {
    if (!apertouVazio || ev.timeStamp - puxouEm < 250 || (ev.target as Element).closest('.bloco')) return
    abrirFicha('encaixar', instante(estado.foco, minuto(ev)))
  })
}

function abrirFicha(modo: 'encaixar' | 'bloquear', inicio?: Instante, duracao?: number) {
  const n = neg(), servico = selecao && selecao.modo !== 'ver' ? selecao.servico : n.servicos[0]!.id
  const dia = Math.max(estado.foco, diaDe(estado.agora)), livre = trechosLivres(n, tomadosNo(dia), estado.agora, dia).find((t) => t.ate - t.de >= 30)
  const quando = inicio ?? (livre ? Math.ceil(livre.de / passoDoToque()) * passoDoToque() : instante(dia, turnoDoDia(n, dia)?.fecha ?? 1080))
  seleciona({ modo, inicio: quando, duracao: duracao ?? (modo === 'encaixar' ? servicoDe(n, servico).minutos : 60), servico, quem: VISITAS[visita % VISITAS.length]!, erro: '' })
}

function desenharLateral() {
  const chave = JSON.stringify([estado.negocio, selecao, estado.perguntas, estado.espera, estado.avisos, estado.foco, selecao?.modo === 'ver' ? estado.marcacoes.find((m) => m.id === (selecao as { id: string }).id) : 0])
  if (chave === chaveLateral) return
  chaveLateral = chave
  const rascunhos = new Map($$<HTMLInputElement>('.pergunta input', lateral).map((i) => [i.dataset.id, i.value]))
  lateral.replaceChildren()
  lateral.classList.toggle('com-ficha', !!selecao)
  if (selecao) {
    const veu = cria('div', 'veu')
    veu.addEventListener('click', () => seleciona(null))
    lateral.append(veu, selecao.modo === 'ver' ? fichaDeQuem(selecao.id) : fichaDeAcao(selecao))
  }
  const acoesEl = cria('div', 'acoes')
  acoesEl.append(botao('cheio', `Encaixar ${neg().cliente}`, () => abrirFicha('encaixar')), botao('', 'Bloquear horário', () => abrirFicha('bloquear')))
  if (!selecao) lateral.append(acoesEl)
  const n = neg()
  for (const p of estado.perguntas) lateral.append(cartaoDaPergunta(p, rascunhos.get(p.id) ?? ''))
  if (estado.espera) {
    const x = estado.espera, d = diaFalado(x.dia, diaDe(estado.agora)), c = cria('div', 'cartao')
    c.append(cria('h4', '', 'Lista de espera'), cria('p', '', `Você quer ${servicoDe(n, x.servico).nome.toLowerCase()} ${d}, que está lotado. Toque em alguém desse dia e cancele: a vaga vai para você.`))
    if (estado.foco !== x.dia) c.append(botao('fino', `Ver ${d}`, () => acoes.focar(x.dia)))
    lateral.append(c)
  }
  const log = cria('div', 'mudancas')
  log.append(cria('h4', '', 'Últimas mudanças'))
  if (estado.avisos.length) {
    const ul = cria('ul')
    for (const a of estado.avisos.slice(0, 4)) { const li = cria('li', a.tom, a.texto); li.prepend(cria('time', '', horaDoRelogio(minutoDe(a.em)))); ul.append(li) }
    log.append(ul)
  } else log.append(cria('p', '', 'O que for marcado na conversa aparece aqui e na agenda.'), cria('p', 'dica', 'Clique num espaço vazio para encaixar alguém, ou arraste para bloquear um trecho.'))
  lateral.append(log)
}

function cartaoDaPergunta(p: { id: string; texto: string }, valor: string) {
  const f = cria('form', 'cartao pergunta'), i = cria('input'), l = cria('label', 'so-leitor', 'Resposta')
  i.id = l.htmlFor = `r-${p.id}`
  i.dataset.id = p.id
  i.placeholder = 'Sua resposta'
  i.maxLength = 140
  i.value = valor
  i.autocomplete = 'off'
  const b = cria('button', 'cheio', 'Enviar')
  const linha = cria('div', 'junto')
  linha.append(l, i, b)
  f.append(cria('h4', '', `Responda como ${neg().profissional}`), cria('p', 'citacao', p.texto), linha)
  f.addEventListener('submit', (ev) => { ev.preventDefault(); if (i.value.trim()) acoes.responder(p.id, i.value); else i.focus() })
  return f
}

function cabecaDaFicha(titulo: string) {
  const f = cria('div', 'ficha cartao'), t = cria('div', 'ficha-topo'), h = cria('h4', '', titulo), x = botao('fechar', '', () => seleciona(null))
  h.tabIndex = -1
  x.setAttribute('aria-label', 'Fechar')
  x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'
  t.append(h, x)
  f.append(t)
  return f
}

function fichaDeQuem(id: string) {
  const n = neg(), hoje = diaDe(estado.agora), b = estado.bloqueios.find((b) => b.id === id), m = estado.marcacoes.find((m) => m.id === id)
  const o = (b ?? m)!, de = minutoDe(o.inicio), f = cabecaDaFicha(b ? b.motivo : m!.quem)
  f.append(cria('p', 'grande', `${maiuscula(diaFalado(diaDe(o.inicio), hoje))}, ${horaFalada(de)} às ${horaFalada(de + o.duracao)}`))
  if (b) { f.append(cria('p', '', 'Trecho bloqueado: ninguém marca aqui pela conversa.'), botao('cheio', 'Liberar', () => acoes.desbloquear(b.id))); return f }
  const s = servicoDe(n, m!.servico)
  f.append(cria('p', '', `${s.nome}, ${duracaoFalada(s.minutos)}, ${precoFalado(s.preco)}`))
  f.append(cria('p', '', m!.origem === 'encaixe' ? 'Encaixe feito na mão.' : m!.confirmado ? 'Presença confirmada.' : m!.origem === 'voce' ? 'Marcado pela conversa.' : 'Ainda não confirmou.'))
  if (m!.inicio > estado.agora) {
    f.append(botao('perigo', 'Cancelar este horário', () => acoes.cancelar(m!.id)))
    if (m!.origem === 'voce') f.append(cria('p', 'dica', 'A pessoa é avisada na conversa e pode escolher outro.'))
  }
  return f
}

function fichaDeAcao(s: Exclude<Selecao, null | { modo: 'ver' }>) {
  const n = neg(), dia = diaDe(s.inicio), f = cabecaDaFicha(`${maiuscula(dia <= diaDe(estado.agora) + 1 ? diaFalado(dia, diaDe(estado.agora)) : nomeDaSemana(dia))}, dia ${dataDoDia(dia).dia}`)
  const muda = (p: Partial<typeof s>) => seleciona({ ...s, erro: '', ...p })
  const abas = cria('div', 'segmento')
  for (const [modo, nome] of [['encaixar', 'Encaixar'], ['bloquear', 'Bloquear']] as const) {
    const b = botao('', nome, () => muda({ modo, duracao: modo === 'encaixar' ? servicoDe(n, s.servico).minutos : 60 }))
    b.setAttribute('aria-pressed', String(s.modo === modo))
    abas.append(b)
  }
  const form = cria('form')
  const hora = cria('select')
  const tempos = new Set([minutoDe(s.inicio)])
  for (let m = 6 * 60; m <= 22 * 60; m += passoDoToque()) tempos.add(m)
  for (const m of [...tempos].sort((a, b) => a - b)) hora.append(new Option(horaFalada(m), String(m), false, m === minutoDe(s.inicio)))
  hora.addEventListener('change', () => muda({ inicio: instante(dia, Number(hora.value)) }))
  const rotulo = (texto: string, el: HTMLElement) => { const l = cria('label', 'campo'); l.append(cria('span', '', texto), el); return l }
  const fichas = (rotuloDoGrupo: string, itens: { nome: string; ligado: boolean; toca: () => void }[]) => {
    const g = cria('div', 'fichinhas')
    g.setAttribute('role', 'group')
    g.setAttribute('aria-label', rotuloDoGrupo)
    for (const i of itens) { const b = botao('', i.nome, i.toca); b.setAttribute('aria-pressed', String(i.ligado)); g.append(b) }
    return g
  }
  const quem = cria('input')
  quem.maxLength = 24
  quem.value = s.quem
  quem.autocomplete = 'off'
  quem.addEventListener('input', () => { s.quem = quem.value })
  if (s.modo === 'encaixar') {
    const dupla = cria('div', 'junto')
    dupla.append(rotulo('Quem', quem), rotulo('Começa', hora))
    form.append(dupla, fichas('Serviço', n.servicos.map((x) => ({ nome: x.nome, ligado: x.id === s.servico, toca: () => muda({ servico: x.id, duracao: x.minutos }) }))))
  } else {
    const fecha = (turnoDoDia(n, dia)?.fecha ?? 0) - minutoDe(s.inicio), duracoes = [...new Set([30, 60, 120, s.duracao])].sort((a, b) => a - b)
    const itens = duracoes.map((t) => ({ nome: duracaoFalada(t), ligado: t === s.duracao, toca: () => muda({ duracao: t }) }))
    if (fecha > 0 && !duracoes.includes(fecha)) itens.push({ nome: 'Até fechar', ligado: false, toca: () => muda({ duracao: fecha }) })
    form.append(rotulo('Começa', hora), fichas('Duração', itens))
  }
  const erro = cria('p', 'erro', s.erro)
  erro.setAttribute('role', 'alert')
  const enviar = cria('button', 'cheio', s.modo === 'encaixar' ? 'Pôr na agenda' : 'Bloquear')
  if (s.erro) form.append(erro)
  form.append(enviar)
  form.addEventListener('submit', (ev) => {
    ev.preventDefault()
    const antes = selecao
    selecao = null
    const r = s.modo === 'encaixar' ? acoes.encaixar({ quem: s.quem, servico: s.servico, inicio: s.inicio }) : acoes.bloquear({ inicio: s.inicio, duracao: s.duracao })
    if (r) { selecao = antes; muda({ erro: recusaParaOProfissional(estado, r) }) } else if (s.modo === 'encaixar') visita++
  })
  f.append(abas, form)
  return f
}

export const fecharFicha = () => { if (selecao) seleciona(null) }
