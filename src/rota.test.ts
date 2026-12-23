import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROJETOS, REGIOES, vizinho } from './projetos.ts'
import { escreverRota, lerRota, rotaDaBusca } from './rota.ts'

test('rota vai e volta', () => {
  for (const h of ['#/', '#/indice', '#/sobre', '#/vitral', '#/regua-precos/exemplo']) assert.equal(escreverRota(lerRota(h)), h)
  assert.deepEqual(lerRota('#/nao-existe'), { tela: 'ceu' })
  assert.deepEqual(lerRota(''), { tela: 'ceu' })
})
test('ganchos da busca', () => {
  assert.deepEqual(rotaDaBusca('?projeto=vitral'), { tela: 'ficha', id: 'vitral' })
  assert.deepEqual(rotaDaBusca('?exemplo=oihora'), { tela: 'exemplo', id: 'oihora' })
  assert.equal(rotaDaBusca('?projeto=xis'), null)
})
test('vizinhos dão a volta', () => {
  assert.equal(vizinho(PROJETOS.at(-1)!.id, 1).id, PROJETOS[0].id)
  assert.equal(vizinho(PROJETOS[0].id, -1).id, PROJETOS.at(-1)!.id)
})
test('29 projetos, todos com região, texto e destino, sem travessão', () => {
  assert.equal(PROJETOS.length, 29)
  for (const p of PROJETOS) {
    assert.ok(REGIOES.some((r) => r.id === p.regiao) && p.faz && p.uso && (p.codigo || p.site) && p.telas.length >= 2, p.id)
    assert.ok(!/\u2014|\u2013/.test(p.nome + p.faz + p.uso), p.id)
  }
})
