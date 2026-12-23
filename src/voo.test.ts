import assert from 'node:assert/strict'
import { test } from 'node:test'
import { amacia, voar } from './ceu/voo.ts'

test('o voo não desvia do caminho quando escreve na própria vista de partida', () => {
  const de = { x: -95, y: -230, z: 1.35 }, para = { x: 40, y: 60, z: .72 }, vista = { ...de }, v = voar(vista, para, 800)
  let antes = Infinity
  for (let i = 0; i <= 40; i++) {
    Object.assign(vista, v.em(amacia(i / 40)))
    const falta = Math.hypot(para.x - vista.x, para.y - vista.y)
    assert.ok(falta <= antes + 1e-6, `quadro ${i}: ${falta} depois de ${antes}`); antes = falta
  }
  assert.deepEqual(vista, para)
})
