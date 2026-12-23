import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Camera, prende, type Vista } from './ceu/camera.ts'
import { direcao, GRAU, lugarDe, LUGARES, RAIO, separa, TETO, VOLTA } from './ceu/mapa.ts'
import { perto, PLANETAS } from './ceu/planetas.ts'
import { PROJETOS } from './projetos.ts'

const L = 1360, A = 860, ZC = .44, quase = (a: number, b: number, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) < e, `${m} ${a} e ${b}`)
const olho = (v: Vista) => new Camera(v, L, A, ZC)
const ids = PROJETOS.map((p) => p.id)

test('o que está no meio da vista aparece no meio da tela, no tamanho pedido', () => {
  for (const v of [{ x: 0, y: 0, z: .44 }, { x: 5200, y: -1300, z: .2 }, { x: -9000, y: 900, z: 3 }]) {
    const c = new Camera(v, L, A, ZC), p = c.projeta(direcao(v)); quase(p.x, L / 2); quase(p.y, A / 2); quase(p.k / p.d / RAIO, v.z, 1e-9)
  }
})
test('ida e volta: a tela aponta para o céu e o céu cai no mesmo ponto da tela', () => {
  const c = new Camera({ x: 700, y: -400, z: .5 }, L, A, ZC, { x: .05, y: -.03 })
  for (const [x, y] of [[10, 20], [680, 430], [1300, 840], [200, 700]]) { const p = c.projeta(c.toca(x, y)); quase(p.x, x, 1e-6); quase(p.y, y, 1e-6); quase(Math.hypot(...c.toca(x, y)), 1) }
})
test('girar em volta com o ponteiro não tira do lugar o que está no meio', () => {
  const v = { x: 300, y: 200, z: .44 }, c = new Camera(v, L, A, ZC, { x: .1, y: .06 }), p = c.projeta(direcao(v)); quase(p.x, L / 2); quase(p.y, A / 2)
})
test('dar a volta inteira traz a mesma vista', () => {
  const p = direcao(LUGARES.oihora), a = new Camera({ x: 100, y: 50, z: .44 }, L, A, ZC).projeta(p), b = new Camera({ x: 100 + VOLTA, y: 50, z: .44 }, L, A, ZC).projeta(p); quase(a.x, b.x, 1e-6); quase(a.y, b.y, 1e-6)
})
test('o céu anda preso ao dedo', () => {
  for (const [x0, y0, x1, y1] of [[680, 430, 300, 200], [200, 100, 900, 700], [1200, 800, 700, 300]]) {
    const v = { x: 4000, y: -500, z: .44 }, g = new Camera(v, L, A, ZC).toca(x0, y0)
    for (let i = 1; i <= 24; i++) assert.ok(prende(v, g, x0 + (x1 - x0) * i / 24, y0 + (y1 - y0) * i / 24, olho))
    const p = new Camera(v, L, A, ZC).projeta(g); assert.ok(Math.hypot(p.x - x1, p.y - y1) < 3, `escapou ${Math.hypot(p.x - x1, p.y - y1)}`)
  }
})
test('a vista não passa do teto, por mais que se puxe', () => {
  const v = { x: 0, y: 0, z: .44 }
  for (let i = 0; i < 60; i++) { const g = new Camera(v, L, A, ZC).toca(680, 100); prende(v, g, 680, 700, olho); assert.ok(Math.abs(v.y) <= TETO + 1e-9 && Number.isFinite(v.x)) }
  assert.ok(Math.abs(v.y) > TETO * .98)
})
test('a bola vira círculo: o contorno dela fica todo à mesma distância do centro', () => {
  const v = { x: 0, y: 0, z: .44 }, c = new Camera(v, L, A, ZC), l = LUGARES['interface-linux-windows'], p = direcao(l), r = .09, b = c.bola(p, r)
  // pontos do contorno: tangentes do olho à bola
  const w = [p[0] - c.olho[0], p[1] - c.olho[1], p[2] - c.olho[2]], d = Math.hypot(...w), n = w.map((x) => x / d), ro = Math.asin(r / d), t0 = [n[2], 0, -n[0]], m = Math.hypot(...t0), t = t0.map((x) => x / m), u = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = [0, 1, 2].map((k) => c.olho[k] + n[k] * Math.cos(ro) + (t[k] * Math.cos(a) + u[k] * Math.sin(a)) * Math.sin(ro)) as [number, number, number], s = c.projeta(q); quase(Math.hypot(s.x - b.x, s.y - b.y), b.r, 1e-6) }
})
test('há um planeta e um lugar para cada projeto', () => {
  assert.deepEqual(Object.keys(PLANETAS).sort(), [...ids].sort()); assert.deepEqual(Object.keys(LUGARES).sort(), [...ids].sort())
})
test('os planetas ficam espalhados e ao alcance da vista', () => {
  ids.forEach((a, i) => { assert.ok(Math.abs(LUGARES[a].y) < TETO - 5 * GRAU, a); ids.slice(i + 1).forEach((b) => assert.ok(separa(LUGARES[a], LUGARES[b]) > 28 * GRAU, `${a} e ${b}: ${(separa(LUGARES[a], LUGARES[b]) / GRAU).toFixed(1)} graus`)) })
})
test('nenhum planeta encosta em outro, de onde quer que se olhe, e sempre há algum à vista', () => {
  for (const z of [.2, .33, .44, .9]) for (let y = -60; y <= 60; y += 15) for (let x = -180; x < 180; x += 10) {
    const c = new Camera({ x: x * GRAU, y: y * GRAU, z }, L, A, ZC), t = ids.map((id) => { const w = perto(PLANETAS[id]), d = direcao(LUGARES[id]); return c.bola([d[0] / w, d[1] / w, d[2] / w], PLANETAS[id].raio / RAIO) }).filter((o) => o.z > -.2 && o.x > -o.r && o.y > -o.r && o.x < L + o.r && o.y < A + o.r)
    t.forEach((p, i) => t.slice(i + 1).forEach((q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > (p.r + q.r) * 1.5, `vista ${x},${y},${z}`)))
    if (z <= .44) assert.ok(t.length >= 1, `vazio em ${x},${y},${z}`)
  }
})
test('direção e lugar são o avesso um do outro', () => { for (const l of Object.values(LUGARES)) { const v = lugarDe(direcao(l)); quase(v.x, l.x, 1e-6); quase(v.y, l.y, 1e-6) } })
