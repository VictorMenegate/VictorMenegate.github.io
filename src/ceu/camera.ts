import { direcao, RAIO, TETO, type Lugar } from './mapa.ts'

export type V3 = readonly [number, number, number]
/** x, y: para onde se olha, em unidades de mundo (longitude e latitude); z em px do aparelho por unidade de mundo, no meio da tela */
export type Vista = { x: number; y: number; z: number }

/** Na aproximação de referência o olho fica um pouco à frente do meio: é o que faz os planetas andarem mais que o fundo quando a vista gira. */
const OLHO = .20
/** Quanto da aproximação é lente; o resto é o olho andando na direção do que se olha. Para trás ele quase chega ao meio (RECUO) e não passa dele, senão o fundo andaria mais que os planetas. */
const LENTE = .56, RECUO = .94
/** distância do olho até a parede dos planetas, em raios, k vezes mais perto que a referência */
const distancia = (k: number) => Math.min(RECUO, (1 - OLHO) * k ** (LENTE - 1))

/**
 * O olho dentro da esfera. Projeção estereográfica: círculo continua círculo em qualquer canto da tela, só que maior na beira, e reta vira arco.
 * Medidas em raios da esfera; na tela, px do aparelho com y para baixo.
 */
export class Camera {
  olho: V3; dir: V3; cima: V3; frente: V3; l: number; a: number
  /** o dobro da distância focal, em px */
  dobro: number
  /** zc = aproximação de referência em px do aparelho; orbita = quanto a vista gira em volta do que está no meio da tela, em radianos (ponteiro) */
  constructor(v: Vista, l: number, a: number, zc: number, orbita = { x: 0, y: 0 }) {
    const D = distancia(v.z / zc), meio = direcao(v), lo = v.x / RAIO + orbita.x, la = -v.y / RAIO + orbita.y, cl = Math.cos(la), sl = Math.sin(la), co = Math.cos(lo), so = Math.sin(lo)
    this.l = l; this.a = a; this.dobro = 2 * v.z * RAIO * D
    this.frente = [cl * so, sl, cl * co]; this.dir = [co, 0, -so]; this.cima = [-sl * so, cl, -sl * co]
    this.olho = [meio[0] - D * this.frente[0], meio[1] - D * this.frente[1], meio[2] - D * this.frente[2]]
  }
  /** de um ponto do espaço para os eixos do olho */
  private ve(p: V3) {
    const x = p[0] - this.olho[0], y = p[1] - this.olho[1], z = p[2] - this.olho[2], d = Math.hypot(x, y, z) || 1e-9, { dir: r, cima: u, frente: f } = this
    return { d, x: (x * r[0] + y * r[1] + z * r[2]) / d, y: (x * u[0] + y * u[1] + z * u[2]) / d, z: (x * f[0] + y * f[1] + z * f[2]) / d }
  }
  /** ponto na tela; k = px por radiano ali; z = cosseno do ângulo com a frente (negativo: às costas) */
  projeta(p: V3) { const c = this.ve(p), k = this.dobro / Math.max(1e-3, 1 + c.z); return { x: this.l / 2 + c.x * k, y: this.a / 2 - c.y * k, k, z: c.z, d: c.d } }
  /** a bola de raio r (em raios da esfera) em volta de p: o contorno dela na tela é um círculo de verdade */
  bola(p: V3, r: number) {
    const c = this.ve(p), lado = Math.hypot(c.x, c.y), t = Math.atan2(lado, c.z), ro = Math.asin(Math.min(.9999, r / c.d)), T = (x: number) => Math.tan(Math.min(1.5, x / 2)), a = T(t + ro), b = T(t - ro)
    const m = this.dobro * (a + b) / 2, ux = lado > 1e-6 ? c.x / lado : 0, uy = lado > 1e-6 ? c.y / lado : 0
    return { x: this.l / 2 + ux * m, y: this.a / 2 - uy * m, r: this.dobro * (a - b) / 2, z: c.z, d: c.d }
  }
  /** a direção, no céu, de um ponto da tela */
  aponta(x: number, y: number): V3 {
    const sx = (x - this.l / 2) / this.dobro, sy = -(y - this.a / 2) / this.dobro, r = sx * sx + sy * sy, k = 1 / (1 + r), a = 2 * sx * k, b = 2 * sy * k, c = (1 - r) * k, { dir: d, cima: u, frente: f } = this
    return [d[0] * a + u[0] * b + f[0] * c, d[1] * a + u[1] * b + f[1] * c, d[2] * a + u[2] * b + f[2] * c]
  }
  /** onde o olhar por um ponto da tela encosta na esfera dos planetas */
  toca(x: number, y: number): V3 {
    const w = this.aponta(x, y), o = this.olho, ow = o[0] * w[0] + o[1] * w[1] + o[2] * w[2], t = -ow + Math.sqrt(Math.max(0, ow * ow - (o[0] ** 2 + o[1] ** 2 + o[2] ** 2) + 1))
    return [o[0] + t * w[0], o[1] + t * w[1], o[2] + t * w[2]]
  }
  /** quanto o norte do céu aparece virado num ponto da tela, em radianos */
  tomba(p: V3, lugar: Lugar): number { const a = this.projeta(p), n = direcao({ x: lugar.x, y: lugar.y - .02 * RAIO }), e = Math.hypot(...p), b = this.projeta([n[0] * e, n[1] * e, n[2] * e]); return Math.atan2(b.x - a.x, a.y - b.y) }
  /** colunas direita, cima e frente, para o shader */
  matriz() { return new Float32Array([...this.dir, ...this.cima, ...this.frente]) }
}

/** de longe cabem uns 80 graus para cada lado, quase meia esfera */
export const longeMax = (l: number, a: number) => Math.max(l, a) / 3.36 / (RAIO * RECUO)

const volta = (r: number) => r - 2 * Math.PI * Math.round(r / (2 * Math.PI))
/**
 * Gira a vista até o ponto agarrado `g` (na esfera) aparecer em (x, y) da tela: o céu anda preso ao dedo.
 * Perto do polo a longitude dispara, então cada passo tem limite. `olho` faz a câmera de uma vista. Devolve falso quando ela bateu no teto e o ponto escapou.
 */
export function prende(v: Vista, g: V3, x: number, y: number, olho: (v: Vista) => Camera): boolean {
  const lo = (p: V3) => Math.atan2(p[0], p[2]), la = (p: V3) => Math.asin(Math.max(-1, Math.min(1, p[1])))
  for (let i = 0; i < 4; i++) {
    const p = olho(v).toca(x, y), dx = volta(lo(g) - lo(p)), dy = la(g) - la(p); if (Math.abs(dx) + Math.abs(dy) < 1e-5) return true
    v.x += Math.max(-.3, Math.min(.3, dx)) * RAIO
    const y1 = v.y - dy * RAIO / Math.max(.5, Math.cos(lo(p) - v.x / RAIO)); v.y = Math.max(-TETO, Math.min(TETO, y1))
    if (v.y !== y1) return false
  }
  return true
}
