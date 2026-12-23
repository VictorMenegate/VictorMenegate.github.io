import type { Negocio, Servico } from './negocios.ts'
import type { Faixa } from './regras.ts'
import { dataDoDia, diaDaSemana, type Dia, diaValido } from './tempo.ts'

/** O que a frase quer. `nada` é a resposta honesta de quem não entendeu. */
export type Intencao =
  | 'marcar' | 'remarcar' | 'cancelar' | 'meus' | 'espera' | 'preco' | 'duracao' | 'endereco' | 'pagamento' | 'funcionamento'
  | 'servicos' | 'pessoa' | 'sim' | 'nao' | 'oi' | 'obrigado' | 'tanto-faz' | 'outro-dia' | 'nada'

export type Entendido = {
  intencao: Intencao
  servico: Servico | null
  dia: Dia | null
  /** "semana que vem", "depois do Natal": dali em diante. */
  aPartirDe: Dia | null
  faixa: Faixa | null
  /** Minuto do dia pedido. `certo` é "às 15h"; sem ele, "lá pelas 15h". */
  hora: { minuto: number; certo: boolean } | null
  /** Número de uma opção da lista: "2", "a segunda", "o último" (-1). */
  opcao: number | null
  pergunta: boolean
}

const APELIDOS: [RegExp, string][] = [
  [/\b(hj|oje)\b/g, 'hoje'], [/\b(amh|amn|amnh|amanh|aman|amanhan)\b/g, 'amanha'], [/\bdps\b/g, 'depois'], [/\bqto\b/g, 'quanto'], [/\bqdo\b/g, 'quando'],
  [/\b(vc|ce)\b/g, 'voce'], [/\bpra\b/g, 'para'], [/\bpro\b/g, 'para o'], [/\b(n|nao)\b/g, 'nao'], [/\bta\b/g, 'esta'], [/\b(q|oq)\b/g, 'que'],
  [/\b(sab|sabadao)\b/g, 'sabado'], [/\b(seg|2a)\b/g, 'segunda'], [/\b(qua)\b/g, 'quarta'], [/\b(qui)\b/g, 'quinta'], [/\b(sex|6a)\b/g, 'sexta'],
]
const PALAVRAS_NUMERO: Record<string, number> = { uma: 1, um: 1, duas: 2, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12 }
const SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** Sem acento, sem maiúscula, sem pontuação, com as abreviações de conversa abertas. */
export function normalizar(texto: string) {
  let t = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9:/\s]/g, ' ').replace(/:(?!\d)|(?<!\d):/g, ' ').replace(/\s+/g, ' ').trim()
  for (const [de, para] of APELIDOS) t = t.replace(de, para)
  return consertar(t)
}

const CONHECIDAS = [...SEMANA, 'amanha', 'remarcar', 'cancelar', 'desmarcar', 'marcar', 'horario', 'sobrancelha', 'manicure', 'pedicure', 'violao', 'experimental', 'barba', 'corte', 'cabelo', 'agendar', 'endereco']
/** Uma letra trocada, sobrando ou faltando ("remarca" e "cancelr" passam; palavra curta não se arrisca). */
function consertar(t: string) {
  return t.split(' ').map((p) => (p.length < 5 || CONHECIDAS.includes(p) || p === 'marca' ? p : CONHECIDAS.find((c) => c.length >= 6 && Math.abs(c.length - p.length) <= 1 && aUmaLetra(p, c)) ?? p)).join(' ')
}
function aUmaLetra(a: string, b: string) {
  if (a[0] !== b[0]) return false
  let i = 0, j = 0, erros = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++erros > 1) return false
    if (a.length === b.length && a[i] === b[j + 1] && a[i + 1] === b[j]) { i += 2; j += 2 }
    else if (a.length > b.length) i++
    else if (a.length < b.length) j++
    else { i++; j++ }
  }
  return erros + (a.length - i) + (b.length - j) <= 1
}

/** Ganha o serviço que explica o maior pedaço da frase: "corte e barba" vale mais que "corte". */
function lerServico(n: Negocio, t: string): { servico: Servico; trecho: string } | null {
  let melhor: { servico: Servico; trecho: string } | null = null
  for (const servico of n.servicos) {
    const trecho = servico.termos.exec(t)?.[0]
    if (trecho && (!melhor || trecho.length > melhor.trecho.length)) melhor = { servico, trecho }
  }
  return melhor
}

const proximo = (hoje: Dia, semana: number) => hoje + (((semana - diaDaSemana(hoje) + 7) % 7) || 7)

function lerDia(t: string, hoje: Dia): { dia: Dia | null; aPartirDe: Dia | null } {
  const nada = { dia: null, aPartirDe: null }
  if (/\bdepois de amanha\b/.test(t)) return { ...nada, dia: hoje + 2 }
  if (/\bamanha\b/.test(t)) return { ...nada, dia: hoje + 1 }
  if (/\b(hoje|agora|mais tarde|daqui a pouco)\b/.test(t)) return { ...nada, dia: hoje }
  const { ano, mes, dia } = dataDoDia(hoje)
  const porBarra = /\b(\d{1,2})\/(\d{1,2})\b/.exec(t)
  const porMes = new RegExp(`\\b(\\d{1,2}) (?:de )?(${MESES.join('|')})\\b`).exec(t)
  const data = porBarra ? [Number(porBarra[1]), Number(porBarra[2])] : porMes ? [Number(porMes[1]), MESES.indexOf(porMes[2]!) + 1] : null
  if (data) {
    const esteAno = diaValido(ano, data[1]!, data[0]!)
    return { ...nada, dia: esteAno !== null && esteAno >= hoje ? esteAno : diaValido(ano + 1, data[1]!, data[0]!) }
  }
  const soDia = /\bdia (\d{1,2})\b/.exec(t)
  if (soDia) {
    const d = Number(soDia[1])
    for (let k = d >= dia ? 0 : 1; k < 4; k++) {
      const m = (mes - 1 + k) % 12, r = diaValido(ano + Math.floor((mes - 1 + k) / 12), m + 1, d)
      if (r !== null) return { ...nada, dia: r }
    }
  }
  const segundaQueVem = proximo(hoje, 1)
  const semana = SEMANA.findIndex((s) => new RegExp(`\\b${s}s?( feira)?\\b`).test(t))
  if (semana >= 0) {
    const daOutra = new RegExp(`${SEMANA[semana]}( feira)? (que vem|da (semana que vem|outra semana|proxima semana))|semana que vem`).test(t)
    return { ...nada, dia: daOutra ? segundaQueVem + ((semana + 6) % 7) : proximo(hoje, semana) }
  }
  if (/\b(semana que vem|proxima semana|outra semana)\b/.test(t)) return { ...nada, aPartirDe: segundaQueVem }
  if (/\b(fim de semana|final de semana)\b/.test(t)) return { ...nada, dia: diaDaSemana(hoje) === 6 ? hoje + 7 : proximo(hoje, 6) }
  if (/\b(mais para frente|outro mes|mes que vem)\b/.test(t)) return { ...nada, aPartirDe: hoje + 10 }
  return nada
}

const NUM = `(\\d{1,2}|${Object.keys(PALAVRAS_NUMERO).join('|')}|meio dia)`
const RESTO = '(?: ?(?:h|:|hrs?|horas?|e) ?(\\d{2}|meia|quinze|quarenta e cinco))?(?: ?(?:h|hrs?|horas?))?( da (?:manha|tarde|noite))?'

/** "3 da tarde", "15h30", "3 e meia": a hora sem dizer se é da manhã vai para quando o negócio está aberto. */
function minutoDito([, bruto = '', quebrado, parte = '']: readonly (string | undefined)[], abre: number): number | null {
  let h = bruto === 'meio dia' ? 12 : PALAVRAS_NUMERO[bruto] ?? Number(bruto)
  const min = quebrado === 'meia' ? 30 : quebrado === 'quinze' ? 15 : quebrado === 'quarenta e cinco' ? 45 : Number(quebrado ?? 0)
  if (h > 23 || min > 59) return null
  if (/tarde|noite/.test(parte)) h = h < 12 ? h + 12 : h
  else if (!parte && h <= 8 && h * 60 < abre) h += 12
  return h * 60 + min
}

function lerHora(t: string, abre: number, esperandoHora: boolean): { faixa: Faixa | null; hora: Entendido['hora'] } {
  const dito = (re: string) => { const m = new RegExp(re).exec(t); return m && minutoDito(m, abre) }
  const depois = dito(`\\b(?:depois d[aeo]s?|a partir d[aeo]s?|apos as?) ${NUM}${RESTO}`)
  const antes = dito(`\\b(?:antes d[aeo]s?|ate (?:as?|o)|no maximo as?) ${NUM}${RESTO}`)
  const entre = new RegExp(`\\b(?:entre|das?) (?:as )?${NUM}(?:h| horas)? (?:e|as|a|ate as?) (?:as )?${NUM}(?:h\\b| horas\\b|\\b)(?! ?(?:min|meia))`).exec(t)
  const a = entre && minutoDito(['', entre[1]], abre), b = entre && minutoDito(['', entre[2]], abre)
  if (a != null && b != null && a < b) return { faixa: { de: a, ate: b }, hora: null }
  if (depois != null || antes != null) return { faixa: { de: depois ?? 0, ate: antes ?? 1440 }, hora: null }
  const perto = dito(`\\b(?:la pel[ao]s?|por volta d[aeo]s?|umas|perto d[aeo]s?|mais ou menos as?) ${NUM}${RESTO}`)
  if (perto != null) return { faixa: null, hora: { minuto: perto, certo: false } }
  const as = dito(`\\b(?:as?|ao|para as?|das|pelas) ${NUM}${RESTO}(?! ?(?:min|reais|\\/))`)
  const comH = dito(`\\b(\\d{1,2}) ?(?:h|:|hrs?|horas?) ?(\\d{2}|meia)?\\b( da (?:manha|tarde|noite))?`)
  const comTurno = dito(`\\b${NUM}(?: e (meia|quinze))?( da (?:manha|tarde|noite))\\b`)
  const meioDia = dito('\\b(meio dia)(?: e (meia))?')
  const solta = esperandoHora ? dito(`^${NUM}(?: e (meia|quinze|\\d{2}))$`) : null
  const certa = comH ?? comTurno ?? as ?? meioDia ?? solta
  if (certa != null) return { faixa: null, hora: { minuto: certa, certo: true } }
  if (/\b(hora do almoco|no almoco)\b/.test(t)) return { faixa: { de: 660, ate: 840 }, hora: null }
  if (/\b(fim|final) d[ao] (tarde|dia)\b/.test(t)) return { faixa: { de: 960, ate: 1440 }, hora: null }
  if (/\b(comeco|inicio) da tarde\b/.test(t)) return { faixa: { de: 720, ate: 900 }, hora: null }
  if (/\b(cedo|cedinho|primeiro horario)\b/.test(t) && !/\bmais cedo\b/.test(t)) return { faixa: { de: 0, ate: 660 }, hora: null }
  if (/\bnoite\b/.test(t)) return { faixa: { de: 1080, ate: 1440 }, hora: null }
  // "amanhã" já virou "amanha", então "manha" sozinha é mesmo o período.
  if (/\bmanha\b/.test(t)) return { faixa: { de: 0, ate: 720 }, hora: null }
  if (/\b(tarde|tardinha)\b/.test(t) && !/\bmais tarde\b/.test(t)) return { faixa: { de: 720, ate: 1080 }, hora: null }
  return { faixa: null, hora: null }
}

const ORDINAIS: [RegExp, number][] = [[/\b(primeir[ao])\b/, 1], [/\b(segund[ao] opcao|[ao] segund[ao])\b/, 2], [/\bterceir[ao]\b/, 3], [/\bultim[ao]\b/, -1]]
function lerOpcao(t: string): number | null {
  const so = /^(?:(?:a|o|opcao|numero|quero|pode ser|vou de|fico com|prefiro)\s+)*(\d{1,2})(?:\s+(?:por favor|pfv|mesmo|obrigad[ao]))?$/.exec(t)
  if (so) return Number(so[1])
  if (t.split(' ').length > 5) return null
  return ORDINAIS.find(([re]) => re.test(t))?.[1] ?? null
}

/** A ordem importa: do mais específico ao mais geral. "quero remarcar" também tem "marcar" dentro. */
const REGRAS: [Intencao, RegExp][] = [
  ['pessoa', /\b(atendente|humano|pessoa de verdade|alguem ai|falar com|falo com|chama o|chama a)\b/],
  ['espera', /\b(me )?avis\w+ (se|quando|caso)\b|\blista de espera\b|\bdesistencia\b|\bse (abrir|surgir|vagar)\b/],
  ['remarcar', /\bremarc\w*|\breagend\w*|\b(mudar?|muda|trocar?|troca|adiar?|adiantar?|alterar?) (o |a |de |meu |minha |para |esse )*(horario|dia|aula|hora|marcacao|hoje|amanha|segunda|terca|quarta|quinta|sexta|sabado|outro|mais)\b|\b(passar|jogar|empurrar) (o |a |meu |minha |horario |aula |esse )*para\b/],
  ['cancelar', /\bcancel\w*|\bdesmarc\w*|\bdesist\w*|\bnao (vou|vai|consigo|posso|poderei) (mais |poder |conseguir |dar )*(ir|comparecer|para ir)\b|\bnao vai dar\b/],
  ['pagamento', /\b(pix|cartao|debito|credito|dinheiro|parcel\w*|como (eu )?pag\w*|pagamento)\b/],
  ['preco', /\b(quanto (e|custa|custam|fica|sai|cobra|cobram|voce cobra|esta|paga|pago)|precos?|valor(es)?|tabela|custa)\b/],
  ['duracao', /\b(quanto tempo|demora\w*|quanto dura|dura quanto|duracao)\b/],
  ['endereco', /\b(endereco|onde (e|fica|voce|esta)|localizacao|como (chego|chegar)|qual a rua|que lugar)\b/],
  ['meus', /\b(que horas (e|era|esta|ficou) (o )?(meu|minha)|quando (e|era|ficou) (o |a )?(meu|minha)|(o |a )?(meu|minha) (horario|aula) (e|esta|ficou|era)|qual (e )?(o |a )?(meu|minha) (horario|aula|hora)|ja (marquei|tenho)|meus horarios|minhas aulas|esqueci (o|meu|a)|estou marcad[oa])\b/],
  ['funcionamento', /\b(que horas (abre|fecha|voces? (abre|fecha)|comeca)|(voce |voces )?abre|(voce |voces )?fecha|ate que horas|horario de (funcionamento|atendimento)|funciona\w*|trabalha\w*|que dias|quais (os )?dias|(voce |voces )?atendem? (n[ao]|aos|as|de|hoje|amanha|sabado|domingo|segunda))\b/],
  ['servicos', /\b(quais (os )?servicos|que servicos|servicos|o que (voce|voces) (faz|fazem)|cardapio|menu|opcoes|ajuda)\b/],
]
const MARCAR = /\b(marc\w*|agend\w*|reserv\w*|horarios?|vagas?|encaix\w*|quero|queria|gostaria|preciso|posso ir|da para (ir|fazer)|tem (algum|algo|como)|disponive\w*|livre)\b/
const SIM = /^(sim|s|isso|claro|ok|okay|okey|beleza|blz|bora|pode|pode sim|pode ser|pode marcar|confirmo|confirmado|confirma|confirmar|fechado|combinado|quero|quero sim|ss+|sim por favor|sim pode|certo|perfeito|vou sim|estarei ai|com certeza|positivo|marca|marque|isso mesmo|sim confirmo|sim quero)( (por favor|obrigad[oa]|ai|nele|nesse|esse|essa))*$/
const NAO = /^(nao|nn+|nao quero|nao obrigad[oa]|agora nao|deixa|deixa para la|deixa quieto|melhor nao|negativo|nenhum\w*|nao precisa|esquece)( (obrigad[oa]|valeu))*$/

export function entender(texto: string, n: Negocio, hoje: Dia, esperandoHora = false): Entendido {
  const joinha = /[\u{1F44D}\u{2705}\u{1F44C}\u{1F64F}]/u.test(texto)
  const cumprimento = /\b(bom dia|boa tarde|boa noite)\b/g
  const inteiro = normalizar(texto), t = inteiro.replace(cumprimento, ' ').replace(/\s+/g, ' ').trim()
  const cumprimentou = cumprimento.test(inteiro) || /^(oi+|ola|opa|e ai|eai|alo|hey|oie+|salve|fala)\b/.test(t)
  const pergunta = texto.includes('?') || /^(tem|pode|da|voces?|aceita|qual|quais|como|quando|onde|que|posso|precisa|sera)\b/.test(t)
  const achado = lerServico(n, t)
  // "aula de 1 hora" e "30 min" são o serviço, não o relógio.
  const semServico = achado && /\d|hora|uma/.test(achado.trecho) ? t.replace(achado.trecho, ' ') : t
  const { dia, aPartirDe } = lerDia(semServico, hoje)
  const semData = semServico.replace(/\b\d{1,2}\/\d{1,2}\b|\bdia \d{1,2}\b/g, ' ').replace(new RegExp(`\\b\\d{1,2} (de )?(${MESES.join('|')})\\b`, 'g'), ' ')
  const { faixa, hora } = lerHora(semData, n.expediente.reduce((m, x) => Math.min(m, x?.abre ?? m), 1440), esperandoHora)
  const base = { servico: achado?.servico ?? null, dia, aPartirDe, faixa, hora, opcao: lerOpcao(t), pergunta }
  const com = (intencao: Intencao): Entendido => ({ ...base, intencao })

  if (joinha && t.length < 4) return com('sim')
  if (SIM.test(t)) return com('sim')
  if (NAO.test(t)) return com('nao')
  for (const [intencao, re] of REGRAS) if (re.test(t)) return com(intencao)
  if (/\b(tanto faz|qualquer (um|uma|hora|horario|dia)|o que tiver|o mais cedo|mais rapido possivel|voce escolhe)\b/.test(t)) return com('tanto-faz')
  if (/\b(outro (dia|horario)|outra (hora|data)|outros (dias|horarios)|nenhum desses|nenhuma dessas|mais (opcoes|horarios))\b/.test(t)) return com('outro-dia')
  if (base.opcao !== null) return com('nada')
  if (MARCAR.test(t) || achado || dia !== null || aPartirDe !== null || faixa || hora) return com('marcar')
  if (/\b(obrigad[oa]|valeu|brigad[oa]|vlw|agradec\w*|ate la|ate mais|tchau)\b/.test(t)) return com('obrigado')
  if (cumprimentou) return com('oi')
  return com('nada')
}
