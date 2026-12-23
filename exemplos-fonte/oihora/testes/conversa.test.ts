import assert from 'node:assert/strict'
import test from 'node:test'
import { doDia, semChoque } from '../src/agenda.ts'
import { avancar, bloquear, cancelarPeloProfissional, comecar, conversar, desbloquear, encaixar, type Estado, expedienteFalado, type Fala, frasesProntas, minhas, ocupados, proximoMarco, responder } from '../src/conversa.ts'
import { NEGOCIOS, ORDEM, pausaDoDia, servicoDe, turnoDoDia } from '../src/negocios.ts'
import { diaCheio, horariosLivres } from '../src/regras.ts'
import { diaDaData, diaDe, instante, minutoDe } from '../src/tempo.ts'

/** Terça, 12/1/2027: a barbearia abre de terça a sábado, então quinta é o dia cheio. */
const terca = diaDaData(2027, 1, 12), quinta = terca + 2

/** Conversa inteira: manda as frases em ordem e guarda tudo que foi dito. */
function papo(inicio: Estado, ...frases: string[]) {
  let e = inicio
  const falas: Fala[] = []
  for (const f of frases) { const r = conversar(e, f); e = r.estado; falas.push(...r.falas) }
  return { e, falas, fim: falas.at(-1)?.texto ?? '' }
}
const novo = (id: 'barbearia' | 'unhas' | 'violao' = 'barbearia') => comecar(id, terca)
/** Agenda vazia, para o teste escolher o que está ocupado. */
const vazio = (id: 'barbearia' | 'unhas' | 'violao' = 'barbearia'): Estado => ({ ...novo(id), marcacoes: [], bloqueios: [] })
const minha = (e: Estado) => { const [m] = minhas(e); assert.ok(m, 'tem horário marcado'); return m }

test('marca só com números, e a agenda recebe', () => {
  const { e, falas, fim } = papo(novo(), 'Oi, queria cortar o cabelo amanhã', '1')
  assert.match(falas[1]!.texto, /^Oi! Corte, amanhã\. Qual horário\?$/)
  assert.match(fim, /^Pronto! Corte amanhã, às \d+h(\d\d)?\. Eu te lembro na véspera\.$/)
  assert.equal(diaDe(minha(e).inicio), terca + 1)
  assert.equal(e.foco, terca + 1)
  assert.equal(e.avisos[0]!.tom, 'marca')
  assert.ok(semChoque(ocupados(e)))
})

test('oi, serviço, dia e hora, um passo de cada vez', () => {
  const { e, falas } = papo(vazio(), 'oi', '3', '2', '2')
  assert.equal(falas[1]!.texto, 'Oi! Qual serviço você quer?')
  assert.deepEqual(falas[1]!.opcoes!.map((o) => o.rotulo), ['Corte', 'Barba', 'Corte e barba', 'Sobrancelha'])
  assert.match(falas[3]!.texto, /R\$ 78, 1 h 15 min/)
  assert.equal(minha(e).servico, 'corte-barba')
  assert.equal(minha(e).duracao, 75)
})

test('pergunta de sim ou não é respondida antes de perguntar o serviço', () => {
  assert.match(papo(vazio(), 'tem horário hoje de tarde?').fim, /Hoje de tarde tem, sim\. Qual serviço você quer\?/)
  assert.match(papo(novo(), 'tem horário quinta?').fim, /Quinta já lotou/)
  assert.match(papo(vazio(), 'tem horário domingo?').fim, /O Nico não atende no domingo\. Qual serviço/)
})

test('tudo numa frase só pede confirmação antes de gravar', () => {
  const a = papo(vazio(), 'corte amanhã às 15h')
  assert.equal(minhas(a.e).length, 0)
  assert.match(a.fim, /Corte, amanhã, às 15h\. Posso marcar\?/)
  const b = papo(a.e, 'sim')
  assert.equal(minutoDe(minha(b.e).inicio), 900)
})

test('hora impossível: diz o porquê e oferece o mais perto', () => {
  assert.match(papo(vazio(), 'barba amanhã às 12h30').fim, /12h30 é o almoço do Nico\. Mais perto disso tem:/)
  assert.match(papo(vazio(), 'barba amanhã às 20h').fim, /das 9h às 19h/)
  assert.match(papo(vazio(), 'corte e barba amanhã às 18h30').fim, /não dá tempo: leva 1 h 15 min e fecha às 19h/)
  assert.match(papo(vazio(), 'barba hoje às 10h30').fim, /muito em cima: preciso de 1 h/)
  assert.match(papo(vazio(), 'barba hoje às 9h').fim, /já passou/)
  const cheio = bloquear(vazio(), { inicio: instante(terca + 1, 900), duracao: 60 }).estado
  const r = papo(cheio, 'barba amanhã às 15h15')
  assert.match(r.fim, /já tem gente/)
  assert.deepEqual(r.falas.at(-1)!.opcoes!.slice(0, 3).map((o) => o.rotulo), ['14h', '14h30', '16h'])
})

test('dia sem vaga leva à espera; quando o profissional cancela alguém, a vaga é oferecida', () => {
  const a = papo(novo(), 'barba quinta', '1')
  assert.match(a.fim, /Certo\. Se abrir vaga quinta, aviso por aqui\./)
  assert.deepEqual(a.e.espera, { servico: 'barba', dia: quinta })
  const alguem = doDia(a.e.marcacoes, quinta).find((m) => m.duracao >= 30)!
  const b = cancelarPeloProfissional(a.e, alguem.id)
  assert.match(b.falas[0]!.texto, /Abriu uma vaga quinta/)
  const c = papo(b.estado, 'quero')
  assert.equal(diaDe(minha(c.e).inicio), quinta)
  assert.equal(c.e.espera, null)
})

test('vaga pequena demais não é oferecida', () => {
  const a = papo(novo(), 'corte e barba quinta', '1')
  const curto = doDia(a.e.marcacoes, quinta).find((m) => m.duracao < 75)!
  const b = cancelarPeloProfissional(a.e, curto.id)
  assert.equal(b.falas.length, 0)
  assert.ok(b.estado.espera)
})

test('remarca: libera o antigo, grava o novo e não choca consigo mesmo', () => {
  const a = papo(vazio(), 'corte amanhã às 15h', 'sim', 'quero remarcar para amanhã às 15h30', 'sim')
  assert.equal(minhas(a.e).length, 1)
  assert.equal(minutoDe(minha(a.e).inicio), 930)
  assert.match(a.fim, /^Mudei!/)
  const b = papo(a.e, 'não vou conseguir, dá pra passar para sexta?', '1')
  assert.equal(diaDe(minha(b.e).inicio), terca + 3)
})

test('cancela, com confirmação, e desiste de cancelar', () => {
  const a = papo(vazio(), 'corte amanhã às 15h', 'sim', 'cancela')
  assert.equal(a.fim, 'Cancelar corte amanhã, às 15h?')
  assert.equal(minhas(papo(a.e, 'não').e).length, 1)
  const b = papo(a.e, '1')
  assert.equal(minhas(b.e).length, 0)
  assert.equal(b.e.avisos[0]!.tom, 'some')
  assert.match(papo(vazio(), 'cancela').fim, /Não achei horário seu/)
  assert.match(papo(vazio(), 'corte amanhã', 'cancela').fim, /Nada foi marcado/)
})

test('em cima da hora, mudar só com o profissional', () => {
  const a = papo(vazio(), 'corte hoje às 11h15', 'sim', 'cancela')
  assert.match(a.fim, /só o Nico pode mudar/)
  assert.equal(minhas(a.e).length, 1)
  assert.equal(a.e.perguntas.length, 1)
})

test('lembrete na véspera: adianta o relógio, confirma, remarca ou cancela', () => {
  const a = papo(vazio(), 'corte sexta às 15h', 'sim').e
  const p = proximoMarco(a)!
  assert.deepEqual(p, { em: instante(quinta, 18 * 60), tipo: 'vespera' })
  const b = avancar(a, p.em)
  assert.equal(b.estado.agora, p.em)
  assert.match(b.falas[0]!.texto, /^Oi! Lembrete de amanhã: corte às 15h\./)
  assert.deepEqual(proximoMarco(b.estado), { em: instante(terca + 3, 15 * 60 + 50), tipo: 'fim' }, 'depois do lembrete, só falta o atendimento')
  assert.equal(minha(papo(b.estado, '\u{1F44D}').e).confirmado, true)
  assert.equal(minhas(papo(b.estado, '3').e).length, 0)
  assert.match(papo(b.estado, '2').fim, /para que dia\?/)
  assert.equal(avancar(b.estado, a.agora).estado.agora, p.em, 'o relógio não volta')
})

test('pular vários dias faz tudo na ordem: lembrete na véspera, agradecimento depois do atendimento', () => {
  const a = papo(vazio(), 'corte sexta às 15h', 'sim').e, b = avancar(a, instante(terca + 4, 600))
  assert.deepEqual(b.falas.map((f) => f.em), [instante(quinta, 18 * 60), instante(terca + 3, 15 * 60 + 50)])
  assert.match(b.falas[1]!.texto, /agradece a visita\. Como foi\?/)
  assert.equal(proximoMarco(b.estado), null)
  assert.match(papo(b.estado, '1').fim, /^Obrigado por contar! O Nico vai ler/)
  assert.match(papo(b.estado, 'atrasou um pouco').e.avisos[0]!.texto, /atrasou um pouco/)
})

test('o horário oferecido some enquanto a pessoa pensa', () => {
  const a = conversar(vazio(), 'corte amanhã'), primeira = a.falas[1]!.opcoes![0]!.acao
  assert.ok(primeira.t === 'hora')
  const b = encaixar(a.estado, { quem: 'Olga', servico: 'corte', inicio: primeira.inicio })
  assert.equal(b.recusa, undefined)
  const c = conversar(b.estado, '1')
  assert.match(c.falas[1]!.texto, /acabou de sair/)
  assert.equal(minhas(c.estado).length, 0)
})

test('profissional: encaixe no almoço passa, em cima de outro não; bloqueio também respeita quem está marcado', () => {
  const e = vazio(), almoco = instante(terca, 12 * 60 + 15)
  const a = encaixar(e, { quem: '', servico: 'barba', inicio: almoco })
  assert.equal(a.estado.marcacoes[0]!.quem, 'Cliente novo')
  assert.equal(encaixar(a.estado, { quem: 'Igor', servico: 'barba', inicio: almoco + 15 }).recusa?.por, 'ocupado')
  assert.equal(bloquear(a.estado, { inicio: almoco, duracao: 60 }).recusa?.por, 'ocupado')
  const b = bloquear(e, { inicio: instante(terca, 14 * 60), duracao: 300 }).estado
  assert.deepEqual(horariosLivres(NEGOCIOS.barbearia, ocupados(b), b.agora, terca, 30, { de: 720, ate: 1440 }).map(minutoDe), [780, 795, 810])
  assert.equal(desbloquear(b, b.bloqueios[0]!.id).estado.bloqueios.length, 0)
  assert.equal(e.marcacoes.length, 0, 'o estado de antes não muda')
})

test('profissional cancela o horário de quem visita: avisa e oferece outro', () => {
  const a = papo(vazio(), 'corte amanhã às 15h', 'sim').e, b = cancelarPeloProfissional(a, minha(a).id)
  assert.match(b.falas[0]!.texto, /O Nico não vai poder atender amanhã, às 15h/)
  assert.match(papo(b.estado, '1').fim, /Que dia fica bom|Para que dia/)
})

test('o que não sabe, não inventa: pergunta ao profissional e a resposta volta', () => {
  const a = papo(novo(), 'tem estacionamento?')
  assert.equal(a.fim, 'Oi! Essa eu não sei responder. Perguntei para o Nico.')
  assert.equal(a.e.perguntas[0]!.texto, 'tem estacionamento?')
  const b = responder(a.e, a.e.perguntas[0]!.id, ' Tem, na frente. ')
  assert.deepEqual([b.falas[0]!.de, b.falas[0]!.texto, b.estado.perguntas.length], ['profissional', 'Tem, na frente.', 0])
  const c = papo(novo(), 'meu gato subiu no telhado')
  assert.match(c.fim, /Não entendi essa/)
  assert.match(papo(c.e, 'miau').fim, /Continuo sem entender/)
})

test('quer remarcar o que não existe: marca um novo com o que já disse', () => {
  const { falas, fim } = papo(vazio(), 'quero remarcar para sexta às 10h')
  assert.match(falas[1]!.texto, /ainda não tem horário marcado, então vou marcar um novo/)
  assert.match(fim, /Qual serviço você quer/)
})

test('dúvida no meio da conversa não perde o fio', () => {
  const { e, falas } = papo(vazio(), 'corte amanhã', 'aceita pix?')
  assert.match(falas.at(-2)!.texto, /Pix/)
  assert.match(falas.at(-1)!.texto, /Qual horário\?/)
  assert.equal(minhas(papo(e, '1').e).length, 1)
})

test('número fora da lista, hora digitada seca e "o mais cedo"', () => {
  assert.match(papo(vazio(), 'corte amanhã', '9').fim, /amanhã, às 9h\. Posso marcar/)
  assert.match(papo(vazio(), 'oi', '9').fim, /Responda de 1 a 4/)
  assert.match(papo(vazio(), 'corte', 'o mais cedo que tiver').fim, /O mais cedo é hoje, às 11h15, corte/)
})

test('expediente por extenso', () => {
  assert.equal(expedienteFalado(NEGOCIOS.barbearia), 'Terça a sexta, das 9h às 19h. Sábado, das 8h às 16h. Tem pausa para almoço das 12h às 13h.')
  assert.equal(expedienteFalado(NEGOCIOS.violao), 'Segunda a quinta, das 13h às 21h. Sexta, das 13h às 18h. Sábado, das 9h às 13h. Tem pausa para lanche das 18h às 18h30.')
})

test('frases prontas sempre são entendidas (menos a do estacionamento, que é de propósito)', () => {
  for (const id of ORDEM) for (const antes of [[], ['oi'], ['oi', '1'], ['oi', '1', '1'], ['oi', '1', '1', '1']]) {
    const { e } = papo(novo(id), ...antes)
    for (const f of frasesProntas(e)) {
      const r = papo(e, f)
      if (f !== 'tem estacionamento?') assert.doesNotMatch(r.falas.slice(1).map((x) => x.texto).join(' '), /não entendi|sem entender|não sei responder/i, `${id}: ${antes.join(' > ')} > ${f}`)
    }
  }
})

test('trezentas conversas ao acaso: nunca dois no mesmo horário, nunca fora da regra, nunca fala vazia', () => {
  let s = 99
  const acaso = (n: number) => { s = (s * 48271) % 2147483647; return s % n }
  const frases = ['oi', '1', '2', '3', '4', '5', 'sim', 'não', 'cancela', 'quero remarcar', 'amanhã às 15h', 'hoje de tarde', 'sábado', 'domingo', 'dia 20 às 10h', 'semana que vem', 'tanto faz', 'outro dia', 'outro horário', 'lá pelas 14h', 'depois das 16h', 'quanto custa?', 'miau', 'tem wifi?', 'me avisa se abrir vaga', 'que horas é o meu?', 'barba', 'unha', 'aula', 'obrigado', 'meio-dia']
  for (let c = 0; c < 300; c++) {
    const id = ORDEM[c % 3]!, n = NEGOCIOS[id]
    let e = novo(id)
    for (let k = 0; k < 14; k++) {
      const antes = new Set(minhas(e).map((m) => m.id)), o = acaso(12)
      const r = o < 9 ? conversar(e, frases[acaso(frases.length)]!)
        : o === 9 ? encaixar(e, { quem: 'X', servico: n.servicos[acaso(n.servicos.length)]!.id, inicio: e.foco * 1440 + 480 + acaso(48) * 15 })
        : o === 10 ? cancelarPeloProfissional(e, e.marcacoes[acaso(e.marcacoes.length)]!.id)
        : avancar(e, e.agora + acaso(4) * 240)
      const agora = r.estado.agora
      e = r.estado
      assert.ok(semChoque(ocupados(e)))
      assert.ok(r.falas.every((f) => f.texto.trim() && !/undefined|null|NaN|\u2014/.test(f.texto)), JSON.stringify(r.falas))
      for (const m of minhas(e).filter((m) => !antes.has(m.id))) {
        const t = turnoDoDia(n, diaDe(m.inicio))!, p = pausaDoDia(n, diaDe(m.inicio)), de = minutoDe(m.inicio)
        assert.ok(de >= t.abre && de + m.duracao <= t.fecha && !(p && de < p.ate && p.de < de + m.duracao) && m.inicio >= agora + n.antecedencia)
        assert.equal(m.duracao, servicoDe(n, m.servico).minutos)
      }
    }
  }
  assert.ok(diaCheio(NEGOCIOS.barbearia, ocupados(novo()), novo().agora, quinta, 15))
})
