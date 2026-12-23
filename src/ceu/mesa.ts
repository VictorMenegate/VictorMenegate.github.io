import { VS_CHEIO, cheio, liga, programa, textura, type GL, type Prog, type Tex } from './gl.ts'
import { ESC, LE } from './ruido.ts'

/** Fundo: o espaço (base + foco nítido) e, na entrada, a manhã vista de baixo para cima. O espaço se abre do meio, como gota de nanquim em papel molhado. */
const FS_FUNDO = `precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uBase, uFoco, uManha, uRuido;
uniform vec4 uVista;   // x, y do canto de cima à esquerda; largura e altura no mundo
uniform vec4 uMundo;   // x, y, largura, altura do espaço assado
uniform vec4 uRetFoco; uniform float uTemFoco;
uniform float uFrente, uUsaManha, uAsp, uPerto, uGiro;
${LE}
void main(){
  vec2 s = vec2(vUv.x, 1.-vUv.y), w = uVista.xy + s*uVista.zw;
  vec3 od = vec3(0.); float m = 1.;
  if (uUsaManha > 0.) {
    vec2 c = (s-.5)*vec2(uAsp,1.); float cg = cos(uGiro), sg = sin(uGiro); vec2 cr = mat2(cg,sg,-sg,cg)*c;
    vec2 nv = cr*uPerto;
    float n = texture(uRuido, nv*.42+.5).r-.5, l = texture(uRuido, nv*.8+.3).g, l2 = texture(uRuido, nv*2.3+.1).g;
    float f = uFrente - length(c) + n*.55 - (l-.35)*.20 - (l2-.35)*.07;
    float mole = smoothstep(.35,.62,texture(uRuido, nv*.35+.6).r);
    m = smoothstep(0., mix(.012,.30,mole), f);
    float borda = (smoothstep(-.004,.012,f)-smoothstep(.012,.10,f))*(1.-.8*mole);
    vec3 manha = abre(texture(uManha, .5 + cr*uPerto*.5).rgb);
    od = manha*(1.-m*.8) + vec3(1.35,.72,.22)*borda*.45;
  }
  if (m > 0.) {
    vec3 c = abre(texture(uBase, (w-uMundo.xy)/uMundo.zw).rgb);
    if (uTemFoco > 0.) {
      vec2 t = (w-uRetFoco.xy)/uRetFoco.zw; vec2 b = min(t,1.-t);
      float k = uTemFoco*smoothstep(0.,.04,min(b.x,b.y));
      if (k > 0.) c = mix(c, abre(texture(uFoco, t).rgb), k);
    }
    od += c*m;
  }
  o = vec4(od/ESCALA, 0.);
}`.replaceAll('ESCALA', ESC.toFixed(1))

/** Por fim, o papel: a tinta assenta nos vales e falha nos picos. O grão é preso ao universo; duas oitavas se revezam para ele nunca esticar nem sumir quando a vista aproxima. */
const FS_FIM = `precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uAcc, uPapel; uniform vec2 uRes; uniform float uDpr, uGrao; uniform vec3 uGraoVista; // centro no mundo e aproximação em px de CSS
void main(){
  float L = log2(uGraoVista.z), n = floor(L), f = L-n, e = exp2(n)/1024.;
  vec2 q = (uGraoVista.xy + vec2(1.,-1.)*(gl_FragCoord.xy-.5*uRes)/(uDpr*uGraoVista.z))*e;
  float k = smoothstep(0.,1.,f), junta = 1./sqrt(k*k+(1.-k)*(1.-k));
  vec4 p = .5 + (mix(texture(uPapel, q), texture(uPapel, q*2.), k)-.5)*junta;
  vec4 pf = .5 + (mix(texture(uPapel, q*2.3+.57), texture(uPapel, q*4.6+.57), k)-.5)*junta;
  vec2 g = p.ba*2.-1.;
  vec4 reto = texture(uAcc, gl_FragCoord.xy/uRes), torto = texture(uAcc, (gl_FragCoord.xy + g*1.55*uDpr)/uRes);
  float guache = smoothstep(.1,.5,max(reto.a, torto.a));         // tinta de corpo fica por cima do dente do papel
  vec3 od = mix(torto.rgb, reto.rgb, guache)*ESCALA;
  float m = dot(od, vec3(.45,.35,.2));
  float vale = (.5-p.r)*.95 + (.5-pf.r)*.62;
  float peso = m/(m+.30)/(1.+m*.46);                         // o meio-tom granula mais que o ralo e que o cheio
  od *= max(vec3(.2), 1. + uGrao*vale*peso*vec3(1.1,.95,.70));
  float luz = (p.g-.5);
  vec3 papel = vec3(.962,.948,.915)*(1. + luz*.15*uGrao);
  vec3 c = papel*exp(-od) + .0035*vec3(.8,.95,1.4);           // o escuro do digitalizado nunca é preto
  c = max(c, 0.);
  o = vec4(mix(c*12.92, 1.055*pow(c, vec3(1./2.4))-.055, step(.0031308, c)), 1.);
}`.replaceAll('ESCALA', ESC.toFixed(1))

export class Mesa {
  gl: GL; fundo: Prog; fim: Prog; acc!: Tex; l = 0; a = 0
  constructor(gl: GL) { this.gl = gl; this.fundo = programa(gl, VS_CHEIO, FS_FUNDO); this.fim = programa(gl, VS_CHEIO, FS_FIM) }
  tamanho(l: number, a: number) {
    if (l === this.l && a === this.a) return
    const { gl } = this
    if (this.acc) { gl.deleteTexture(this.acc.t); gl.deleteFramebuffer(this.acc.fb) }
    this.acc = textura(gl, l, a, { interno: gl.RGB10_A2, tipo: gl.UNSIGNED_INT_2_10_10_10_REV }); this.l = l; this.a = a
  }
  comeca() { const { gl } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc.fb); gl.viewport(0, 0, this.l, this.a); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) }
  termina(papel: Tex, dpr: number, grao: number, vista: [number, number, number]) {
    const { gl, fim } = this
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.l, this.a); gl.disable(gl.BLEND); gl.useProgram(fim.p)
    liga(gl, fim, 'uAcc', 0, this.acc.t); liga(gl, fim, 'uPapel', 1, papel.t)
    gl.uniform2f(fim.u('uRes'), this.l, this.a); gl.uniform1f(fim.u('uDpr'), dpr); gl.uniform1f(fim.u('uGrao'), grao); gl.uniform3f(fim.u('uGraoVista'), vista[0], vista[1], vista[2] / dpr); cheio(gl)
  }
}

export const FONTES_MESA: [string, string][] = [[VS_CHEIO, FS_FUNDO], [VS_CHEIO, FS_FIM]]
