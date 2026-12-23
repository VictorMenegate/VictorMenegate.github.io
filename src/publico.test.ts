import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { LUGARES } from './ceu/mapa.ts'
import { PLANETAS } from './ceu/planetas.ts'
import { PROJETOS, ehProprio } from './projetos.ts'

const publico = join(import.meta.dirname, '../public')
test('cada projeto tem planeta, lugar no céu, miniatura, fotos das telas e capa do link', () => {
  assert.deepEqual(Object.keys(PLANETAS).sort(), PROJETOS.map((p) => p.id).sort())
  for (const p of PROJETOS) {
    assert.ok(LUGARES[p.id], `lugar de ${p.id}`)
    for (const f of [`planetas/${p.id}.webp`, `capas/${p.id}.jpg`, `telas/${p.id}/mini.webp`, ...p.telas.map((t) => `telas/${p.id}/${t}.webp`)]) assert.ok(existsSync(join(publico, f)), f)
  }
})
test('os exemplos feitos à mão estão no repositório', () => {
  for (const p of PROJETOS.filter(ehProprio)) assert.ok(existsSync(join(publico, 'exemplos', p.id, 'index.html')), p.id)
})
test('a arte do céu está completa', () => {
  const faces = [0, 1, 2, 3, 4, 5], nuvens = [0, 1, 2, 3, 4]
  for (const n of [...faces.flatMap((i) => [`universo-${i}`, `nitido-${i}`]), ...nuvens.map((i) => `nuvem-${i}`), ...PROJETOS.map((p) => `perto/${p.id}`), 'planetas', 'respingos', 'dia', 'nome', 'nome-em-pe']) assert.ok(existsSync(join(publico, 'arte', `${n}.webp`)), n)
})
