import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROJETOS, REGIOES } from './projetos.ts'
import { escreverRota, lerRota, rotaDaBusca } from './rota.ts'

test('rota vai e volta', () => {
  for (const h of ['#/', '#/indice', '#/sobre', '#/vitral', '#/regua-precos']) assert.equal(escreverRota(lerRota(h)), h)
  assert.deepEqual(lerRota('#/nao-existe'), { tela: 'ceu' })
  assert.deepEqual(lerRota(''), { tela: 'ceu' })
})
test('ganchos da busca', () => {
  assert.deepEqual(rotaDaBusca('?projeto=vitral'), { tela: 'projeto', id: 'vitral' })
  assert.equal(rotaDaBusca('?projeto=xis'), null)
})
test('31 projetos, todos com região, texto e telas, sem travessão', () => {
  assert.equal(PROJETOS.length, 31)
  for (const p of PROJETOS) {
    assert.ok(REGIOES.some((r) => r.id === p.regiao) && p.faz && p.uso && p.telas.length >= 2, p.id)
    assert.ok(!/\u2014|\u2013/.test(p.nome + p.faz + p.uso), p.id)
  }
})
