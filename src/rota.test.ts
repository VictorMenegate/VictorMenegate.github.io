import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROJETOS, REGIOES } from './projetos.ts'
import { cabecaHtml, descricaoDe, SITE, tituloDe } from './cabeca.ts'
import { deAntes, escreverRota, lerCaminho, rotaDaBusca, type Rota } from './rota.ts'

test('endereço vai e volta', () => {
  for (const c of ['/', '/projetos/', '/sobre/', '/projetos/vitral/', '/projetos/regua-precos/']) assert.equal(escreverRota(lerCaminho(c)!), c)
  assert.deepEqual(lerCaminho('/projetos/vitral/index.html'), { tela: 'projeto', id: 'vitral' })
  for (const c of ['/projetos/nao-existe/', '/exemplos/vitral/index.html', '/sobre/mim/', '/projetos/vitral/mais/']) assert.equal(lerCaminho(c), null, c)
})
test('link de antes, com #, leva à mesma tela', () => {
  assert.deepEqual(deAntes('#/wms-expedicao'), { tela: 'projeto', id: 'wms-expedicao' })
  assert.deepEqual(deAntes('#/indice'), { tela: 'indice' })
  for (const h of ['#/', '#/nao-existe']) assert.deepEqual(deAntes(h), { tela: 'ceu' })
  for (const h of ['', '#sobre-titulo']) assert.equal(deAntes(h), null)
})
test('cada endereço tem título, texto e imagem próprios', () => {
  const rotas: Rota[] = [{ tela: 'ceu' }, { tela: 'indice' }, { tela: 'sobre' }, ...PROJETOS.map((p): Rota => ({ tela: 'projeto', id: p.id }))]
  assert.equal(new Set(rotas.map(tituloDe)).size, rotas.length); assert.equal(new Set(rotas.map(descricaoDe)).size, rotas.length)
  for (const r of rotas) assert.ok(cabecaHtml(r).includes(`content="${SITE}${escreverRota(r)}"`) && !/undefined|\u2014/.test(cabecaHtml(r)), escreverRota(r))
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
