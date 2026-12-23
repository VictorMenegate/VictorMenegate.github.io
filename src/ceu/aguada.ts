import { VS_CHEIO, absorve, apagar, cheio, liga, programa, textura, type GL, type Prog, type Tex } from './gl.ts'
import { COMUM } from './ruido.ts'

/** Três borrões de raios diferentes numa passada só: r = máscara, g = contorno à mão, b = borda da poça, a = miolo. */
const FS_BORRA = `precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uDir; uniform vec3 uRaio; uniform float uPrimeira;
void main(){
  vec4 c = texture(uT, vUv); if (uPrimeira > .5) c = vec4(c.r);
  vec3 s = vec3(0.), w = vec3(0.);
  for (int i=-14;i<=14;i++){ float x = float(i)/14.*2.4; float g = exp(-.5*x*x);
    vec4 a = texture(uT, vUv+uDir*uRaio.x*x), b = texture(uT, vUv+uDir*uRaio.y*x), d = texture(uT, vUv+uDir*uRaio.z*x);
    s += g*(uPrimeira > .5 ? vec3(a.r,b.r,d.r) : vec3(a.g,b.b,d.a)); w += g; }
  o = vec4(c.r, s/w);
}`

/** Uma peça chapada vira aguada: contorno que treme, borda que secou mais escura, pigmento que corre para baixo, segunda cor no molhado. */
const FS_PECA = `${COMUM}
in vec2 vUv; out vec4 o;
uniform sampler2D uM; uniform vec3 uA, uB; uniform float uSem, uTraco, uQ, uAspero; uniform vec2 uAsp;
void main(){
  vec2 p = vUv*uAsp*uQ;
  vec2 w = 2.3*vec2(gn(p/52.+uSem), gn(p/52.+uSem+50.)) + 1.0*vec2(gn(p/14.+uSem), gn(p/14.+uSem+50.));
  vec2 uv = vUv + w/(uAsp*uQ);
  vec4 m = texture(uM, uv);
  float s = m.g + uAspero*(.13*gn(p/4.2+uSem) + .06*gn(p/2.1));
  float seco = uTraco*smoothstep(-.05,.45,gn(p/22.+uSem*3.));
  s -= seco*.55*smoothstep(-.1,.3,gn(p/3.1+uSem));
  float c = smoothstep(.40,.55,s);
  float bF = 1.-smoothstep(.52,.90,m.g), bL = 1.-smoothstep(.45,.98,m.b), miolo = m.a;
  float abaixo = clamp((texture(uM, uv+vec2(0.,-26./(uAsp.y*uQ))).a - texture(uM, uv+vec2(0.,26./(uAsp.y*uQ))).a)*1.1, -1., 1.); // perto do pé da poça
  float lav = .56 + .42*fbm(p/92.+uSem,4) + .13*gn(p/30.+uSem*2.);
  float luz = smoothstep(.02,.42,fbm(p/84.+uSem*5.,3))*(1.-bL);
  float d = lav*(1.-.55*luz) + .62*bF + .26*bL + .26*abaixo;
  // um retorno dentro da poça
  vec2 k = (vec2(.5) + .28*vec2(gn(vec2(uSem*3.,1.)), gn(vec2(uSem*5.,2.))))*uAsp*uQ;
  float r = length(p-k)/62. + .34*lobos(p/40.+uSem,3);
  d *= 1.-.32*(1.-smoothstep(.9,1.,r)); d += .34*smoothstep(.80,.985,r)*(1.-smoothstep(.985,1.03,r));
  d *= 1.+.10*gn(p/6.)+.07*gn(p/2.6);
  vec3 a = mix(uA, uB, smoothstep(-.12,.42, fbm(p/78.+uSem*3.,3)+.25*abaixo));
  // filete de papel em volta, que falha
  float fil = .80*smoothstep(.10,.34,m.b)*smoothstep(-.22,.22,gn(p/36.+uSem*7.));
  o = vec4(a*max(d,.06)*c, max(c*.97, fil*(1.-uTraco)));
}`

const FS_GUARDA = `${COMUM}
in vec2 vUv; out vec4 o; uniform sampler2D uT;
void main(){ vec4 c = texture(uT, vUv); o = guarda(c.rgb*7.5/(7.5+max(c.r,max(c.g,c.b))), clamp(c.a,0.,1.)); }`

/** segunda cor que entra no molhado: a vizinha na roda, um pouco mais funda */
function vizinha(hex: string, i: number): string {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = d === 0 ? 0.6 : M === r ? ((g - b) / d + 6) % 6 / 6 : M === g ? ((b - r) / d + 2) / 6 : ((r - g) / d + 4) / 6
  const quente = h < .17 || h > .85, l = (M + m) / 2, s = d === 0 ? 0.1 : d / (1 - Math.abs(2 * l - 1))
  h = (h + (quente ? -.05 * (i % 3 === 2 ? .4 : 1) : .06 * (i % 3 === 2 ? -.8 : 1)) + 1) % 1
  const l2 = l * (l > .8 ? .93 : .88), s2 = Math.min(1, s * 1.08), c = (1 - Math.abs(2 * l2 - 1)) * s2, x = c * (1 - Math.abs(h * 6 % 2 - 1)), o = l2 - c / 2
  const t = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h * 6) % 6]
  return '#' + t.map((v) => Math.round(Math.max(0, Math.min(1, v + o)) * 255).toString(16).padStart(2, '0')).join('')
}

export class Aguada {
  gl: GL; borra: Prog; peca: Prog; guarda: Prog; tela = document.createElement('canvas'); ctx: CanvasRenderingContext2D
  constructor(gl: GL) {
    this.gl = gl; this.borra = programa(gl, VS_CHEIO, FS_BORRA); this.peca = programa(gl, VS_CHEIO, FS_PECA); this.guarda = programa(gl, VS_CHEIO, FS_GUARDA)
    this.ctx = this.tela.getContext('2d')!
  }
  /** pinta uma lista de peças desenhadas em canvas; unidade = quantas unidades de figura cabem na altura */
  pinta(l: number, a: number, unidade: number, pecas: { desenha: (c: CanvasRenderingContext2D) => void; cor: string; cor2?: string; traco?: boolean; raios?: [number, number, number] }[], aspero = 1): Tex {
    const { gl, tela, ctx } = this
    tela.width = l; tela.height = a
    const masc = textura(gl, l, a, { alvo: false }), b1 = textura(gl, l, a), b2 = textura(gl, l, a), soma = textura(gl, l, a, { interno: gl.RGBA16F, tipo: gl.HALF_FLOAT })
    gl.viewport(0, 0, l, a); gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, soma.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    const px = a / unidade
    pecas.forEach((pc, i) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, l, a); ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineCap = ctx.lineJoin = 'round'
      pc.desenha(ctx)
      gl.bindTexture(gl.TEXTURE_2D, masc.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, tela)
      const R = pc.raios ?? (pc.traco ? [.8, 2, 8] : [1.5, 4.6, 15])
      gl.useProgram(this.borra.p)
      for (const [alvo, fonte, dx, dy, pr] of [[b1, masc, 1 / l, 0, 1], [b2, b1, 0, 1 / a, 0]] as const) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.fb); liga(gl, this.borra, 'uT', 0, fonte.t)
        gl.uniform2f(this.borra.u('uDir'), dx, dy); gl.uniform3f(this.borra.u('uRaio'), R[0] * px, R[1] * px, R[2] * px); gl.uniform1f(this.borra.u('uPrimeira'), pr); cheio(gl)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, soma.fb); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      const p = this.peca; gl.useProgram(p.p); liga(gl, p, 'uM', 0, b2.t)
      gl.uniform3f(p.u('uA'), ...absorve(pc.cor)); gl.uniform3f(p.u('uB'), ...absorve(pc.cor2 ?? vizinha(pc.cor, i)))
      gl.uniform1f(p.u('uSem'), 3.7 + i * 2.39); gl.uniform1f(p.u('uTraco'), pc.traco ? 1 : 0); gl.uniform1f(p.u('uQ'), unidade); gl.uniform1f(p.u('uAspero'), aspero); gl.uniform2f(p.u('uAsp'), l / a, 1)
      cheio(gl); gl.disable(gl.BLEND)
    })
    const pronta = textura(gl, l, a, { mip: true })
    gl.bindFramebuffer(gl.FRAMEBUFFER, pronta.fb); gl.useProgram(this.guarda.p); liga(gl, this.guarda, 'uT', 0, soma.t); cheio(gl)
    gl.bindTexture(gl.TEXTURE_2D, pronta.t); gl.generateMipmap(gl.TEXTURE_2D)
    apagar(gl, masc, b1, b2, soma)
    return pronta
  }
}

export const FONTES_AGUADA: [string, string][] = [[VS_CHEIO, FS_BORRA], [VS_CHEIO, FS_PECA], [VS_CHEIO, FS_GUARDA]]
