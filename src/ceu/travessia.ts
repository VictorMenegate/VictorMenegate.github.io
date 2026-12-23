import { VS_CHEIO, cheio, liga, programa, textura, apagar, type Fontes, type GL, type Prog, type Tex } from './gl.ts'
import { COMUM } from './ruido.ts'

/** Ruído em 3D, em azulejo: r = ondas, gba = couves de três tamanhos. */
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

/**
 * A travessia: a câmera olha para cima e sobe por dentro das nuvens, calculadas ao vivo como volume.
 * O campo de densidade é uma massa fechada com um vão estreito e torto, que no fim se abre para o espaço. Depois a luz vira aquarela: claro é papel que sobra, sombra é aguada azul.
 */
export const FS_TRAVESSIA = `${COMUM} precision highp sampler3D;
in vec2 vUv; out vec4 o;
uniform sampler3D uN; uniform vec3 uCam; uniform float uAsp, uGiro, uLargo; uniform int uPassos;
float massa(float z){ return smoothstep(11.2,9.6,z); }
vec2 rumo(float z){ return .40*smoothstep(3.8,6.,z)*smoothstep(11.,9.4,z)*vec2(sin(z*1.45+.6),cos(z*1.15)); }
float furo(float z){ return mix(mix(.90,.44,smoothstep(3.6,5.4,z)), 1.05, smoothstep(9.4,12.6,z)); }
/* distância suavizada até o vapor: negativo é dentro */
float campo(vec3 p, bool fino){
  float m = massa(p.z);
  vec4 g = textureLod(uN, p*.17+vec3(.12,.35,.62), 0.); vec3 w = p + .40*(g.gbr-.5);
  float s = furo(p.z) - length((w.xy-rumo(p.z))/vec2(mix(uLargo,1.2,m),1.));
  s = max(s, (mix(.50,.18,m)-g.r)*2.1); s = max(s, 3.9-p.z); s = max(s, p.z-12.4);
  if (s > .55) return s-.32;
  vec4 n = textureLod(uN, p*.37+.21, 0.);
  s -= .46*(n.g-.46) + .23*(n.b-.46) + .11*(n.a-.46);
  if (fino && s < .16) { vec4 k = textureLod(uN, p*1.45+.05*n.rgb, 0.); s -= .085*(k.g-.46)+.048*(k.b-.46)+.026*(k.a-.46); }
  return s;
}
float dens(vec3 p, bool fino){ float s = campo(p, fino); if (s > .02) return 0.;
  float mole = mix(.05,.30,smoothstep(.42,.66,textureLod(uN, p*.29+.7, 0.).r)); return clamp((.02-s)/mole,0.,1.); }
void main(){
  vec2 e = vec2(vUv.x-.5,.5-vUv.y)*vec2(uAsp,1.); float cg = cos(uGiro), sg = sin(uGiro); vec3 dir = vec3(mat2(cg,sg,-sg,cg)*e, 1.);
  const vec3 L = normalize(vec3(-.46,-.76,-.40)); float LONGE = 4.1;
  float ig = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float d = 1.13*pow(1.024,ig)-1.083, T = 1., luz = 0., peso = 0., fundo = 0.;
  for (int i=0;i<uPassos;i++){
    if (d > LONGE || T < .015) break;
    float dz = .026 + .024*d; vec3 p = uCam + dir*d; float c = campo(p, true);
    if (c > .03) { d += max(dz, c*(.20+.12*ig)); continue; }
    float q = dens(p, true)*smoothstep(.04,.50,d)*smoothstep(LONGE,1.9,d);
    if (q > .003) {
      float tau = 0., s = .05; vec3 r = p; for (int k=0;k<4;k++){ r += L*s; tau += dens(r, false)*s; s *= 1.9; }
      float dentro = massa(p.z), passa = exp(-q*dz*mix(13.,8.,dentro)); tau *= mix(1.,.34,dentro);
      float dir2 = (exp(-tau*9.) + .62*exp(-tau*2.8) + .42*exp(-tau*.9))/2.04;
      float vao = smoothstep(-.02,.34,-campo(p+vec3(-.12,-.18,-.12),false));
      float cl = dir2*mix(.90,.78,dentro) + (.46-.16*e.y)*mix(.36,.62,dentro)*(1.-.62*vao);
      luz += T*(1.-passa)*cl; peso += T*(1.-passa); fundo += T*(1.-passa)*d; T *= passa;
    }
    d += dz;
  }
  float cob = 1.-T; if (cob < .004) { o = vec4(0.); return; }
  float claro = luz/peso, dm = fundo/peso; vec3 pm = uCam + dir*dm;
  // pincel
  vec2 g = pm.xy*1.35 + pm.z*vec2(.7,.4); float g1 = fbm(g,4), g2 = fbm(g*3.1+9.,3), seco = smoothstep(.10,.40,gn(g*.8+3.));
  float so = clamp((.95-claro)*1.32,0.,1.2); so *= mix(1.,.80,massa(pm.z)*smoothstep(4.2,5.6,pm.z)); so += .12*g1*smoothstep(.06,.4,so);
  float f1 = so-.40-.06*g2, w = mix(.24,.05,seco), c1 = smoothstep(-w,w,f1), borda = seco*(smoothstep(-.03,.012,f1)-smoothstep(.012,.10,f1));
  vec3 fria = mix(CERULEO*.60+COBALTO*.10, mix(COBALTO*.40+PAYNE*.30, COBALTO*.26+PAYNE*.40+ULTRAMAR*.10, smoothstep(-.1,.3,g1)), smoothstep(.10,.80,so));
  vec3 od = fria*(.96*so + .20*c1 + .09*borda)*(1.+.22*g2) + OCRE*.045*smoothstep(.55,.1,so)*smoothstep(-.1,.35,g1);
  float noite = smoothstep(8.4,11.6,pm.z);
  od += noite*(COBALTO*.62+ULTRAMAR*.22+INDIGO*.10)*(.62+1.15*so);
  float ar = smoothstep(1.2,4.6,dm)*(1.-noite); od += (CERULEO*.16+COBALTO*.10)*ar;                       // o ar entre a câmera e a nuvem
  cob = smoothstep(0.,.94,cob);
  o = guarda(max(od,0.)*cob, cob*.985);
}`

/** passa o volume, calculado em resolução menor, para a folha: a borda treme um pouco, como mão que contorna */
export const FS_ASSENTA = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT, uRuido; uniform float uAsp;
void main(){ vec2 q = vUv*vec2(uAsp,1.); vec2 t = vec2(texture(uRuido,q*1.9).r, texture(uRuido,q*1.9+.4).r)-.5 + .35*(vec2(texture(uRuido,q*5.1).r, texture(uRuido,q*5.1+.4).r)-.5);
  vec2 u = vUv + t*.008/vec2(uAsp,1.), x = .85/vec2(textureSize(uT,0)); vec4 c = .25*(texture(uT,u+x*vec2(.38,.92))+texture(uT,u+x*vec2(-.92,.38))+texture(uT,u+x*vec2(-.38,-.92))+texture(uT,u+x*vec2(.92,-.38))); o = vec4(c.rgb*c.rgb, c.a); }`

export class Travessia {
  gl: GL; n3: WebGLTexture; p: Prog; as: Prog; t: Tex | null = null
  constructor(gl: GL) { this.gl = gl; this.n3 = ruido3(gl); this.p = programa(gl, VS_CHEIO, FS_TRAVESSIA); this.as = programa(gl, VS_CHEIO, FS_ASSENTA) }
  /** calcula o volume visto da altura z; `parte` é a fração da resolução da tela */
  calcula(l: number, a: number, z: number, giro: number, parte: number, passos: number) {
    const { gl, p } = this, w = Math.max(64, Math.round(l * parte)), h = Math.max(64, Math.round(a * parte))
    if (!this.t || this.t.l !== w || this.t.a !== h) { if (this.t) apagar(gl, this.t); this.t = textura(gl, w, h) }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, this.t.fb); gl.viewport(0, 0, w, h); gl.useProgram(p.p)
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_3D, this.n3); gl.uniform1i(p.u('uN'), 4); gl.activeTexture(gl.TEXTURE0)
    gl.uniform3f(p.u('uCam'), .10 * Math.sin(z * .8), .08 * Math.cos(z * .6), z); gl.uniform1f(p.u('uAsp'), l / a); gl.uniform1f(p.u('uGiro'), giro); gl.uniform1f(p.u('uLargo'), Math.min(1.75, Math.max(.62, l / a * 1.02))); gl.uniform1i(p.u('uPassos'), passos); cheio(gl)
  }
  /** cobre a folha; quem chama já ligou a mistura */
  assenta(ruido: Tex, asp: number) { const { gl, as: p } = this; gl.useProgram(p.p); liga(gl, p, 'uT', 0, this.t!.t); liga(gl, p, 'uRuido', 1, ruido.t); gl.uniform1f(p.u('uAsp'), asp); cheio(gl) }
  apaga() { const { gl } = this; gl.deleteTexture(this.n3); if (this.t) apagar(gl, this.t); this.t = null }
}
export const FONTES_TRAVESSIA: Fontes = [[VS_CHEIO, FS_RUIDO3], [VS_CHEIO, FS_TRAVESSIA], [VS_CHEIO, FS_ASSENTA]]
