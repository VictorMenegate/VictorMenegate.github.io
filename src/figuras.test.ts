import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FIGURAS } from './figuras.ts'
import { PROJETOS } from './projetos.ts'

test('há uma constelação para cada projeto, na mesma lista', () => {
  assert.deepEqual(FIGURAS.map((f) => f.id).sort(), PROJETOS.map((p) => p.id).sort())
})
for (const f of FIGURAS) test(`${f.id}: estrelas no quadro, separadas e todas ligadas`, () => {
  assert.ok(f.estrelas.length >= 8 && f.estrelas.length <= 18)
  assert.ok(f.estrelas.some((e) => e[2] === 1) && f.estrelas.some((e) => e[2] === 3))
  for (const [x, y] of f.estrelas) assert.ok(x >= 0 && x <= 400 && y >= 0 && y <= 400)
  f.estrelas.forEach((a, i) => f.estrelas.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 40)))
  const pares = f.linhas.map(([a, b]) => [Math.min(a, b), Math.max(a, b)].join())
  assert.equal(new Set(pares).size, pares.length)
  const viz = new Map<number, number[]>()
  for (const [a, b] of f.linhas) { assert.ok(a !== b && f.estrelas[a] && f.estrelas[b]); viz.set(a, [...viz.get(a) ?? [], b]); viz.set(b, [...viz.get(b) ?? [], a]) }
  const vistos = new Set([0]), fila = [0]
  while (fila.length) for (const v of viz.get(fila.pop()!) ?? []) if (!vistos.has(v)) { vistos.add(v); fila.push(v) }
  assert.equal(vistos.size, f.estrelas.length)
})
