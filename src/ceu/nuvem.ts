import { VS_CHEIO, cheio, programa, sorteio, textura, type GL, type Tex } from './gl.ts'
import { COMUM } from './ruido.ts'

/**
 * Nuvens com volume de verdade: um campo de densidade em 3D, iluminado por dentro (a luz perde força ao atravessar o vapor),
 * calculado uma vez. Só depois vira aquarela: o claro é papel que sobra, a sombra é aguada com borda que seca aqui e ali.
 */
const N3 = 64
const FS_RUIDO3 = `${COMUM}
in vec2 vUv; out vec4 o; uniform float uZ;
uvec3 h3(uvec3 v){ v = v*1664525u + 1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v>>16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 so(ivec3 i, int per){ i = ((i%per)+per)%per; return vec3(h3(uvec3(i)+uvec3(per*97)) & 0xffffu)/65535.; }
float worley(vec3 p, int per){ p *= float(per); ivec3 b = ivec3(floor(p)); vec3 f = fract(p); float m = 9.;
  for (int k=0;k<27-uMenos;k++){ ivec3 c = ivec3(k%3,(k/3)%3,k/9)-1; vec3 d = vec3(c)+so(b+c,per)-f; m = min(m, dot(d,d)); } return 1.-min(1.,sqrt(m)); }
float perlin(vec3 p, int per){ p *= float(per); ivec3 b = ivec3(floor(p)); vec3 f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.); float s = 0.;
  for (int k=0;k<8-uMenos;k++){ ivec3 c = ivec3(k&1,(k>>1)&1,k>>2); vec3 g = so(b+c,per)*2.-1.; vec3 w = mix(1.-u,u,vec3(c)); s += w.x*w.y*w.z*dot(g,f-vec3(c)); } return s; }
void main(){
  vec3 p = vec3(vUv, uZ);
  o = vec4(clamp(.5+.72*(perlin(p,4)+.5*perlin(p+.37,8)+.25*perlin(p+.71,16)),0.,1.), worley(p,4), worley(p+.21,8), worley(p+.43,16));
}`

const FS_VOLUME = `${COMUM} precision highp sampler3D;
in vec2 vUv; out vec4 o;
uniform sampler3D uN; uniform vec4 uBolas[24]; uniform int uQtd; uniform float uSem, uAspecto, uFio, uChao;
const float PROF = 1.15;
/* distância até a massa, com couves de vapor em cinco tamanhos; negativo é dentro */
float campo(vec3 p, bool fino){
  vec4 g = textureLod(uN, p*.31+uSem, 0.); vec3 w = p + .20*(g.rga-.5);
  float s = 0.; for (int k=0;k<uQtd;k++){ vec4 b = uBolas[k]; float d = length((w-b.xyz)*vec3(1.,1.08,1.))-b.w; s += exp(-d*9.); } s = -log(max(s,1e-6))/9.;
  if (s > .50) return s-.3;
  vec4 n = textureLod(uN, p*.47+uSem*1.3, 0.);
  s -= .34*(n.g-.46) + .19*(n.b-.46) + .09*(n.a-.46);
  float chao = p.y - uChao - .16*(g.r-.5) - .10*(n.g-.5); s = max(s, chao*.55-.02);                   // a base da nuvem é quase reta
  if (fino && s < .16) { vec4 m = textureLod(uN, p*1.75+uSem*2.1+.05*n.rgb, 0.); s -= (.078*(m.g-.46)+.046*(m.b-.46)+.026*(m.a-.46))*uFio; }
  return s;
}
float dens(vec3 p, bool fino){ float s = campo(p, fino); if (s > .02) return 0.;
  float mole = mix(.045,.30,smoothstep(.42,.66,textureLod(uN, p*.36+uSem*3., 0.).r)); mole += .34*smoothstep(uChao-.34,uChao+.04,p.y); return clamp((.02-s)/mole,0.,1.); }
void main(){
  vec2 p2 = (vUv-.5)*2.*vec2(uAspecto,1.); p2 += .006*vec2(gn(p2*15.),gn(p2*15.+40.));
  const int P = 84; float dz = PROF*2./float(P), T = 1., luz = 0., peso = 0.; vec3 L = normalize(vec3(-.42,-.80,-.52));
  float z = -PROF + dz*sorte(ivec2(gl_FragCoord.xy)).x;
  for (int i=0;i<P-uMenos;i++){
    if (z > PROF || T < .012) break;
    vec3 p = vec3(p2, z); float c = campo(p, true); if (c > .03) { z += max(dz, c*.55); continue; }
    float d = dens(p, true); z += dz; if (d <= .003) continue;
    float tau = 0., s = .022; vec3 r = p; for (int k=0;k<7;k++){ r += L*s; tau += dens(r, k<3)*s; s *= 1.62; }
    float passa = exp(-d*dz*26.);
    float dir = (exp(-tau*15.) + .62*exp(-tau*4.6) + .40*exp(-tau*1.5))/2.02;                    // luz que volta várias vezes dentro do vapor
    float ceu = .52 - .34*p.y, vao = smoothstep(-.02,.24,-campo(p+vec3(-.10,-.16,-.16),false));    // reentrâncias pegam menos céu
    luz += T*(1.-passa)*(dir*.86 + ceu*.30*(1.-.62*vao)); peso += T*(1.-passa); T *= passa;
  }
  float cob = 1.-T, claro = peso > .001 ? luz/peso : 1.;
  // daqui para baixo é pincel: o claro é papel, a sombra é aguada que ora corre, ora seca com borda
  vec2 g = p2*1.7+uSem*9.; float g1 = fbm(g,5), g2 = fbm(g*3.1+9.,4), seco = smoothstep(.16,.42,gn(g*.8+3.));
  float so = clamp((.93-claro)*1.35,0.,1.2); so += .11*g1*smoothstep(.06,.4,so);
  float f1 = so-.40-.05*g2, w = mix(.24,.07,seco), c1 = smoothstep(-w,w,f1), borda = seco*(smoothstep(-.03,.012,f1)-smoothstep(.012,.10,f1));
  vec3 fria = mix(CERULEO*.60+COBALTO*.10, mix(COBALTO*.40+PAYNE*.30, COBALTO*.26+PAYNE*.40+ULTRAMAR*.10, smoothstep(-.1,.3,g1)), smoothstep(.10,.80,so));
  vec3 od = fria*(.96*so + .20*c1 + .07*borda)*(1.+.22*g2) + OCRE*.045*smoothstep(.55,.1,so)*smoothstep(-.1,.35,g1);
  vec2 m = min(vUv,1.-vUv); float beira = smoothstep(0.,.06,m.x)*smoothstep(0.,.07,m.y);
  cob = smoothstep(.0,.92,cob)*beira;
  o = guarda(max(od,0.)*cob, cob*.985);
}`

/** O céu do dia visto de baixo para cima: cobalto no alto, que é o meio da folha, cerúleo e claro em volta; o sol vem do lado de cima. */
const FS_DIA = `${COMUM}
in vec2 vUv; out vec4 o;
void main(){
  vec2 p = (vUv-.5)*4.; vec2 q = p + .22*vec2(fbm(p*.9+3.,4), fbm(p*.9+43.,4));
  float n = fbm(q*1.1+9.,5), n2 = fbm(q*2.1+29.,5), r = length(q*vec2(.92,1.)-vec2(0.,.18)), h = r + .26*n;
  vec3 od = COBALTO*(.74*smoothstep(1.70,.0,h)) + FTALO*.10 + PRUSSIA*.16*smoothstep(1.05,.0,h+.15*n2);
  od += CERULEO*(.92*smoothstep(.30,1.25,h)) + FTALO*.50*smoothstep(-.10,.9,h)*smoothstep(2.5,1.0,h);
  od *= (1.+.34*n2)*(1.-.42*smoothstep(1.35,2.4,h));
  od *= 1.-.26*smoothstep(1.5,.2,length(p-vec2(-.35,-1.55)));                            // clarão do lado do sol
  od += OCRE*.10*smoothstep(1.5,2.3,h);
  for (int k=0;k<3-uMenos;k++){ float f = h-(.42+.44*float(k))+.18*fbm(q*1.3+float(k)*7.,4), m = smoothstep(.0,.35,gn(q*1.5+float(k)*11.)), w = mix(.006,.14,1.-m);
    od *= 1.+.09*(1.-smoothstep(-w,w,f)); od *= 1.+.30*(smoothstep(-.006,.006,f)-smoothstep(.006,.05,f))*m*.4; }
  od *= 1.+.07*gn(p*46.);
  o = guarda(max(od,0.), 0.);
}`

type Bola = [number, number, number, number]
/** Um cúmulo: fileira larga embaixo, massa no meio e torres que sobem sem ordem. x vai de -aspecto a aspecto, y de -1 (alto) a 1. */
function cumulo(sem: number, larg: number, alto: number, qtd: number, chao: number): Bola[] {
  const r = sorteio(sem), v: Bola[] = [], pico = (r() - .5) * .9 * larg
  const perfil = (x: number) => Math.max(0, 1 - ((x - pico * .5) / (larg * 1.12)) ** 2) * (.72 + .28 * Math.cos((x - pico) * 2.4 / larg))
  for (let i = 0; i < 7; i++) { const x = ((i + .5) / 7 - .5) * 2 * larg + (r() - .5) * .12, q = .15 + .13 * perfil(x) + .05 * r(); v.push([x, chao - q * .8, (r() - .5) * .5, q]) }
  for (let i = 0; i < qtd; i++) { const x = ((i + .5) / qtd - .5) * 1.7 * larg + (r() - .5) * .25, h = alto * perfil(x) * (.35 + .75 * r()), q = (.13 + .17 * r()) * (.6 + .55 * perfil(x)); v.push([x, chao - .18 - h, (r() - .5) * .55, q]); if (h > .5) v.push([x + (r() - .5) * .18, chao - .16 - h * .5, (r() - .5) * .4, q * 1.35]) }
  return v.slice(0, 24)
}

export function ruido3(gl: GL): WebGLTexture {
  const n3 = gl.createTexture()!, fb = gl.createFramebuffer()!, pr = programa(gl, VS_CHEIO, FS_RUIDO3)
  gl.bindTexture(gl.TEXTURE_3D, n3); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, N3, N3, N3)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, e, gl.REPEAT)
  gl.disable(gl.BLEND); gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, N3, N3)
  for (let z = 0; z < N3; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, n3, 0, z); gl.uniform1f(pr.u('uZ'), (z + .5) / N3); cheio(gl) }
  gl.deleteFramebuffer(fb)
  return n3
}

/** Tudo que a entrada usa. `folego` cede um quadro entre pedaços, para a página não travar enquanto pinta. */
export async function assaNuvens(gl: GL, folego: () => Promise<void>): Promise<{ nuvens: Tex[]; dia: Tex; n3: WebGLTexture }> {
  const n3 = ruido3(gl)
  const com3 = (u: WebGLUniformLocation | null) => { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, n3); gl.uniform1i(u, 4) }

  const nuvens: Tex[] = [], pv = programa(gl, VS_CHEIO, FS_VOLUME), A = 640, F = 5
  // semente, meia largura, altura, torres, aspecto, detalhe da borda, altura do chão
  for (const [sem, larg, alto, torres, asp, fio, chao] of [[3, 1.12, .95, 7, 1.6, 1, .62], [8, 1.35, .72, 9, 1.85, 1.1, .52], [21, .86, 1.12, 6, 1.35, 1, .72], [34, 1.45, .46, 9, 2, 1.3, .42], [62, 1.12, .84, 8, 1.6, 1.1, .58]]) {
    const t = textura(gl, Math.round(A * asp), A, { mip: true }), b = cumulo(sem, larg, alto, torres, chao)
    for (let i = 0; i < F; i++) {
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.l, t.a); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.floor(A * i / F), t.l, Math.ceil(A / F) + 1)
      gl.useProgram(pv.p); com3(pv.u('uN')); gl.uniform4fv(pv.u('uBolas'), b.flat()); gl.uniform1i(pv.u('uQtd'), b.length); gl.uniform1f(pv.u('uSem'), sem * .137); gl.uniform1f(pv.u('uAspecto'), asp); gl.uniform1f(pv.u('uFio'), fio); gl.uniform1f(pv.u('uChao'), chao); cheio(gl); gl.disable(gl.SCISSOR_TEST)
      if (i % 2) await folego()
    }
    gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D); nuvens.push(t)
  }
  const dia = textura(gl, 1400, 1400, { mip: true }), pd = programa(gl, VS_CHEIO, FS_DIA)
  gl.useProgram(pd.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dia.fb); gl.viewport(0, 0, dia.l, dia.a); cheio(gl); gl.bindTexture(gl.TEXTURE_2D, dia.t); gl.generateMipmap(gl.TEXTURE_2D)
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, null); gl.activeTexture(gl.TEXTURE0)
  return { nuvens, dia, n3 }
}
export const FONTES_VOO: [string, string][] = [[VS_CHEIO, FS_RUIDO3], [VS_CHEIO, FS_VOLUME], [VS_CHEIO, FS_DIA]]
