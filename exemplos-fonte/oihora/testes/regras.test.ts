import assert from 'node:assert/strict'
import test from 'node:test'
import { DIA_CHEIO, doDia, semChoque, semear, comecoDaCena } from '../src/agenda.ts'
import { NEGOCIOS, ORDEM, pausaDoDia, turnoDoDia } from '../src/negocios.ts'
import { conflito, diaCheio, diasComVaga, horariosLivres, maisPerto, minutosLivres, momentoDoLembrete, type Ocupado, recusaAoCliente, recusaAoEncaixe, sugerir, trechosLivres } from '../src/regras.ts'
import { dataDoDia, diaDaData, diaDaSemana, diaDe, diaFalado, diaValido, duracaoFalada, feriado, horaFalada, instante, minutoDe } from '../src/tempo.ts'

const n = NEGOCIOS.barbearia
const quarta = diaDaData(2027, 1, 13), quinta = quarta + 1, sabado = quarta + 3, domingo = quarta + 4
const as = (dia: number, h: number, m = 0) => instante(dia, h * 60 + m)
const oc = (inicio: number, duracao: number, id = 'x'): Ocupado => ({ id, inicio, duracao })
const agora = as(quarta, 10)
const por = (inicio: number, minutos = 45, lista: Ocupado[] = [], menos?: string) => recusaAoCliente(n, lista, agora, inicio, minutos, menos)?.por ?? null

test('calendário: dia da semana, ida e volta e data que não existe', () => {
  assert.equal(diaDaSemana(quarta), 3)
  assert.equal(diaDaSemana(0), 4)
  assert.equal(diaDaSemana(-1), 3)
  assert.deepEqual(dataDoDia(diaDaData(2028, 2, 29)), { ano: 2028, mes: 2, dia: 29 })
  assert.equal(diaValido(2027, 2, 29), null)
  assert.equal(diaValido(2027, 13, 1), null)
})

test('fala do dia e da hora', () => {
  assert.equal(horaFalada(570), '9h30')
  assert.equal(horaFalada(540), '9h')
  assert.equal(duracaoFalada(75), '1 h 15 min')
  assert.equal(diaFalado(quinta, quarta), 'amanhã')
  assert.equal(diaFalado(sabado, quarta), 'sábado')
  assert.equal(diaFalado(quarta + 7, quarta), 'quarta, 20 de janeiro')
})

test('conflito: sobrepor bate, encostar não', () => {
  const lista = [oc(as(quinta, 10), 45)]
  assert.ok(conflito(lista, as(quinta, 10, 30), 30))
  assert.ok(conflito(lista, as(quinta, 9, 30), 45))
  assert.ok(conflito(lista, as(quinta, 9), 180), 'um que engole o outro')
  assert.equal(conflito(lista, as(quinta, 10, 45), 30), undefined)
  assert.equal(conflito(lista, as(quinta, 9, 30), 30), undefined)
  assert.equal(conflito(lista, as(quinta, 10), 45, 'x'), undefined, 'quem remarca não bate em si mesmo')
})

test('expediente: abre, fecha e a duração precisa caber inteira', () => {
  assert.equal(por(as(quinta, 9)), null)
  assert.equal(por(as(quinta, 8, 45)), 'fora')
  assert.equal(por(as(quinta, 18, 15)), null)
  assert.equal(por(as(quinta, 18, 30)), 'fora', '45 min não cabem até as 19h')
  assert.equal(por(as(domingo, 10)), 'fechado')
  assert.equal(por(as(sabado, 15, 30)), 'fora', 'sábado fecha às 16h')
})

test('almoço: nem começa nem atravessa, e não existe no sábado', () => {
  assert.equal(por(as(quinta, 12)), 'pausa')
  assert.equal(por(as(quinta, 11, 30)), 'pausa', 'atravessa o meio-dia')
  assert.equal(por(as(quinta, 11, 15)), null)
  assert.equal(por(as(quinta, 13)), null)
  assert.equal(por(as(sabado, 12)), null)
  assert.equal(pausaDoDia(n, sabado), null)
})

test('antecedência, passado, horizonte e feriado', () => {
  assert.equal(por(as(quarta, 9)), 'passado')
  assert.equal(por(as(quarta, 10, 45)), 'em-cima')
  assert.equal(por(as(quarta, 11)), null)
  assert.equal(por(as(quarta + 21, 10)), null)
  assert.equal(por(as(quarta + 22, 10)), 'longe')
  const natal = diaDaData(2027, 12, 25)
  assert.equal(feriado(natal), 'Natal')
  assert.equal(recusaAoCliente(n, [], as(natal - 3, 10), as(natal, 10), 30)?.por, 'feriado')
  assert.equal(turnoDoDia(n, natal), null)
})

test('encaixe passa por cima do almoço e do expediente, nunca por cima de outro', () => {
  assert.equal(recusaAoEncaixe([], agora, as(quarta, 12, 15), 30), null)
  assert.equal(recusaAoEncaixe([], agora, as(domingo, 7), 30), null)
  assert.equal(recusaAoEncaixe([], agora, as(quarta, 9), 30)?.por, 'passado')
  assert.equal(recusaAoEncaixe([], agora, as(quarta, 23, 50), 30)?.por, 'fora')
  assert.equal(recusaAoEncaixe([oc(as(quarta, 15), 45)], agora, as(quarta, 15, 30), 30)?.por, 'ocupado')
})

test('horários livres: respeitam passo, faixa, vizinhos e almoço', () => {
  const lista = [oc(as(quinta, 9), 120), oc(as(quinta, 14), 300)]
  assert.deepEqual(horariosLivres(n, lista, agora, quinta, 45).map((i) => horaFalada(minutoDe(i))), ['11h', '11h15', '13h', '13h15'])
  assert.deepEqual(horariosLivres(n, lista, agora, quinta, 45, { de: 720, ate: 1080 }).map((i) => minutoDe(i)), [780, 795])
  assert.deepEqual(horariosLivres(n, [], agora, domingo, 15), [])
})

test('dia cheio depende da duração; dia fechado não é dia cheio', () => {
  const lista = [oc(as(quinta, 9), 180, 'a'), oc(as(quinta, 13), 345, 'b')]
  assert.equal(diaCheio(n, lista, agora, quinta, 45), true)
  assert.equal(diaCheio(n, lista, agora, quinta, 15), false)
  assert.equal(diaCheio(n, lista, agora, quinta, 45, 'a'), false, 'sem contar o que se remarca')
  assert.equal(diaCheio(n, [], agora, domingo, 15), false)
  assert.deepEqual(diasComVaga(n, lista, agora, quinta, 45, 2).map((d) => d.dia), [quinta + 1, sabado])
})

test('sugestões: poucas, espalhadas, em ordem e sempre tiradas dos livres', () => {
  const livres = horariosLivres(n, [], agora, quinta, 45), s = sugerir(livres, [], 45, 4)
  assert.equal(s.length, 4)
  assert.ok(s.every((i) => livres.includes(i)))
  assert.ok(s.every((i, k) => !k || i - s[k - 1]! >= 45))
  assert.deepEqual(sugerir(livres.slice(0, 2), [], 45, 4), livres.slice(0, 1), '9h e 9h15 são a mesma escolha')
  assert.deepEqual(maisPerto(livres, as(quinta, 12, 30), 2).map(minutoDe), [780, 810])
})

test('lembrete: véspera, no dia, ou nenhum', () => {
  assert.equal(momentoDoLembrete(n, as(quarta, 10), as(quinta, 15)), as(quarta, 18))
  assert.equal(momentoDoLembrete(n, as(quarta, 18, 30), as(quinta, 15)), as(quinta, 13))
  assert.equal(momentoDoLembrete(n, as(quarta, 10), as(quarta, 15)), as(quarta, 13))
  assert.equal(momentoDoLembrete(n, as(quarta, 10), as(quarta, 12, 15)), null)
})

test('trechos livres descontam gente, almoço e o que já passou', () => {
  const t = trechosLivres(n, [oc(as(quarta, 14), 60)], agora, quarta)
  assert.deepEqual(t.map((x) => [minutoDe(x.de), minutoDe(x.ate)]), [[600, 720], [780, 840], [900, 1140]])
  assert.equal(minutosLivres(t), 420)
  assert.deepEqual(trechosLivres(n, [], agora, domingo), [])
})

test('agenda semeada, em 400 dias de começo e nos três negócios: sem choque, dentro do turno, fora da pausa', () => {
  for (const id of ORDEM) for (let d = 0; d < 400; d += 8) {
    const neg = NEGOCIOS[id], inicio = comecoDaCena(neg, quarta + d), hoje = diaDe(inicio), { marcacoes, bloqueios } = semear(id, inicio)
    assert.ok(turnoDoDia(neg, hoje) && turnoDoDia(neg, hoje + 1), 'hoje e amanhã abrem')
    assert.ok(semChoque([...marcacoes, ...bloqueios]), `${id} ${d}`)
    for (const m of marcacoes) {
      const t = turnoDoDia(neg, diaDe(m.inicio))!, p = pausaDoDia(neg, diaDe(m.inicio)), de = minutoDe(m.inicio), ate = de + m.duracao
      assert.ok(de >= t.abre && ate <= t.fecha && !(p && de < p.ate && p.de < ate))
    }
    const menor = Math.min(...neg.servicos.map((s) => s.minutos)), todos = [...marcacoes, ...bloqueios]
    const abertos: number[] = []
    for (let x = hoje; abertos.length <= DIA_CHEIO; x++) if (turnoDoDia(neg, x)) abertos.push(x)
    assert.ok(diaCheio(neg, todos, inicio, abertos[DIA_CHEIO]!, menor), `${id}: o dia cheio está cheio`)
    assert.ok(doDia(marcacoes, hoje).length > 0)
  }
})

test('hoje e amanhã têm movimento e também escolha', () => {
  for (const id of ORDEM) for (let d = 0; d < 60; d++) {
    const neg = NEGOCIOS[id], inicio = comecoDaCena(neg, quarta + d), hoje = diaDe(inicio), { marcacoes, bloqueios } = semear(id, inicio)
    for (const s of neg.servicos) {
      const amanha = horariosLivres(neg, [...marcacoes, ...bloqueios], inicio, hoje + 1, s.minutos)
      assert.ok(sugerir(amanha, [], s.minutos, 4).length >= (s.minutos > 100 ? 1 : 2), `${id}, ${s.id}, dia ${d}: ${amanha.length}`)
    }
    assert.ok(doDia(marcacoes, hoje + 1).length >= 2)
  }
})
