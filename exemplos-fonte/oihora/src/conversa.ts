import { type Bloqueio, comecoDaCena, type Marcacao, semear } from './agenda.ts'
import { type Entendido, entender } from './entender.ts'
import { comArtigo, deQuem, type Negocio, type NegocioId, NEGOCIOS, paraQuem, precoFalado, servicoDe, turnoDoDia } from './negocios.ts'
import { diaCheio, diasComVaga, type Faixa, fimDe, horariosLivres, maisPerto, momentoDoLembrete, type Ocupado, type Recusa, recusaAoCliente, recusaAoEncaixe, sugerir } from './regras.ts'
import { dataDoDia, dataLonga, type Dia, diaDaSemana, diaDe, diaFalado, duracaoFalada, horaFalada, type Instante, instante, maiuscula, mesDe, minutoDe, nomeDaSemana, quando } from './tempo.ts'

/** O que acontece quando a pessoa toca numa opção (ou digita o número dela). */
type Acao =
  | { t: 'servico'; id: string } | { t: 'dia'; dia: Dia } | { t: 'hora'; inicio: Instante } | { t: 'mais-dias'; de: Dia } | { t: 'outra-hora' }
  | { t: 'marcar'; inicio: Instante } | { t: 'comecar' } | { t: 'parar' }
  | { t: 'escolher-cancelar'; id: string } | { t: 'cancelar'; id: string } | { t: 'manter' } | { t: 'remarcar'; id: string }
  | { t: 'esperar'; dia: Dia } | { t: 'vaga'; inicio: Instante; servico: string } | { t: 'confirmar'; id: string } | { t: 'meus' } | { t: 'pessoa' } | { t: 'avaliar'; nota: string }
export type Opcao = { rotulo: string; detalhe?: string; acao: Acao; vale?: 'sim' | 'nao' }

export type Fala = { de: 'voce' | 'atendimento' | 'profissional'; texto: string; em: Instante; opcoes?: Opcao[] }
type Rascunho = { servico: string | null; dia: Dia | null; aPartirDe: Dia | null; faixa: Faixa | null; hora: Entendido['hora']; remarca: string | null; tanto: boolean; mostrados: Instante[] }
export type Etapa = 'livre' | 'servico' | 'dia' | 'hora' | 'confirmar' | 'escolha' | 'avaliar'
export type Aviso = { em: Instante; texto: string; tom: 'marca' | 'some' | 'neutro' }

export type Estado = {
  negocio: NegocioId
  agora: Instante
  marcacoes: Marcacao[]
  bloqueios: Bloqueio[]
  contador: number
  etapa: Etapa
  rascunho: Rascunho
  /** A última pergunta com lista: é dela que saem os números e é ela que se repete depois de uma dúvida. */
  pendente: { texto: string; opcoes: Opcao[] } | null
  espera: { servico: string; dia: Dia } | null
  perguntas: { id: string; texto: string; em: Instante }[]
  tropecos: number
  conversou: boolean
  avisos: Aviso[]
  /** O dia de que se está falando: a agenda ao lado vira para ele. */
  foco: Dia
}
export type Resultado = { estado: Estado; falas: Fala[]; recusa?: Recusa }

const RASCUNHO: Rascunho = { servico: null, dia: null, aPartirDe: null, faixa: null, hora: null, remarca: null, tanto: false, mostrados: [] }

export function comecar(id: NegocioId, hoje: Dia): Estado {
  const agora = comecoDaCena(NEGOCIOS[id], hoje)
  return {
    negocio: id, agora, ...semear(id, agora), contador: 1, etapa: 'livre', rascunho: { ...RASCUNHO }, pendente: null, espera: null,
    perguntas: [], tropecos: 0, conversou: false, avisos: [], foco: diaDe(agora),
  }
}

export const ocupados = (e: Estado): Ocupado[] => [...e.marcacoes, ...e.bloqueios]
export const minhas = (e: Estado) => e.marcacoes.filter((m) => m.origem === 'voce' && m.inicio > e.agora).sort((a, b) => a.inicio - b.inicio)

/** Uma vez da conversa: trabalha numa cópia do estado e junta as falas. */
class Vez {
  e: Estado
  n: Negocio
  falas: Fala[] = []
  constructor(e: Estado) { this.e = structuredClone(e); this.n = NEGOCIOS[e.negocio] }
  get hoje() { return diaDe(this.e.agora) }
  fim(recusa?: Recusa): Resultado { return recusa ? { estado: this.e, falas: this.falas, recusa } : { estado: this.e, falas: this.falas } }

  diz(texto: string, opcoes?: Opcao[], em = this.e.agora) {
    this.falas.push(opcoes ? { de: 'atendimento', texto, em, opcoes } : { de: 'atendimento', texto, em })
    if (opcoes) this.e.pendente = { texto, opcoes }
  }
  anota(texto: string, tom: Aviso['tom'] = 'neutro', em = this.e.agora) { this.e.avisos = [{ em, texto, tom }, ...this.e.avisos].slice(0, 12) }
  limpa() { this.e.rascunho = { ...RASCUNHO }; this.e.etapa = 'livre'; this.e.pendente = null }
  /** Depois de tirar uma dúvida, volta à pergunta que estava no ar. */
  retoma() { const p = this.e.pendente; if (p) this.diz(p.texto, p.opcoes) }
  livres(dia: Dia, minutos: number, faixa: Faixa | null = null) { return horariosLivres(this.n, ocupados(this.e), this.e.agora, dia, minutos, faixa, this.e.rascunho.remarca ?? undefined) }

  recebe(texto: string) {
    this.e.agora += 1
    this.falas.push({ de: 'voce', texto, em: this.e.agora })
    const primeira = !this.e.conversou
    this.e.conversou = true
    const x = entender(texto, this.n, this.hoje, this.e.etapa === 'hora' || this.e.etapa === 'dia')
    const antes = this.falas.length
    this.decide(x, texto)
    if (x.intencao !== 'nada') this.e.tropecos = 0
    // Quem chega dizendo "oi" ou nem isso ouve "oi" de volta, uma vez só.
    const f = this.falas[antes]
    if (primeira && f && !/^oi\b/i.test(f.texto)) { f.texto = `Oi! ${f.texto}`; if (this.e.pendente && f.opcoes) this.e.pendente.texto = f.texto.slice(4) }
  }

  decide(x: Entendido, texto: string) {
    const { e } = this, lista = e.pendente?.opcoes ?? []
    if (x.opcao !== null) {
      const o = x.opcao === -1 ? lista.at(-1) : lista[x.opcao - 1]
      if (o) return this.executa(o.acao)
      // "10" numa lista de quatro é a hora, não a décima opção.
      if (e.etapa === 'hora' && x.opcao >= 6 && x.opcao <= 22) { e.rascunho.hora = { minuto: x.opcao * 60, certo: true }; return this.segue() }
      if (lista.length) return this.diz(lista.length === 1 ? 'Só tem uma opção aqui. Responda 1 ou escreva do seu jeito.' : `Essa opção não existe. Responda de 1 a ${lista.length}, ou escreva do seu jeito.`)
      if (x.opcao > 0 && x.intencao === 'nada') return this.diz('Não tem lista aberta agora. Quer marcar um horário?', [{ rotulo: 'Sim, marcar', acao: { t: 'comecar' }, vale: 'sim' }, { rotulo: 'Agora não', acao: { t: 'parar' }, vale: 'nao' }])
    }
    switch (x.intencao) {
      case 'sim': case 'nao': {
        const o = lista.find((o) => o.vale === x.intencao)
        if (o) return this.executa(o.acao)
        if (x.intencao === 'nao') return lista.length ? this.executa({ t: 'parar' }) : this.diz('Tudo bem. Se precisar, é só chamar.')
        return lista.length ? this.diz('Escolha uma das opções acima, pelo número ou escrevendo.') : this.diz('Certo! Se quiser marcar, diga o serviço e o dia.')
      }
      case 'pessoa': return this.chama(texto, `Chamei ${comArtigo(this.n)}. A resposta chega por aqui.`)
      case 'espera': return this.pedeEspera(x)
      case 'cancelar': return this.pedeCancelar(x)
      case 'remarcar': return this.pedeRemarcar(x)
      case 'meus': return this.dizMeus()
      case 'preco': case 'duracao': return this.dizPreco(x)
      case 'endereco': this.diz(this.n.endereco); return this.retoma()
      case 'pagamento': this.diz(this.n.pagamento); return this.retoma()
      case 'funcionamento': return this.dizFuncionamento(x)
      case 'servicos': return this.comecaDoZero(x)
      case 'outro-dia': return this.outro(/\b(hora|horario|horarios)\b/i.test(texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))
      case 'tanto-faz': e.rascunho.tanto = true; return this.absorve(x)
      case 'marcar': return this.absorve(x)
      case 'oi': return e.pendente ? this.retoma() : this.comecaDoZero(x)
      case 'obrigado': return this.diz(minhas(e).length ? 'Eu que agradeço. Até lá!' : 'Eu que agradeço!')
      case 'nada': return this.naoEntendeu(x, texto)
    }
  }

  naoEntendeu(x: Entendido, texto: string) {
    if (this.e.etapa === 'avaliar') return this.executa({ t: 'avaliar', nota: texto })
    if (x.pergunta) { this.chama(texto, `Essa eu não sei responder. Perguntei para ${comArtigo(this.n)}.`); return this.retoma() }
    if (++this.e.tropecos < 2) {
      this.diz(`Não entendi essa. Eu sei marcar, remarcar, cancelar e dizer preço, endereço e os dias em que ${comArtigo(this.n)} atende.`)
      return this.retoma()
    }
    this.limpa()
    this.chama(texto, `Continuo sem entender, então mostrei sua mensagem ${paraQuem(this.n)}. Enquanto isso, posso ajudar com:`, [
      { rotulo: `Marcar ${this.n.atendimento}`, acao: { t: 'comecar' } }, { rotulo: 'Ver o que eu já marquei', acao: { t: 'meus' } }, { rotulo: 'Nada, obrigado', acao: { t: 'parar' }, vale: 'nao' },
    ])
    this.e.etapa = 'escolha'
  }
  chama(texto: string, resposta: string, opcoes?: Opcao[]) {
    this.e.perguntas.push({ id: `p${this.e.contador++}`, texto, em: this.e.agora })
    this.diz(resposta, opcoes)
  }

  comecaDoZero(x: Entendido) { this.limpa(); return this.absorve(x) }

  /** Junta o que a frase trouxe com o que já se sabia, e pergunta o que falta. */
  absorve(x: Entendido) {
    const r = this.e.rascunho
    if (x.servico) r.servico = x.servico.id
    if (x.dia !== null) { r.dia = x.dia; r.aPartirDe = null; r.hora = null; r.faixa = null; r.mostrados = [] }
    if (x.aPartirDe !== null) { r.aPartirDe = x.aPartirDe; r.dia = null; r.mostrados = [] }
    if (x.faixa) { r.faixa = x.faixa; r.hora = null; r.mostrados = [] }
    if (x.hora) { r.hora = x.hora; r.faixa = null }
    return this.segue(x.pergunta)
  }

  segue(perguntou = false) {
    const { e, n } = this, r = e.rascunho
    if (r.dia !== null && turnoDoDia(n, r.dia) && r.dia >= this.hoje) e.foco = r.dia
    if (!r.servico) return this.perguntaServico(perguntou)
    const s = servicoDe(n, r.servico)
    if (r.tanto && r.hora === null) {
      const [d] = diasComVaga(n, ocupados(e), e.agora, r.dia ?? r.aPartirDe ?? this.hoje, s.minutos, 1, r.faixa, r.remarca ?? undefined)
      if (d) { r.dia = d.dia; e.foco = d.dia; return this.propoe(d.livres[0]!, 'O mais cedo é') }
    }
    if (r.dia === null) return this.perguntaDia()
    const semDia = this.diaRuim(r.dia)
    if (semDia) { r.dia = null; r.hora = null; return this.perguntaDia(semDia) }
    if (r.hora) {
      const { minuto, certo } = r.hora, inicio = instante(r.dia, minuto)
      const recusa = recusaAoCliente(n, ocupados(e), e.agora, inicio, s.minutos, r.remarca ?? undefined)
      if (!recusa && certo) return this.propoe(inicio)
      const perto = maisPerto(this.livres(r.dia, s.minutos), inicio, 3)
      if (!perto.length) return this.diaSemVaga(r.dia)
      return this.lista(perto, recusa && certo ? `${this.motivo(recusa, inicio, s.minutos)} Mais perto disso tem:` : `${maiuscula(diaFalado(r.dia, this.hoje))}, perto das ${horaFalada(minuto)}:`)
    }
    const todos = this.livres(r.dia, s.minutos)
    if (!todos.length) return this.diaSemVaga(r.dia)
    const naFaixa = r.faixa ? this.livres(r.dia, s.minutos, r.faixa) : todos
    const dia = maiuscula(diaFalado(r.dia, this.hoje))
    if (!naFaixa.length) return this.lista(maisPerto(todos, instante(r.dia, (Math.max(r.faixa!.de, 480) + Math.min(r.faixa!.ate, 1260)) / 2), 3), `${dia} ${faixaFalada(r.faixa!)} não tem mais. Tem estes:`)
    const novos = naFaixa.filter((i) => !r.mostrados.includes(i))
    const fila = novos.length ? novos : naFaixa
    return this.lista(sugerir(fila, ocupados(e), s.minutos, 4), `${s.nome}, ${diaFalado(r.dia, this.hoje)}${r.faixa ? ` ${faixaFalada(r.faixa)}` : ''}. Qual horário?`)
  }

  perguntaServico(perguntou: boolean) {
    const { e, n } = this, r = e.rascunho
    e.etapa = 'servico'
    const opcoes: Opcao[] = n.servicos.map((s) => ({ rotulo: s.nome, detalhe: `${precoFalado(s.preco)}, ${duracaoFalada(s.minutos)}`, acao: { t: 'servico', id: s.id } }))
    const qual = n.atendimento === 'aula' ? 'Qual aula você quer?' : 'Qual serviço você quer?'
    if (r.dia === null) return this.diz(qual, opcoes)
    const ruim = this.diaRuim(r.dia)
    if (ruim) { r.dia = null; r.hora = null; return this.diz(`${ruim} ${qual}`, opcoes) }
    if (!perguntou) return this.diz(qual, opcoes)
    // Perguntou "tem hoje?": primeiro a resposta, depois a pergunta.
    const menor = Math.min(...n.servicos.map((s) => s.minutos))
    const dia = maiuscula(diaFalado(r.dia, this.hoje)), onde = r.faixa ? `${dia} ${faixaFalada(r.faixa)}` : dia
    const tem = this.livres(r.dia, menor, r.hora ? { de: r.hora.minuto, ate: r.hora.minuto + 1 } : r.faixa).length
    if (tem) return this.diz(`${r.hora ? `${dia} às ${horaFalada(r.hora.minuto)}` : onde} tem, sim. ${qual}`, opcoes)
    if (diaCheio(n, ocupados(e), e.agora, r.dia, menor)) return this.diz(`${dia} já lotou, mas dá para ver outro dia ou entrar na espera. ${qual}`, opcoes)
    return this.diz(`${r.hora ? `${dia} às ${horaFalada(r.hora.minuto)}` : onde} não tem, mas tem em outra hora. ${qual}`, opcoes)
  }

  perguntaDia(antes = ''): void {
    const { e, n } = this, r = e.rascunho, s = servicoDe(n, r.servico!)
    e.etapa = 'dia'
    const filtro = r.faixa ?? (r.hora ? { de: r.hora.minuto, ate: r.hora.minuto + 1 } : null)
    const dias = diasComVaga(n, ocupados(e), e.agora, r.aPartirDe ?? this.hoje, s.minutos, 4, filtro, r.remarca ?? undefined)
    if (!dias.length) {
      if (filtro) { r.faixa = null; r.hora = null; return this.perguntaDia(antes) }
      this.limpa()
      return this.diz(`Não achei vaga nos próximos ${n.horizonte} dias. Quer que eu avise ${comArtigo(n)}?`, [{ rotulo: 'Quero', acao: { t: 'pessoa' }, vale: 'sim' }, { rotulo: 'Não precisa', acao: { t: 'parar' }, vale: 'nao' }])
    }
    const opcoes: Opcao[] = dias.map((d) => ({
      rotulo: maiuscula(diaFalado(d.dia, this.hoje)), acao: { t: 'dia', dia: d.dia },
      detalhe: d.dia > this.hoje + 1 && d.dia < this.hoje + 7 ? `dia ${dataDoDia(d.dia).dia}` : d.livres.length === 1 ? 'última vaga' : '',
    }))
    opcoes.push({ rotulo: 'Mais para a frente', acao: { t: 'mais-dias', de: dias.at(-1)!.dia + 1 } })
    const pedido = r.faixa ? ` ${faixaFalada(r.faixa)}` : r.hora ? ` às ${horaFalada(r.hora.minuto)}` : ''
    const jaDisse = antes || r.aPartirDe !== null
    this.diz(antes ? `${antes} Que outro dia serve?` : jaDisse || r.remarca ? `${r.remarca ? `${s.nome}: p` : 'P'}ara que dia${pedido}?` : `${s.nome}: ${precoFalado(s.preco)}, ${duracaoFalada(s.minutos)}. Que dia${pedido} fica bom?`, opcoes)
  }

  /** Dia em que não se atende: diz o motivo, ou `null` se o dia serve. */
  diaRuim(dia: Dia): string | null {
    const meio = recusaAoCliente(this.n, [], instante(this.hoje, 0), instante(dia, (turnoDoDia(this.n, dia)?.abre ?? 0) + this.n.antecedencia), 5)
    if (dia < this.hoje) return 'Esse dia já passou.'
    if (!meio || meio.por === 'em-cima' || meio.por === 'pausa') return null
    if (meio.por === 'feriado') return `${maiuscula(dia < this.hoje + 7 ? diaFalado(dia, this.hoje) : dataLonga(dia))} é feriado (${meio.nome}) e não tem atendimento.`
    if (meio.por === 'fechado') return `${maiuscula(comArtigo(this.n))} não atende ${diaDaSemana(dia) === 0 || diaDaSemana(dia) === 6 ? 'no' : 'na'} ${nomeDaSemana(dia)}.`
    const ultimo = this.hoje + this.n.horizonte
    return `A agenda só está aberta até ${dataDoDia(ultimo).dia} de ${mesDe(ultimo)}.`
  }

  motivo(r: Recusa, inicio: Instante, minutos: number): string {
    const { n } = this, hora = horaFalada(minutoDe(inicio)), t = turnoDoDia(n, diaDe(inicio))
    switch (r.por) {
      case 'passado': return `${hora} de hoje já passou.`
      case 'em-cima': return `Para ${hora} está muito em cima: preciso de ${duracaoFalada(n.antecedencia)} de antecedência.`
      case 'pausa': return minutoDe(inicio) >= n.pausa!.de ? `${hora} é o ${n.pausa!.nome} ${deQuem(n)}.` : `Às ${hora} não cabe antes do ${n.pausa!.nome} (${duracaoFalada(minutos)}).`
      case 'fora': return minutoDe(inicio) >= t!.abre && minutoDe(inicio) < t!.fecha ? `Às ${hora} não dá tempo: leva ${duracaoFalada(minutos)} e fecha às ${horaFalada(t!.fecha)}.` : `Nesse dia o atendimento é das ${horaFalada(t!.abre)} às ${horaFalada(t!.fecha)}.`
      case 'ocupado': return `Às ${hora} já tem gente.`
      default: return 'Esse horário não dá.'
    }
  }

  lista(inicios: Instante[], texto: string) {
    const r = this.e.rascunho
    this.e.etapa = 'hora'
    r.mostrados = [...new Set([...r.mostrados, ...inicios])]
    this.diz(texto, [...inicios.map((i): Opcao => ({ rotulo: horaFalada(minutoDe(i)), acao: { t: 'hora', inicio: i } })), { rotulo: 'Outro dia', acao: { t: 'mais-dias', de: this.hoje } }])
  }

  diaSemVaga(dia: Dia) {
    const { e, n } = this, s = servicoDe(n, e.rascunho.servico!)
    e.etapa = 'dia'
    const outros = diasComVaga(n, ocupados(e), e.agora, this.hoje, s.minutos, 3, null, e.rascunho.remarca ?? undefined).filter((d) => d.dia !== dia)
    e.rascunho.hora = null
    this.diz(`${maiuscula(diaFalado(dia, this.hoje))} não tem mais lugar para ${s.nome.toLowerCase()}. Posso avisar se abrir vaga, ou marcar outro dia:`, [
      { rotulo: 'Me avise se abrir vaga', acao: { t: 'esperar', dia } }, ...outros.map((d): Opcao => ({ rotulo: maiuscula(diaFalado(d.dia, this.hoje)), acao: { t: 'dia', dia: d.dia } })),
    ])
  }

  /** Veio tudo por escrito: repete antes de gravar, porque quem lê errado é a máquina. */
  propoe(inicio: Instante, comeco = '') {
    const s = servicoDe(this.n, this.e.rascunho.servico!), dia = diaDe(inicio)
    this.e.etapa = 'confirmar'
    this.e.rascunho.mostrados.push(inicio)
    this.e.foco = dia
    const q = quando(inicio, this.hoje)
    this.diz(`${comeco ? `${comeco} ${q}, ${s.nome.toLowerCase()}` : `${s.nome}, ${q}`}. ${this.e.rascunho.remarca ? 'Posso mudar?' : 'Posso marcar?'}`, [
      { rotulo: this.e.rascunho.remarca ? 'Sim, pode mudar' : 'Sim, pode marcar', acao: { t: 'marcar', inicio }, vale: 'sim' }, { rotulo: 'Ver outro horário', acao: { t: 'outra-hora' }, vale: 'nao' }, { rotulo: 'Outro dia', acao: { t: 'mais-dias', de: this.hoje } },
    ])
  }

  outro(hora: boolean) {
    const r = this.e.rascunho
    if (!r.servico && !this.e.pendente && minhas(this.e).length) return this.pedeRemarcar(null)
    r.hora = null; r.tanto = false
    if (hora && r.dia !== null && r.servico) {
      const todos = this.livres(r.dia, servicoDe(this.n, r.servico).minutos), novos = todos.filter((i) => !r.mostrados.includes(i))
      if (!novos.length && todos.length) return this.lista(sugerir(todos, ocupados(this.e), 30, 4), `${maiuscula(diaFalado(r.dia, this.hoje))} só tem isto:`)
      if (r.faixa && !novos.some((i) => minutoDe(i) >= r.faixa!.de && minutoDe(i) < r.faixa!.ate)) r.faixa = null
      return this.segue()
    }
    const de = r.dia
    r.dia = null; r.mostrados = []; r.faixa = null; r.aPartirDe = de !== null && de > this.hoje ? de + 1 : null
    return this.segue()
  }

  grava(inicio: Instante, servico: string) {
    const { e, n } = this, s = servicoDe(n, servico), id = e.rascunho.remarca
    const recusa = recusaAoCliente(n, ocupados(e), e.agora, inicio, s.minutos, id ?? undefined)
    if (recusa) {
      e.rascunho.servico = servico
      e.rascunho.dia = diaDe(inicio)
      const perto = maisPerto(this.livres(diaDe(inicio), s.minutos), inicio, 3)
      return perto.length ? this.lista(perto, recusa.por === 'ocupado' ? 'Esse horário acabou de sair. Ainda tem:' : `${this.motivo(recusa, inicio, s.minutos)} Ainda tem:`) : this.diaSemVaga(diaDe(inicio))
    }
    const lembrete = momentoDoLembrete(n, e.agora, inicio), antiga = id ? e.marcacoes.find((m) => m.id === id) : undefined
    e.marcacoes = e.marcacoes.filter((m) => m.id !== id)
    e.marcacoes.push({ id: `v${e.contador++}`, quem: 'Você', servico, inicio, duracao: s.minutos, origem: 'voce', confirmado: false, lembrete })
    e.foco = diaDe(inicio)
    if (e.espera?.dia === diaDe(inicio)) e.espera = null
    const q = quando(inicio, this.hoje)
    this.anota(antiga ? `Você mudou ${s.nome.toLowerCase()} para ${q}` : `Você marcou ${s.nome.toLowerCase()}, ${q}`, 'marca')
    this.limpa()
    const aviso = lembrete === null ? 'Até já!' : diaDe(lembrete) === diaDe(inicio) ? 'Eu te lembro no dia.' : 'Eu te lembro na véspera.'
    this.diz(`${antiga ? 'Mudei!' : 'Pronto!'} ${s.nome} ${diaFalado(diaDe(inicio), this.hoje)}, às ${horaFalada(minutoDe(inicio))}. ${aviso}`)
  }

  pedeCancelar(x: Entendido | null) {
    const { e } = this, no = e.etapa !== 'livre' && e.etapa !== 'escolha' && !e.rascunho.remarca
    const todas = minhas(e), doDia = x?.dia != null ? todas.filter((m) => diaDe(m.inicio) === x.dia) : todas, lista = doDia.length ? doDia : todas
    if (no) this.limpa()
    if (!lista.length) { this.limpa(); return this.diz(no ? 'Tudo bem, parei por aqui. Nada foi marcado.' : 'Não achei horário seu para cancelar.') }
    this.limpa()
    e.etapa = 'escolha'
    if (lista.length === 1) return this.confirmaCancelar(lista[0]!)
    this.diz('Qual você quer cancelar?', [...lista.map((m): Opcao => ({ rotulo: this.nomeDe(m), acao: { t: 'escolher-cancelar', id: m.id } })), { rotulo: 'Nenhum', acao: { t: 'manter' }, vale: 'nao' }])
  }
  confirmaCancelar(m: Marcacao) {
    this.e.foco = diaDe(m.inicio)
    if (this.tardeDemais(m)) return
    this.e.etapa = 'escolha'
    this.diz(`Cancelar ${this.nomeDe(m)}?`, [{ rotulo: 'Sim, cancelar', acao: { t: 'cancelar', id: m.id }, vale: 'sim' }, { rotulo: 'Prefiro remarcar', acao: { t: 'remarcar', id: m.id } }, { rotulo: 'Não, vou sim', acao: { t: 'manter' }, vale: 'nao' }])
  }
  pedeRemarcar(x: Entendido | null) {
    const { e } = this, todas = minhas(e)
    if (!todas.length && x && (x.dia !== null || x.hora || x.faixa)) {
      this.diz('Você ainda não tem horário marcado, então vou marcar um novo.')
      return this.absorve(x)
    }
    if (!todas.length) { this.limpa(); return this.diz('Você ainda não tem horário marcado. Quer marcar um?', [{ rotulo: 'Quero', acao: { t: 'comecar' }, vale: 'sim' }, { rotulo: 'Agora não', acao: { t: 'parar' }, vale: 'nao' }]) }
    this.limpa()
    const servico = x?.servico ? todas.filter((m) => m.servico === x.servico!.id) : todas
    if (servico.length === 1 || todas.length === 1) return this.comecaRemarcar(servico[0] ?? todas[0]!, x)
    e.etapa = 'escolha'
    this.diz('Qual você quer remarcar?', todas.map((m) => ({ rotulo: this.nomeDe(m), acao: { t: 'remarcar', id: m.id } })))
  }
  comecaRemarcar(m: Marcacao, x: Entendido | null = null) {
    if (this.tardeDemais(m)) return
    this.e.rascunho = { ...RASCUNHO, servico: m.servico, remarca: m.id }
    this.e.foco = diaDe(m.inicio)
    // "não consigo amanhã, passa para sexta": o dia citado primeiro é o velho, e o último é o novo.
    if (x && (x.dia !== null || x.aPartirDe !== null || x.hora || x.faixa)) return this.absorve({ ...x, servico: null, dia: x.dia ?? (x.aPartirDe === null ? diaDe(m.inicio) : null) })
    return this.segue()
  }
  tardeDemais(m: Marcacao) {
    if (m.inicio - this.e.agora >= this.n.prazoParaMudar) return false
    this.limpa()
    this.chama(`Precisa mudar ${this.nomeDe(m)}`, `Falta menos de ${duracaoFalada(this.n.prazoParaMudar)} para ${this.nomeDe(m)}. A essa altura só ${comArtigo(this.n)} pode mudar, e eu já avisei.`)
    return true
  }
  nomeDe(m: Marcacao) { return `${servicoDe(this.n, m.servico).nome.toLowerCase()} ${diaFalado(diaDe(m.inicio), this.hoje)}, às ${horaFalada(minutoDe(m.inicio))}` }

  dizMeus() {
    const m = minhas(this.e)
    if (!m.length) return this.pedeRemarcar(null)
    this.e.foco = diaDe(m[0]!.inicio)
    this.diz(m.length === 1 ? `Você tem ${this.nomeDe(m[0]!)}.` : `Você tem:\n${m.map((x) => maiuscula(this.nomeDe(x))).join('\n')}`)
    return this.retoma()
  }
  dizPreco(x: Entendido) {
    const { n } = this, s = x.servico
    if (!s) { this.diz(n.servicos.map((s) => `${s.nome}: ${precoFalado(s.preco)}, ${duracaoFalada(s.minutos)}`).join('\n')); return this.retoma() }
    const texto = `${s.nome}: ${precoFalado(s.preco)}, ${duracaoFalada(s.minutos)}.`
    if (this.e.etapa !== 'livre' && this.e.rascunho.servico) { this.diz(texto); return this.retoma() }
    this.limpa()
    this.e.rascunho.servico = s.id
    this.e.etapa = 'escolha'
    this.diz(`${texto} Quer marcar?`, [{ rotulo: 'Quero', acao: { t: 'servico', id: s.id }, vale: 'sim' }, { rotulo: 'Agora não', acao: { t: 'parar' }, vale: 'nao' }])
  }
  dizFuncionamento(x: Entendido) {
    const { n } = this
    if (x.dia !== null) {
      const ruim = this.diaRuim(x.dia), t = turnoDoDia(n, x.dia)
      this.diz(ruim ?? `${maiuscula(diaFalado(x.dia, this.hoje))} o atendimento é das ${horaFalada(t!.abre)} às ${horaFalada(t!.fecha)}.`)
      return this.retoma()
    }
    this.diz(expedienteFalado(n))
    return this.retoma()
  }
  pedeEspera(x: Entendido) {
    const r = this.e.rascunho, dia = x.dia ?? r.dia
    const servico = x.servico?.id ?? r.servico ?? [...this.n.servicos].sort((a, b) => a.minutos - b.minutos)[0]!.id
    if (dia === null) { r.servico = servico; return this.perguntaDia('Aviso, sim. Mas ainda tem vaga nestes dias.') }
    const ruim = this.diaRuim(dia)
    r.servico = servico
    if (ruim) { r.dia = null; return this.perguntaDia(ruim) }
    r.dia = dia
    if (this.livres(dia, servicoDe(this.n, servico).minutos).length) { this.diz(`${maiuscula(diaFalado(dia, this.hoje))} ainda tem vaga, nem precisa esperar.`); return this.segue() }
    return this.executa({ t: 'esperar', dia })
  }

  executa(a: Acao): void {
    const { e } = this, r = e.rascunho
    switch (a.t) {
      case 'comecar': this.limpa(); return this.segue()
      case 'servico': r.servico = a.id; return this.segue()
      case 'dia': r.dia = a.dia; r.aPartirDe = null; r.mostrados = []; return this.segue()
      case 'hora': case 'marcar': return this.grava(a.inicio, r.servico!)
      case 'vaga': e.espera = null; r.remarca = null; return this.grava(a.inicio, a.servico)
      case 'mais-dias': r.aPartirDe = a.de; r.dia = null; r.hora = null; r.tanto = false; r.mostrados = []; return this.segue()
      case 'outra-hora': r.hora = null; r.tanto = false; return this.segue()
      case 'avaliar':
        this.anota(`Você contou como foi: ${a.nota.toLowerCase()}`)
        this.limpa()
        return this.diz(`Obrigado por contar! ${maiuscula(comArtigo(this.n))} vai ler. Quando quiser voltar, é só chamar.`)
      case 'parar': this.limpa(); return this.diz('Tudo bem. Quando quiser, é só chamar.')
      case 'manter': this.limpa(); return this.diz('Certo, fica como está.')
      case 'meus': this.limpa(); return this.dizMeus()
      case 'pessoa': this.limpa(); return this.chama('Quer um horário e não achou vaga', `Avisei ${comArtigo(this.n)}. A resposta chega por aqui.`)
      case 'esperar': {
        e.espera = { servico: r.servico!, dia: a.dia }; e.foco = a.dia
        const nome = servicoDe(this.n, r.servico!).nome.toLowerCase()
        this.anota(`Você entrou na espera de ${diaFalado(a.dia, this.hoje)} (${nome})`)
        this.limpa()
        return this.diz(`Certo. Se abrir vaga ${diaFalado(a.dia, this.hoje)}, aviso por aqui.`)
      }
      case 'escolher-cancelar': case 'cancelar': case 'remarcar': case 'confirmar': {
        const m = e.marcacoes.find((m) => m.id === a.id)
        if (!m || m.inicio <= e.agora) { this.limpa(); return this.diz('Esse horário não está mais na agenda.') }
        if (a.t === 'escolher-cancelar') { this.limpa(); return this.confirmaCancelar(m) }
        if (a.t === 'remarcar') { this.limpa(); return this.comecaRemarcar(m) }
        if (a.t === 'confirmar') {
          m.confirmado = true; e.foco = diaDe(m.inicio)
          this.anota(`Você confirmou ${this.nomeDe(m)}`, 'marca')
          this.limpa()
          return this.diz(`Confirmado! Até ${diaFalado(diaDe(m.inicio), this.hoje)}, às ${horaFalada(minutoDe(m.inicio))}.`)
        }
        if (this.tardeDemais(m)) return
        e.marcacoes = e.marcacoes.filter((x) => x.id !== m.id); e.foco = diaDe(m.inicio)
        this.anota(`Você cancelou ${this.nomeDe(m)}`, 'some')
        this.limpa()
        return this.diz(`Cancelado: ${this.nomeDe(m)}. O horário já está livre de novo.`)
      }
    }
  }

  /** Abriu lugar no dia que a pessoa espera? Uma oferta por vez, e só se o serviço cabe mesmo. */
  ofereceVaga() {
    const { e, n } = this, x = e.espera
    if (!x) return
    if (x.dia < this.hoje) { e.espera = null; return }
    const [inicio] = this.livres(x.dia, servicoDe(n, x.servico).minutos)
    if (inicio === undefined) return
    this.limpa()
    e.espera = null
    e.etapa = 'escolha'
    e.rascunho.servico = x.servico
    this.anota(`Vaga de ${quando(inicio, this.hoje)} oferecida para você`)
    this.diz(`${n.nome} por aqui. Abriu uma vaga ${diaFalado(x.dia, this.hoje)}, às ${horaFalada(minutoDe(inicio))} (${servicoDe(n, x.servico).nome.toLowerCase()}). Quer?`, [
      { rotulo: 'Quero', acao: { t: 'vaga', inicio, servico: x.servico }, vale: 'sim' }, { rotulo: 'Ver outros dias', acao: { t: 'mais-dias', de: this.hoje } }, { rotulo: 'Não preciso mais', acao: { t: 'parar' }, vale: 'nao' },
    ])
  }
}

/** Qualquer mensagem do cliente, digitada ou tocada. */
export function conversar(antes: Estado, texto: string): Resultado { const v = new Vez(antes); v.recebe(texto); return v.fim() }

/** Para onde o relógio tem motivo de pular: o lembrete que falta sair ou, depois dele, o fim do atendimento. */
export function proximoMarco(e: Estado): { em: Instante; tipo: 'vespera' | 'no-dia' | 'fim' } | null {
  const marcos = minhas(e).map((m) => m.lembrete !== null && m.lembrete > e.agora
    ? { em: m.lembrete, tipo: diaDe(m.lembrete) < diaDe(m.inicio) ? 'vespera' as const : 'no-dia' as const }
    : { em: fimDe(m) + 5, tipo: 'fim' as const })
  return marcos.sort((a, b) => a.em - b.em)[0] ?? null
}

/** Põe o relógio em outra hora e faz tudo que aconteceria no caminho, na ordem. O relógio não volta. */
export function avancar(antes: Estado, ate: Instante): Resultado {
  const v = new Vez(antes), { e, n } = v
  if (ate <= e.agora) return v.fim()
  const no = (i: Instante | null): i is Instante => i !== null && i > e.agora && i <= ate, passos: { em: Instante; m: Marcacao; fim: boolean }[] = []
  for (const m of e.marcacoes) if (m.origem === 'voce') {
    if (no(m.lembrete)) passos.push({ em: m.lembrete, m, fim: false })
    if (no(fimDe(m) + 5)) passos.push({ em: fimDe(m) + 5, m, fim: true })
  }
  passos.sort((a, b) => a.em - b.em)
  for (const { em, m, fim } of passos) {
    e.agora = em
    e.foco = diaDe(m.inicio)
    v.limpa()
    const s = servicoDe(n, m.servico).nome.toLowerCase()
    if (fim) {
      e.etapa = 'avaliar'
      v.anota(`Atendimento feito: você, ${s}`, 'marca')
      v.diz(`Oi! ${n.nome} agradece a visita. Como foi?`, ['Foi ótimo', 'Mais ou menos', 'Não gostei'].map((nota) => ({ rotulo: nota, acao: { t: 'avaliar', nota } })))
      continue
    }
    m.lembrete = null
    e.etapa = 'escolha'
    v.anota(`Lembrete enviado: ${v.nomeDe(m)}`)
    v.diz(`Oi! Lembrete de ${diaFalado(diaDe(m.inicio), v.hoje)}: ${s} às ${horaFalada(minutoDe(m.inicio))}.\n${n.nome}, ${n.endereco}`, [
      { rotulo: 'Confirmo, estarei aí', acao: { t: 'confirmar', id: m.id }, vale: 'sim' }, { rotulo: 'Preciso remarcar', acao: { t: 'remarcar', id: m.id } }, { rotulo: 'Cancelar o horário', acao: { t: 'cancelar', id: m.id }, vale: 'nao' },
    ])
  }
  e.agora = ate
  if (!passos.length) e.foco = turnoDoDia(n, diaDe(ate)) ? diaDe(ate) : e.foco
  if (e.espera && e.espera.dia < v.hoje) e.espera = null
  return v.fim()
}

/* O que o profissional faz na agenda dele. */

export function encaixar(antes: Estado, pedido: { quem: string; servico: string; inicio: Instante }): Resultado {
  const v = new Vez(antes), { e, n } = v, s = servicoDe(n, pedido.servico)
  const recusa = recusaAoEncaixe(ocupados(e), e.agora, pedido.inicio, s.minutos)
  if (recusa) return v.fim(recusa)
  const quem = pedido.quem.trim() || (n.cliente === 'aluno' ? 'Aluno novo' : 'Cliente novo')
  e.marcacoes.push({ id: `e${e.contador++}`, quem, servico: s.id, inicio: pedido.inicio, duracao: s.minutos, origem: 'encaixe', confirmado: true, lembrete: null })
  v.anota(`Encaixe: ${quem}, ${s.nome.toLowerCase()}, ${quando(pedido.inicio, v.hoje)}`, 'marca')
  return v.fim()
}

export function bloquear(antes: Estado, pedido: { inicio: Instante; duracao: number; motivo?: string }): Resultado {
  const v = new Vez(antes), { e } = v
  const recusa = recusaAoEncaixe(ocupados(e), e.agora, pedido.inicio, pedido.duracao)
  if (recusa) return v.fim(recusa)
  e.bloqueios.push({ id: `b${e.contador++}`, inicio: pedido.inicio, duracao: pedido.duracao, motivo: pedido.motivo?.trim() || 'Bloqueado' })
  v.anota(`Bloqueio: ${quando(pedido.inicio, v.hoje)}, ${duracaoFalada(pedido.duracao)}`)
  return v.fim()
}

export function desbloquear(antes: Estado, id: string): Resultado {
  const v = new Vez(antes), { e } = v, b = e.bloqueios.find((b) => b.id === id)
  if (!b) return v.fim()
  e.bloqueios = e.bloqueios.filter((x) => x.id !== id)
  v.anota(`Liberado: ${quando(b.inicio, v.hoje)}`, 'some')
  v.ofereceVaga()
  return v.fim()
}

export function cancelarPeloProfissional(antes: Estado, id: string): Resultado {
  const v = new Vez(antes), { e, n } = v, m = e.marcacoes.find((m) => m.id === id)
  if (!m || m.inicio <= e.agora) return v.fim()
  e.marcacoes = e.marcacoes.filter((x) => x.id !== id)
  v.anota(`Cancelado: ${m.quem === 'Você' ? 'você' : m.quem}, ${v.nomeDe(m)}`, 'some')
  if (m.origem === 'voce') {
    v.limpa()
    e.rascunho.servico = m.servico
    e.etapa = 'escolha'
    v.diz(`Oi! ${n.nome} por aqui. ${maiuscula(comArtigo(n))} não vai poder atender ${diaFalado(diaDe(m.inicio), v.hoje)}, às ${horaFalada(minutoDe(m.inicio))}, e seu horário foi cancelado. Desculpe. Quer escolher outro?`, [
      { rotulo: 'Sim, ver outros', acao: { t: 'mais-dias', de: v.hoje }, vale: 'sim' }, { rotulo: 'Agora não', acao: { t: 'parar' }, vale: 'nao' },
    ])
  } else v.ofereceVaga()
  return v.fim()
}

export function responder(antes: Estado, id: string, texto: string): Resultado {
  const v = new Vez(antes), limpo = texto.trim()
  if (!limpo || !v.e.perguntas.some((p) => p.id === id)) return v.fim()
  v.e.perguntas = v.e.perguntas.filter((p) => p.id !== id)
  v.falas.push({ de: 'profissional', texto: limpo, em: v.e.agora })
  return v.fim()
}

export function faixaFalada(f: Faixa): string {
  if (f.de === 0 && f.ate === 720) return 'de manhã'
  if (f.de === 720 && f.ate === 1080) return 'de tarde'
  if (f.de === 1080 && f.ate === 1440) return 'de noite'
  if (f.de === 0) return `antes das ${horaFalada(f.ate)}`
  if (f.ate === 1440) return `depois das ${horaFalada(f.de)}`
  return `entre ${horaFalada(f.de)} e ${horaFalada(f.ate)}`
}

/** "Terça a sexta, das 9h às 19h. Sábado, das 8h às 16h." Dias seguidos com o mesmo turno viram um só trecho. */
export function expedienteFalado(n: Negocio): string {
  const partes: { de: number; ate: number; abre: number; fecha: number }[] = []
  for (const s of [1, 2, 3, 4, 5, 6, 0]) {
    const t = n.expediente[s]
    if (!t) continue
    const u = partes.at(-1)
    if (u && u.abre === t.abre && u.fecha === t.fecha && (u.ate + 1) % 7 === s) u.ate = s
    else partes.push({ de: s, ate: s, abre: t.abre, fecha: t.fecha })
  }
  // O dia 3 (4/1/1970) foi um domingo: serve só para achar o nome.
  const nome = (s: number) => nomeDaSemana(3 + s)
  const frase = partes.map((p) => `${maiuscula(p.de === p.ate ? nome(p.de) : `${nome(p.de)} a ${nome(p.ate)}`)}, das ${horaFalada(p.abre)} às ${horaFalada(p.fecha)}.`).join(' ')
  return n.pausa ? `${frase} Tem pausa para ${n.pausa.nome} das ${horaFalada(n.pausa.de)} às ${horaFalada(n.pausa.ate)}.` : frase
}

/** Por que a ação do profissional não passou, na linguagem dele. */
export function recusaParaOProfissional(e: Estado, r: Recusa): string {
  if (r.por === 'passado') return 'Esse horário já passou.'
  if (r.por === 'ocupado') {
    const m = e.marcacoes.find((m) => m.id === r.com.id), das = `das ${horaFalada(minutoDe(r.com.inicio))} às ${horaFalada(minutoDe(fimDe(r.com)))}`
    return m ? `${m.origem === 'voce' ? `O ${NEGOCIOS[e.negocio].cliente} da conversa` : m.quem} já está ${das}. Não cabem dois no mesmo horário.` : `Esse trecho está bloqueado ${das}.`
  }
  return 'Passa do fim do dia.'
}

/** Frases prontas para tocar, conforme o ponto da conversa. */
export function frasesProntas(e: Estado): string[] {
  const n = NEGOCIOS[e.negocio]
  if (e.etapa === 'servico') return ['quanto custa?', 'onde fica?']
  if (e.etapa === 'dia') return ['o mais cedo que tiver', 'semana que vem', 'sábado de manhã']
  if (e.etapa === 'hora') return n.id === 'violao' ? ['depois das 19h', 'lá pelas 15h', 'outro horário'] : ['depois das 16h', 'lá pelas 14h', 'outro horário']
  if (e.etapa === 'confirmar') return ['pode marcar', 'outro horário']
  if (e.etapa === 'avaliar') return ['foi ótimo, volto sempre', 'atrasou um pouco']
  if (minhas(e).length) return ['quero remarcar', 'cancela', 'que horas é o meu?', 'onde fica?', 'tem estacionamento?']
  // Um dia lotado por perto é o caminho até a lista de espera.
  const hoje = diaDe(e.agora), menor = Math.min(...n.servicos.map((s) => s.minutos))
  for (let d = hoje + 2; d < hoje + 7; d++) if (diaCheio(n, ocupados(e), e.agora, d, menor)) return [...n.frases, `tem vaga ${nomeDaSemana(d)}?`]
  return n.frases
}
