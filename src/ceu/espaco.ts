import { cubo, type Cubo, type GL } from './gl.ts'

/** Raio da esfera em que o universo é pintado, na medida das manchas: 1 unidade = 1 px com aproximação 1. */
export const RF = 1850
/** De onde se olha para o universo: colunas direita, cima e frente, e o dobro da distância focal em px. O fundo fica no infinito, então só a direção conta. */
export type Olhar = { m: Float32Array; dobro: number }

/** A Via Láctea dá a volta inteira, inclinada 32 graus: sobe para a direita na frente, desce nas costas. */
const VIA = 32 * Math.PI / 180
export const VIA_N = [-Math.sin(VIA), Math.cos(VIA), 0], VIA_T = [Math.cos(VIA), Math.sin(VIA), 0]
/** quanto a faixa serpenteia, em unidades, no ângulo a em volta dela */
const serpente = (a: number) => 190 * Math.sin(2 * a + .5) - 20
/** a direção de um ponto da faixa: ângulo em volta e distância dela, em unidades */
export function naVia(a: number, lado: number): [number, number, number] { const b = (serpente(a) + lado) / RF, c = Math.cos(b), s = Math.sin(b), [x, y] = VIA_T; return [c * Math.sin(a) * x + s * VIA_N[0], c * Math.sin(a) * y + s * VIA_N[1], c * Math.cos(a)] }

/** O universo pintado em volta de quem olha: seis faces prontas (src/atelie/universo.ts). Primeiro chega a versão leve; onde ela não basta, a nítida entra por cima. */
export class Espaco {
  private gl: GL
  base: Cubo; /** a versão seguinte, enquanto chega */ nitida: Cubo | null = null; /** quanto dela já aparece */ k = 0
  private nova: Cubo | null = null
  constructor(gl: GL) {
    this.gl = gl
    this.base = cubo(gl, 1)
    for (let i = 0; i < 6; i++) gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([225, 208, 142, 0])) // azul da noite, até a arte chegar
  }
  /** põe uma face, ou uma faixa dela a partir de y; só aparece quando as seis chegam */
  poe(i: number, face: ImageBitmap, y = 0) {
    const { gl } = this; this.nova ??= cubo(gl, face.width); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.nova.t); gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, face)
  }
  /** as seis chegaram: entram de uma vez, ou aos poucos por cima da versão leve */
  fecha(aosPoucos = false) {
    const { gl, nova } = this; if (!nova) return
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, nova.t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); this.nova = null
    if (aosPoucos) { this.nitida = nova; this.k = 0 } else { gl.deleteTexture(this.base.t); this.base = nova }
  }
  /** avança a troca; devolve se ainda falta */
  avanca(dt: number): boolean {
    if (!this.nitida) return false
    this.k += dt / .7; if (this.k >= 1) { this.gl.deleteTexture(this.base.t); this.base = this.nitida; this.nitida = null; this.k = 0 }
    return true
  }
}
