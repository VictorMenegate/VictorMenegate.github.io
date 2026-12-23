import { VS_CHEIO, apagar, cheio, liga, programa, textura, type GL, type Tex } from '../ceu/gl.ts'
import { folgaDaMini, PLANETAS, type Planetas } from '../ceu/planetas.ts'
import { ESC } from '../ceu/ruido.ts'

/** A tinta de um planeta solto, com o grão do papel, vira cor com transparência: onde não há guache, o que escurece é uma sombra. */
const FS = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT, uPapel;
void main(){
  vec2 q = vUv*.55; vec4 p = texture(uPapel,q), pf = texture(uPapel,q*2.3+.57), t = texture(uT, vUv + (p.ba*2.-1.)*.0016);
  float a = clamp(t.a,0.,1.); vec3 od = max(t.rgb,0.)*ESCALA; float m = dot(od,vec3(.45,.35,.2));
  od *= max(vec3(.2), 1.+.62*((.5-p.r)*.95+(.5-pf.r)*.62)*(m/(m+.30)/(1.+m*.46))*vec3(1.1,.95,.70));
  float passa = dot(exp(-od),vec3(1./3.)), al = 1.-(1.-a)*mix(mix(1.,passa,.34),1.,a);   // a sombra em volta, bem mais leve que no céu
  vec3 cor = vec3(.962,.948,.915)*(1.+(p.g-.5)*.09)*exp(-od/max(a,.35))*a/max(al,.001);
  o = vec4(mix(cor*12.92, 1.055*pow(max(cor,vec3(0.)),vec3(1./2.4))-.055, step(.0031308,cor)), al);
}`.replaceAll('ESCALA', ESC.toFixed(1))

/** o planeta sozinho, em fundo transparente, para o índice */
export function miniatura(gl: GL, P: Planetas, id: string, lado: number, { papel, ruido }: { papel: Tex; ruido: Tex }): Tex {
  const solta = textura(gl, lado, lado, { interno: gl.RGBA16F, tipo: gl.HALF_FLOAT }), pronta = textura(gl, lado, lado), p = programa(gl, VS_CHEIO, FS), c = PLANETAS[id], gira = c.lua ? (-.75 - P.ids.indexOf(id) * .692) / 1.7 : .8 // a lua, à direita e um pouco à frente
  gl.bindFramebuffer(gl.FRAMEBUFFER, solta.fb); gl.viewport(0, 0, lado, lado); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  P.comeca(lado, lado, ruido); P.desenha(id, { x: lado / 2, y: lado / 2, r: lado / 2 / folgaDaMini(c), gira, tomba: 0, aceso: 0, forca: 1 })
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, pronta.fb); gl.useProgram(p.p); liga(gl, p, 'uT', 0, solta.t); liga(gl, p, 'uPapel', 1, papel.t); cheio(gl); apagar(gl, solta)
  return pronta
}
