import type { Olhar } from './espaco.ts'
import { VS_CHEIO, cheio, liga, programa, textura, type Fontes, type GL, type Prog, type Tex } from './gl.ts'
import { ESC, LE } from './ruido.ts'

/** Da tela para o céu e de volta: projeção estereográfica, a mesma de camera.ts, só com a direção. */
export const LENTE_GLSL = `vec3 mira(vec2 px, float dobro, mat3 m){ vec2 s = px/dobro; float r = dot(s,s); return m*(vec3(2.*s,1.-r)/(1.+r)); }\n`

/** Fundo: o espaço e, na entrada, a manhã vista de baixo para cima. O espaço se abre do meio, como gota de nanquim em papel molhado. */
const FS_FUNDO = `precision highp float; precision highp samplerCube;
in vec2 vUv; out vec4 o;
uniform samplerCube uBase, uNitida; uniform sampler2D uManha, uRuido;
uniform mat3 uCam; uniform vec3 uLente; // dobro da distância focal, meia largura e meia altura em px
uniform float uTroca, uFrente, uUsaManha, uAsp, uPerto, uGiro; // uTroca: quanto da versão nítida já entrou
${LE}${LENTE_GLSL}
void main(){
  vec2 s = vec2(vUv.x, 1.-vUv.y);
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
  vec3 d = mira((vUv*2.-1.)*uLente.yz, uLente.x, uCam), k = abs(d); d = atan(d/max(k.x,max(k.y,k.z)));   // cada face guarda ângulos iguais, não distâncias iguais
  vec3 c = abre(texture(uBase, d).rgb); if (uTroca > 0.) c = mix(c, abre(texture(uNitida, d).rgb), uTroca);
  // estrela: bem mais clara que o que está em volta. Fica marcada para o grão do papel não entortar
  float ponto = smoothstep(.16, .46, 1.-dot(c, vec3(1.))/max(.05, dot(abre(texture(uBase, d, 3.).rgb), vec3(1.))));
  o = vec4((od + c*m)/ESCALA, ponto*m);
}`.replaceAll('ESCALA', ESC.toFixed(1))

/**
 * Por fim, o papel: a tinta assenta nos vales e falha nos picos. O grão é preso ao céu, face por face de um cubo, e gira com ele;
 * duas oitavas se revezam para ele nunca esticar nem sumir quando a vista aproxima, e na quina de duas faces os dois grãos se misturam.
 */
const FS_FIM = `precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uAcc, uPapel; uniform vec2 uRes; uniform float uDpr, uGrao, uDobro, uVeu; uniform mat3 uCam;
${LENTE_GLSL}
void grao(vec2 ab, float e, float k, vec4 lod, out vec4 p, out vec4 pf){
  vec2 q = ab*e;
  p = mix(textureLod(uPapel, q, lod.x), textureLod(uPapel, q*2., lod.y), k); pf = mix(textureLod(uPapel, q*2.3+.57, lod.z), textureLod(uPapel, q*4.6+.57, lod.w), k);
}
void main(){
  vec2 c = gl_FragCoord.xy-.5*uRes, s = c/uDobro; vec3 d = mira(c, uDobro, uCam), m3 = abs(d);
  float L = log2(uDobro*.5*(1.+dot(s,s))/uDpr), n = floor(L), f = L-n, e = exp2(n)/1024., k = smoothstep(0.,1.,f), junta = 1./(k*k+(1.-k)*(1.-k));
  vec4 lod = max(vec4(0.), vec4(0.,1.,1.2,2.2)-f-log2(uDpr)), p, pf;
  // a face de cima e a segunda, para a quina
  float mx = max(m3.x,max(m3.y,m3.z)), mn = min(m3.x,min(m3.y,m3.z)), md = m3.x+m3.y+m3.z-mx-mn;
  vec3 a = vec3(atan(d.zy/d.x), 0.), b = vec3(atan(d.xz/d.y), 3.7), g3 = vec3(atan(d.xy/d.z), 7.1), u = mx == m3.x ? a : mx == m3.y ? b : g3;
  grao(u.xy+u.z, e, k, lod, p, pf);
  float w = .5*smoothstep(.93,1.,md/mx);
  if (w > 0.) { vec3 v = md == m3.x && mx != m3.x ? a : md == m3.y && mx != m3.y ? b : g3; vec4 p2, pf2; grao(v.xy+v.z, e, k, lod, p2, pf2); p = mix(p,p2,w); pf = mix(pf,pf2,w); junta /= w*w+(1.-w)*(1.-w); }
  junta = sqrt(junta); p = .5+(p-.5)*junta; pf = .5+(pf-.5)*junta;
  vec2 g = p.ba*2.-1.;
  vec4 reto = texture(uAcc, gl_FragCoord.xy/uRes), torto = texture(uAcc, (gl_FragCoord.xy + g*1.55*uDpr)/uRes);
  float guache = smoothstep(.1,.5,max(reto.a, torto.a));         // tinta de corpo fica por cima do dente do papel
  vec3 od = mix(torto.rgb, reto.rgb, guache)*ESCALA;
  od = od*(1.+.55*uVeu) + (vec3(.92,.74,.30) + vec3(.95,.85,.55)*guache)*uVeu;   // atrás do índice, mais uma demão de índigo por cima de tudo, e as estrelas apagadas
  float m = dot(od, vec3(.45,.35,.2));
  float vale = (.5-p.r)*.95 + (.5-pf.r)*.62;
  float peso = m/(m+.30)/(1.+m*.46);                         // o meio-tom granula mais que o ralo e que o cheio
  od *= max(vec3(.2), 1. + uGrao*vale*peso*vec3(1.1,.95,.70));
  float luz = (p.g-.5);
  vec3 papel = vec3(.962,.948,.915)*(1. + luz*.15*uGrao);
  vec3 cor = papel*exp(-od) + .0035*vec3(.8,.95,1.4);           // o escuro do digitalizado nunca é preto
  cor = max(cor, 0.);
  o = vec4(mix(cor*12.92, 1.055*pow(cor, vec3(1./2.4))-.055, step(.0031308, cor)), 1.);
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
  /** `olhar`: por onde o grão do papel é visto; `veu`: 0 a 1, quanto o céu escurece para o texto do índice */
  termina(papel: Tex, dpr: number, grao: number, olhar: Olhar, veu = 0) {
    const { gl, fim } = this
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.l, this.a); gl.disable(gl.BLEND); gl.useProgram(fim.p)
    liga(gl, fim, 'uAcc', 0, this.acc.t); liga(gl, fim, 'uPapel', 1, papel.t)
    gl.uniform2f(fim.u('uRes'), this.l, this.a); gl.uniform1f(fim.u('uDpr'), dpr); gl.uniform1f(fim.u('uGrao'), grao); gl.uniform1f(fim.u('uVeu'), veu); gl.uniform1f(fim.u('uDobro'), olhar.dobro); gl.uniformMatrix3fv(fim.u('uCam'), false, olhar.m); cheio(gl)
  }
}

export const FONTES_MESA: Fontes = [[VS_CHEIO, FS_FUNDO], [VS_CHEIO, FS_FIM]]
