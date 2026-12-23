import assert from 'node:assert/strict'
import { test } from 'node:test'
import { COMECE, EU, idade, TECNOLOGIAS } from './eu.ts'
import { emLinha, sobreHtml } from './partes.ts'
import { projeto, PROJETOS } from './projetos.ts'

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
test('o Sobre diz o cargo, as tecnologias e como falar comigo', () => {
  const html = sobreHtml(new Date())
  for (const t of [EU.cargo, EU.linkedin, EU.github, ...TECNOLOGIAS.flatMap(([, quais]) => quais)]) assert.ok(html.includes(t), t)
  for (const [id] of COMECE) assert.ok(projeto(id), id)
})
test('todo projeto diz do que é feito', () => {
  for (const p of PROJETOS) assert.ok(p.pilha.length > 1, p.id)
  assert.equal(emLinha(['React', 'Node.js', 'SQL']), 'React, Node.js e SQL')
})
