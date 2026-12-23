import assert from 'node:assert/strict'
import test from 'node:test'
import { entender, normalizar } from '../src/entender.ts'
import { NEGOCIOS, type NegocioId } from '../src/negocios.ts'
import { diaDaData } from '../src/tempo.ts'

const quarta = diaDaData(2027, 1, 13)
type Esperado = { i?: string; s?: string | null; d?: number | null; h?: number | null; f?: [number, number] | null; o?: number | null; a?: number; certo?: boolean }
const confere = (negocio: NegocioId, casos: [string, Esperado][]) => {
  for (const [frase, q] of casos) {
    const x = entender(frase, NEGOCIOS[negocio], quarta), onde = `"${frase}" -> ${JSON.stringify({ ...x, servico: x.servico?.id })}`
    if (q.i !== undefined) assert.equal(x.intencao, q.i, onde)
    if (q.s !== undefined) assert.equal(x.servico?.id ?? null, q.s, onde)
    if (q.d !== undefined) assert.equal(x.dia === null ? null : x.dia - quarta, q.d, onde)
    if (q.a !== undefined) assert.equal(x.aPartirDe! - quarta, q.a, onde)
    if (q.h !== undefined) assert.equal(x.hora?.minuto ?? null, q.h, onde)
    if (q.certo !== undefined) assert.equal(x.hora?.certo, q.certo, onde)
    if (q.f !== undefined) assert.deepEqual(x.faixa && [x.faixa.de, x.faixa.ate], q.f, onde)
    if (q.o !== undefined) assert.equal(x.opcao, q.o, onde)
  }
}

test('normaliza abreviação, acento e letra trocada', () => {
  assert.equal(normalizar('Vc tem HORÁRIO amanhã?'), 'voce tem horario amanha')
  assert.equal(normalizar('hj dá pra ir?'), 'hoje da para ir')
  assert.equal(normalizar('quero remacar'), 'quero remarcar')
  assert.equal(normalizar('amanah às 15:30'), 'amanha as 15:30')
})

test('dias', () => confere('barbearia', [
  ['tem horário amanhã de tarde?', { i: 'marcar', d: 1, f: [720, 1080], h: null }],
  ['amanhã de manhã', { d: 1, f: [0, 720] }],
  ['depois de amanhã', { d: 2 }],
  ['tem hoje?', { i: 'marcar', d: 0 }],
  ['sexta', { i: 'marcar', d: 2 }],
  ['sexta que vem', { d: 9 }],
  ['quarta', { d: 7 }],
  ['sábado de manhã', { d: 3, f: [0, 720] }],
  ['segunda-feira', { d: 5, o: null }],
  ['dia 20', { d: 7 }],
  ['dia 5', { d: 23 }],
  ['15/01', { d: 2 }],
  ['20 de janeiro às 15h', { d: 7, h: 900 }],
  ['semana que vem', { i: 'marcar', d: null, a: 5 }],
  ['quinta da semana que vem', { d: 8 }],
  ['fim de semana', { d: 3 }],
]))

test('horas', () => confere('barbearia', [
  ['corte amanhã às 15h', { s: 'corte', d: 1, h: 900, certo: true }],
  ['amanhã às 3 da tarde', { h: 900 }], ['amanhã as 3', { h: 900 }], ['3 e meia da tarde', { h: 930 }],
  ['15:30', { h: 930 }], ['15h30', { h: 930 }], ['às 10', { h: 600 }], ['meio-dia', { h: 720 }], ['às dez da manhã', { h: 600 }],
  ['lá pelas 14h', { h: 840, certo: false }], ['umas 4 da tarde', { h: 960, certo: false }],
  ['depois das 16h', { f: [960, 1440], h: null }], ['antes das 11', { f: [0, 660], h: null }], ['a partir das 5 da tarde', { f: [1020, 1440] }],
  ['entre 14h e 16h', { f: [840, 960], h: null }], ['das 14 às 16', { f: [840, 960] }],
  ['no fim da tarde', { f: [960, 1440] }], ['bem cedinho', { f: [0, 660] }], ['de noite', { f: [1080, 1440] }],
  ['boa tarde, tem horário de manhã?', { i: 'marcar', f: [0, 720] }],
  ['boa noite', { i: 'oi', f: null }],
]))

test('intenções', () => confere('barbearia', [
  ['oi', { i: 'oi' }], ['Bom dia!', { i: 'oi' }], ['quero remarcar', { i: 'remarcar' }], ['cancela', { i: 'cancelar' }], ['preciso desmarcar', { i: 'cancelar' }],
  ['não vou conseguir ir amanhã', { i: 'cancelar', d: 1 }], ['dá pra passar para sexta?', { i: 'remarcar', d: 2 }], ['queria mudar meu horário', { i: 'remarcar' }],
  ['quanto custa a barba?', { i: 'preco', s: 'barba' }], ['qual o valor do corte', { i: 'preco', s: 'corte' }], ['quanto tempo demora?', { i: 'duracao' }],
  ['onde fica?', { i: 'endereco' }], ['aceita pix?', { i: 'pagamento' }], ['que horas abre?', { i: 'funcionamento' }], ['vocês atendem no domingo?', { i: 'funcionamento', d: 4 }],
  ['que horas é o meu?', { i: 'meus' }], ['quando é meu corte mesmo', { i: 'meus' }], ['me avisa se abrir vaga sábado', { i: 'espera', d: 3 }],
  ['quero falar com o Nico', { i: 'pessoa' }], ['valeu!', { i: 'obrigado' }], ['sim', { i: 'sim' }], ['pode marcar', { i: 'sim' }], ['confirmo', { i: 'sim' }], ['\u{1F44D}', { i: 'sim' }],
  ['não', { i: 'nao' }], ['agora não', { i: 'nao' }], ['tanto faz', { i: 'tanto-faz' }], ['o mais cedo que tiver', { i: 'tanto-faz' }], ['outro dia', { i: 'outro-dia' }],
  ['tem estacionamento?', { i: 'nada' }], ['asdf qwer', { i: 'nada' }], ['meu gato subiu no telhado', { i: 'nada' }],
]))

test('serviços: ganha o que explica mais da frase', () => {
  confere('barbearia', [['corte e barba amanhã', { s: 'corte-barba', d: 1 }], ['cabelo e a barba', { s: 'corte-barba' }], ['queria cortar o cabelo', { s: 'corte' }], ['fazer a sobrancelha', { s: 'sobrancelha' }], ['só a barba', { s: 'barba' }]])
  confere('unhas', [['pé e mão sábado', { s: 'pe-e-mao', d: 3 }], ['quero fazer a mão', { s: 'manicure' }], ['unha do pé', { s: 'pedicure' }], ['quanto fica o gel?', { i: 'preco', s: 'gel' }]])
  confere('violao', [
    ['aula de 1 hora amanhã às 19h', { s: 'aula-1h', d: 1, h: 1140 }], ['aula de 30 min', { s: 'aula-30', h: null, o: null }], ['meia hora de aula hoje', { s: 'aula-30', d: 0 }],
    ['nunca toquei, dá para fazer uma aula teste?', { i: 'marcar', s: 'experimental' }], ['tem aula amanhã de noite?', { s: 'aula-1h', d: 1, f: [1080, 1440] }],
  ])
})

test('número da opção', () => confere('barbearia', [['2', { o: 2 }], ['a 3', { o: 3 }], ['opção 1', { o: 1 }], ['pode ser a 2', { o: 2 }], ['a primeira', { o: 1 }], ['a última', { o: -1 }], ['quero às 10', { o: null, h: 600 }], ['2 por favor', { o: 2 }]]))
