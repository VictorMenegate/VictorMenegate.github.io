import assert from 'node:assert/strict'
import { test } from 'node:test'
import { idade } from './eu.ts'
import { sobreHtml } from './partes.ts'

test('a idade vira no dia do aniversário', () => {
  assert.equal(idade(new Date(2026, 11, 23)), 21)
  assert.equal(idade(new Date(2027, 9, 18, 23, 59)), 21)
  assert.equal(idade(new Date(2027, 9, 19)), 22)
  assert.equal(idade(new Date(2028, 0, 1)), 22)
})
test('o Sobre só mostra o que já foi preenchido', () => {
  const html = sobreHtml(new Date(2027, 9, 19))
  assert.match(html, /<span data-idade>22<\/span> anos/)
  assert.ok(!/undefined|mailto:"/.test(html))
})
