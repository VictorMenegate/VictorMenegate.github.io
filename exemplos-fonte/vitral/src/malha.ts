// A malha do Vitral: cinco manchas de cor com grão, a mesma conta do app (malha.rs, rosto.rs e fundo_vivo.rs).
// Dela saem o logo, o rosto de cada bot e o fundo da janela. Tudo pintado uma vez, sem animação.
import { h } from './dom.ts'
import letra from './vitral-v.png'

type Cor = [number, number, number]
const CORES: Cor[] = [[0.09, 0.09, 0.09], [0.569, 0.773, 1], [0.227, 0.506, 0.965], [0.145, 0.388, 0.937], [0.102, 0.306, 0.855]]
const fracao = (x: number) => x - Math.floor(x)
const entre = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const suave = (de: number, ate: number, x: number) => { const t = entre((x - de) / (ate - de)); return t * t * (3 - 2 * t) }

function girar([r, g, b]: Cor, giro: number): Cor {
  if (!giro) return [r, g, b]
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2
  if (!d) return [r, g, b]
  const s = d / (1 - Math.abs(2 * l - 1)), t = fracao((M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6 + giro)
  const c = (n: number) => { const k = (n + t * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }
  return [c(0), c(8), c(4)]
}
function grao(x: number, y: number) {
  const p = fracao(x * 0.1031), q = fracao(y * 0.1031), d = p * (q + 33.33) + q * (p + 33.33) + p * (p + 33.33)
  return fracao((p + d + q + d) * (p + d))
}
/** Quanto de um retângulo de cantos redondos cobre o ponto, com a beirada macia. */
function cobertura(x: number, y: number, l: number, a: number, raio: number) {
  const dx = Math.abs(x - l / 2) - (l / 2 - raio), dy = Math.abs(y - a / 2) - (a / 2 - raio)
  return entre(0.5 - (Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - raio))
}

function pintarMalha(lado: number, segundos: number, raio: number, giro: number): ImageData {
  const t = segundos * 1.09, alcance = 0.45 + 0.35 * 0.35, cores = CORES.map((c) => girar(c, giro)), px = new Uint8ClampedArray(lado * lado * 4)
  const bolhas = cores.map((_, i) => [Math.sin(t * (0.21 + i * 0.071) + i * 2.4 + 1) * alcance, Math.cos(t * (0.17 + i * 0.093) + i * 1.7) * alcance] as const)
  const dx = 0.06 * Math.sin(t * 0.31) - 0.05, dy = 0.06 * Math.cos(t * 0.23)
  for (let l = 0; l < lado; l++) for (let c = 0; c < lado; c++) {
    const k = (l * lado + c) * 4, cobre = cobertura(c + 0.5, l + 0.5, lado, lado, raio)
    if (!cobre) continue
    const fx = c + 0.5, fy = lado - l - 0.5, qx = (fx / lado - 0.5) * 1.26 + dx, qy = (fy / lado - 0.5) * 1.26 + dy
    let total = 0.15; const soma = cores[0]!.map((v) => v * 0.15)
    cores.forEach((cor, i) => { const [bx, by] = bolhas[i]!, peso = Math.exp(-6 * ((qx - bx) ** 2 + (qy - by) ** 2)); total += peso; for (let n = 0; n < 3; n++) soma[n]! += cor[n]! * peso })
    const cor = soma.map((v) => (v / total - 0.5) * 1.37 + 0.5), luma = 0.299 * cor[0]! + 0.587 * cor[1]! + 0.114 * cor[2]!
    const vinheta = 1 - 0.54 * suave(0.35, 1, Math.hypot(fx / lado - 0.5, fy / lado - 0.5) * Math.SQRT2), ruido = (grao(fx + 17, fy + 31) - 0.5) * 0.22
    for (let n = 0; n < 3; n++) px[k + n] = entre((luma + (cor[n]! - luma) * 0.68 - 0.02) * vinheta + ruido) * 255
    px[k + 3] = cobre * 255
  }
  return new ImageData(px, lado, lado)
}

type Olhar = 'parado' | 'trabalhando' | 'esperando' | 'erro'
/** O rosto sai do id do bot: a fase da malha e o jeito dos olhos são sempre os mesmos para ele. */
function pintarRosto(lado: number, id: string, giro: number, olhar: Olhar): ImageData {
  let n = 0x811c9dc5
  for (const b of new TextEncoder().encode(id)) n = Math.imul(n ^ b, 0x01000193) >>> 0
  const parte = (k: number) => (((n << k) | (n >>> (32 - k))) & 0xff) / 255
  const afasta = 0.15 + 0.05 * parte(16), largura = 0.11 + 0.04 * parte(24), altura = 0.21 + 0.09 * parte(4)
  const [ml, ma, cy, desvio] = { parado: [largura / 2, altura / 2, 0.48, 0], trabalhando: [largura / 2, altura * 0.31, 0.56, 0.03], esperando: [largura * 0.62, largura * 0.74, 0.44, 0], erro: [largura * 0.66, largura * 0.17, 0.52, 0] }[olhar] as [number, number, number, number]
  const im = pintarMalha(lado, 4 + parte(8) * 60, lado * 0.3, giro)
  for (const cx of [0.5 - afasta + desvio, 0.5 + afasta + desvio]) {
    const x0 = (cx - ml) * lado, y0 = (cy - ma) * lado, l = ml * 2 * lado, a = ma * 2 * lado
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(lado, Math.ceil(y0 + a)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(lado, Math.ceil(x0 + l)); x++) {
      const c = cobertura(x + 0.5 - x0, y + 0.5 - y0, l, a, Math.min(l, a) / 2), k = (y * lado + x) * 4
      for (let i = 0; i < 3; i++) im.data[k + i] = im.data[k + i]! + (247 - im.data[k + i]!) * c
    }
  }
  return im
}

const guardados = new Map<string, ImageData>()
function tela(chave: string, lado: number, classe: string, pintar: (px: number) => ImageData) {
  const px = Math.round(lado * Math.min(3, Math.max(1, devicePixelRatio))), k = `${chave}|${px}`
  let im = guardados.get(k)
  if (!im) { im = pintar(px); guardados.set(k, im) }
  const c = h('canvas', { class: classe, 'aria-hidden': 'true', style: `width:${lado}px;height:${lado}px` })
  c.width = c.height = px
  c.getContext('2d')!.putImageData(im, 0, 0)
  return c
}
export const rosto = (id: string, giro: number, lado: number, olhar: Olhar = 'parado') => tela(`${id}${giro}${olhar}`, lado, 'rosto', (px) => pintarRosto(px, id, giro, olhar))
export const logo = (lado: number) => h('span', { class: 'logo-v', style: `--lado:${lado}px` }, tela('logo', lado, '', (px) => pintarMalha(px, 4, px * 0.45, 0)), h('img', { src: letra, alt: '', width: lado, height: lado }))

/** A cor do nome de um bot: a do destaque, girada como o rosto dele. */
export const corDoBot = (giro: number) => `hsl(${(((222 + giro * 360) % 360) + 360) % 360} 100% 72%)`

// ---------------------------------------------------------------- o fundo da janela

const hash = (x: number, y: number) => { x = fracao(x * 234.34); y = fracao(y * 435.345); const d = x * (x + 34.23) + y * (y + 34.23); return fracao((x + d) * (y + d)) }
const mistura = (a: number, b: number, t: number) => a + (b - a) * t
function ruido(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  return mistura(mistura(hash(ix, iy), hash(ix + 1, iy), ux), mistura(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux), uy)
}
function fbm(x: number, y: number) { let v = 0, a = 0.5; for (let i = 0; i < 5; i++) { v += a * ruido(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9.2; a *= 0.5 } return v }

/** A fumaça azul quase preta atrás da lista e em volta do cartão. */
export function fundo(): HTMLCanvasElement {
  const [l, a] = [108, 62], base = [3, 9, 38], claro = [13, 32, 86], rampa = [base.map((v) => v * 0.3), base.map((v) => v * 0.6), base, claro]
  const c = h('canvas', { class: 'fundo', 'aria-hidden': 'true' }); c.width = l; c.height = a
  const im = new ImageData(l, a), cg = Math.cos(2.55), sg = Math.sin(2.55)
  for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) {
    const px = ((x + 0.5) / l - 0.5) * (l / a) * 0.5, py = (0.5 - (y + 0.5) / a) * 0.5
    const X = cg * px + sg * py - 0.2, Y = -sg * px + cg * py + 0.38 + 0.12
    const qx = X + 2 * fbm(X, Y), qy = Y + 2 * fbm(X + 5.2, Y + 1.3)
    const f = entre(fbm(X + 3 * fbm(qx + 1.7, qy + 9.2) + 4014, Y + 3 * fbm(qx + 8.3, qy + 2.8) + 4014)) * 3
    const vinheta = 1 - 0.21 * suave(0.35, 1, Math.hypot((x + 0.5) / l - 0.5, (y + 0.5) / a - 0.5) * Math.SQRT2), k = (y * l + x) * 4
    for (let n = 0; n < 3; n++) {
      let v = rampa[0]![n]!
      for (let i = 1; i < 4; i++) v = mistura(v, rampa[i]![n]!, suave(0, 1, entre(f - (i - 1))))
      im.data[k + n] = ((v / 255 - 0.5) * 1.05 + 0.5) * vinheta * 255
    }
    im.data[k + 3] = 255
  }
  c.getContext('2d')!.putImageData(im, 0, 0)
  return c
}
