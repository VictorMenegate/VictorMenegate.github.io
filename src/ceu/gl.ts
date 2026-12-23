export type GL = WebGL2RenderingContext
export type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }
export type Tex = { t: WebGLTexture; l: number; a: number; fb: WebGLFramebuffer | null }

let prontos = new Map<string, WebGLProgram>(), conferidos = new WeakSet<WebGLProgram>()
/** céu novo, placa nova: o que ficou por compilar era da outra */
export const esquece = () => { prontos = new Map(); conferidos = new WeakSet() }
/** manda compilar sem esperar: o driver trabalha em paralelo e ninguém trava a página */
export function adianta(gl: GL, vs: string, fs: string) {
  const p = gl.createProgram()!
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(tipo)!; gl.shaderSource(s, '#version 300 es\n' + fonte); gl.compileShader(s); gl.attachShader(p, s) }
  gl.linkProgram(p); prontos.set(vs + fs, p); return p
}
/** verdade quando o navegador desenha pelo processador, sem placa de vídeo */
export function semPlaca(gl: GL) { const x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) }
export type Fontes = [vs: string, fs: string][]
const dorme = (ms: number) => new Promise((ok) => setTimeout(ok, ms))
/** Espera a placa receber tudo o que foi mandado, sem segurar a página: qualquer pergunta feita antes disso trava quem pergunta. */
export async function espera(gl: GL, passo = 8) {
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return
  gl.flush(); do await dorme(passo); while (!gl.isContextLost() && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED)
  gl.deleteSync(s)
}
/** Compila uma lista e volta quando ela está pronta. `semPressa`: quem não sabe avisar que terminou (Firefox) ganha um tempo antes da pergunta, que ali trava a página. */
export async function compila(gl: GL, fontes: Fontes, semPressa = false) {
  const lista = fontes.map(([v, f]) => prontos.get(v + f) ?? adianta(gl, v, f)), x = gl.getExtension('KHR_parallel_shader_compile')
  await espera(gl, semPressa ? 40 : 8)
  if (!x) { if (semPressa) await dorme(1500) }
  else while (!gl.isContextLost() && lista.some((p) => !gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR))) await dorme(semPressa ? 60 : 8)
  // com a placa parada, conferir é de graça; no meio do desenho, cada conferência esperaria por ele
  for (const p of lista) if (gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.getUniformLocation(p, 'uT'); conferidos.add(p) }
}
export function programa(gl: GL, vs: string, fs: string): Prog {
  const p = prontos.get(vs + fs) ?? adianta(gl, vs, fs); prontos.delete(vs + fs)
  if (!conferidos.has(p) && !gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
    const s = gl.getAttachedShaders(p)!.find((x) => !gl.getShaderParameter(x, gl.COMPILE_STATUS)), log = (s && gl.getShaderInfoLog(s)) ?? gl.getProgramInfoLog(p) ?? '', n = Number(/0:(\d+)/.exec(log)?.[1] ?? 0)
    throw new Error(`${log.slice(0, 400)} | ${(s ? gl.getShaderSource(s) ?? '' : '').split('\n')[n - 1] ?? ''}`)
  }
  const mapa = new Map<string, WebGLUniformLocation | null>()
  return { p, u: (n) => { if (!mapa.has(n)) mapa.set(n, gl.getUniformLocation(p, n)); return mapa.get(n)! } }
}

type Op = { interno?: number; formato?: number; tipo?: number; repete?: boolean; mip?: boolean; dados?: TexImageSource; alvo?: boolean }
export function textura(gl: GL, l: number, a: number, op: Op = {}): Tex {
  const t = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, t)
  const interno = op.interno ?? gl.RGBA8, formato = op.formato ?? gl.RGBA, tipo = op.tipo ?? gl.UNSIGNED_BYTE
  if (op.mip) { gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(l, a))), interno, l, a); if (op.dados) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, l, a, formato, tipo, op.dados) }
  else if (op.dados) gl.texImage2D(gl.TEXTURE_2D, 0, interno, l, a, 0, formato, tipo, op.dados)
  else gl.texImage2D(gl.TEXTURE_2D, 0, interno, l, a, 0, formato, tipo, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, op.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const w = op.repete ? gl.REPEAT : gl.CLAMP_TO_EDGE
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w)
  let fb: WebGLFramebuffer | null = null
  if (op.alvo !== false) {
    fb = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  return { t, l, a, fb }
}

/** seis faces quadradas em volta de quem olha */
export type Cubo = { t: WebGLTexture; lado: number }
export function cubo(gl: GL, lado: number): Cubo {
  const t = gl.createTexture()!, C = gl.TEXTURE_CUBE_MAP; gl.bindTexture(C, t); gl.texStorage2D(C, 1 + Math.floor(Math.log2(lado)), gl.RGBA8, lado, lado)
  gl.texParameteri(C, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(C, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(C, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(C, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return { t, lado }
}
export function ligaCubo(gl: GL, p: Prog, nome: string, un: number, c: Cubo) { gl.activeTexture(gl.TEXTURE0 + un); gl.bindTexture(gl.TEXTURE_CUBE_MAP, c.t); gl.uniform1i(p.u(nome), un) }

export function apagar(gl: GL, ...ts: Tex[]) { for (const t of ts) { gl.deleteTexture(t.t); if (t.fb) gl.deleteFramebuffer(t.fb) } }

export function liga(gl: GL, p: Prog, nome: string, un: number, t: WebGLTexture) {
  gl.activeTexture(gl.TEXTURE0 + un); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(nome), un)
}

/** vértices de um triângulo que cobre a tela, sem buffer */
export const VS_CHEIO = `precision highp float;
out vec2 vUv;
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUv = p; gl_Position = vec4(p*2.-1.,0.,1.); }`

const vazios = new WeakMap<GL, WebGLVertexArrayObject | null>()
const vazio = (gl: GL) => { if (!vazios.has(gl)) vazios.set(gl, gl.createVertexArray()); return vazios.get(gl)! }
export function cheio(gl: GL) { gl.bindVertexArray(vazio(gl)); gl.drawArrays(gl.TRIANGLES, 0, 3) }
export function quadro(gl: GL, n = 1) { gl.bindVertexArray(vazio(gl)); if (n > 1) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); else gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }

/** absorbância (densidade óptica em luz linear) de um pigmento, a partir da cor que ele deixa no papel em densidade 1 */
export function absorve(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => {
    const s = v / 255, lin = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    return -Math.log(Math.max(lin, 0.004))
  }) as [number, number, number]
}

/** sorteio com semente (mulberry32) */
export function sorteio(s: number) {
  return () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
