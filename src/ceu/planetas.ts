import { absorve, apagar, liga, programa, quadro, textura, type Fontes, type GL, type Prog, type Tex } from './gl.ts'
import { COMUM, LE } from './ruido.ts'

export const TIPOS = ['faixas', 'mares', 'crateras', 'gelo', 'marmore', 'lava', 'pintas', 'deserto', 'vidro', 'janelas'] as const
export type Planeta = { raio: number; tipo: (typeof TIPOS)[number]; cores: [string, string, string]; eixo: number; gira: number; anel?: number; lua?: boolean }

/** Um planeta para cada projeto: raio em unidades de mundo, jeito da superfície, três pigmentos, inclinação e rotação em radianos. */
export const PLANETAS: Record<string, Planeta> = {
  vitral: { raio: 188, tipo: 'vidro', cores: ['#1a55d2', '#8a4fc4', '#0fa3b0'], eixo: .30, gira: .10 },
  oihora: { raio: 158, tipo: 'faixas', cores: ['#e5a53a', '#b9693a', '#c94f3a'], eixo: -.42, gira: .13, anel: 1 },
  'ciclo-lancamentos': { raio: 150, tipo: 'mares', cores: ['#0f8ca8', '#5f9e4e', '#d9b25a'], eixo: .38, gira: .11, lua: true },
  'analytics-loja': { raio: 160, tipo: 'faixas', cores: ['#f0a088', '#d9567c', '#b4305c'], eixo: .22, gira: .15 },
  'central-alertas': { raio: 146, tipo: 'lava', cores: ['#4a2440', '#f0501e', '#ffc23a'], eixo: -.25, gira: .09 },
  'fluxo-automacoes': { raio: 150, tipo: 'marmore', cores: ['#7a56c0', '#3f7fdc', '#ec8fb4'], eixo: .5, gira: .12, lua: true },
  'crm-atendimento': { raio: 128, tipo: 'gelo', cores: ['#8fd0ea', '#2f7fc0', '#6fb8b0'], eixo: .34, gira: .10, anel: 2 },
  'gestao-pedidos': { raio: 146, tipo: 'deserto', cores: ['#e08a4a', '#c4562e', '#8a3a2a'], eixo: -.36, gira: .10 },
  'wms-expedicao': { raio: 158, tipo: 'crateras', cores: ['#d9b27a', '#a8764a', '#6a4a44'], eixo: .2, gira: .07, lua: true },
  'sincronizador-estoque': { raio: 138, tipo: 'faixas', cores: ['#5fc0a8', '#2a8a96', '#e8d07a'], eixo: .46, gira: .16 },
  'compras-estoque': { raio: 118, tipo: 'crateras', cores: ['#e0a09a', '#b8686a', '#7a3f58'], eixo: -.3, gira: .08 },
  'conciliacao-frete': { raio: 134, tipo: 'mares', cores: ['#3f56b8', '#e0a45a', '#c8603a'], eixo: -.5, gira: .12 },
  'motor-brindes': { raio: 116, tipo: 'pintas', cores: ['#f4b4c8', '#d93a78', '#f0b03a'], eixo: .3, gira: .12 },
  'cadastro-produtos': { raio: 130, tipo: 'pintas', cores: ['#8ad4c4', '#1f8a88', '#f2c86a'], eixo: -.2, gira: .10 },
  'banco-fotos': { raio: 122, tipo: 'faixas', cores: ['#b48ad8', '#7a4fb0', '#f0a0c0'], eixo: .52, gira: .14, anel: 1 },
  'gestor-anuncios': { raio: 126, tipo: 'marmore', cores: ['#f28a5a', '#e8b84a', '#c83f56'], eixo: -.44, gira: .11 },
  'radar-nichos': { raio: 128, tipo: 'gelo', cores: ['#a8dcc8', '#17808a', '#5a9ad0'], eixo: .28, gira: .09, lua: true },
  'ads-painel': { raio: 140, tipo: 'marmore', cores: ['#d8407e', '#7a3aa8', '#f59a6a'], eixo: .4, gira: .13 },
  'calendario-marketing': { raio: 128, tipo: 'deserto', cores: ['#f0a28c', '#dc6a86', '#9a4a8a'], eixo: -.3, gira: .10 },
  'gestao-creators': { raio: 134, tipo: 'mares', cores: ['#6f52b8', '#f0a0b4', '#f5cc7a'], eixo: .36, gira: .12 },
  'radar-cupons': { raio: 122, tipo: 'pintas', cores: ['#f5d070', '#ee7a2a', '#d0487a'], eixo: -.4, gira: .11 },
  'regua-precos': { raio: 128, tipo: 'faixas', cores: ['#d8c05a', '#8a9a3a', '#4f8a6a'], eixo: -.34, gira: .14, anel: 1 },
  'gestor-promocoes': { raio: 144, tipo: 'lava', cores: ['#3f2a7a', '#e0408a', '#ffd070'], eixo: .3, gira: .10 },
  'financeiro-pme': { raio: 140, tipo: 'mares', cores: ['#1f9a88', '#e0c060', '#b86a3a'], eixo: -.22, gira: .11 },
  'leitor-nfe': { raio: 114, tipo: 'crateras', cores: ['#a8c0d8', '#6a88b0', '#40588a'], eixo: .42, gira: .08 },
  'agenda-contatos': { raio: 120, tipo: 'crateras', cores: ['#bca4dc', '#8464b4', '#503c86'], eixo: -.34, gira: .08, lua: true },
  'quadro-tarefas': { raio: 124, tipo: 'marmore', cores: ['#4fb4dc', '#3aa88c', '#e8e0a0'], eixo: .26, gira: .12 },
  'painel-vendas-tv': { raio: 126, tipo: 'faixas', cores: ['#4f9ae8', '#2a56c0', '#f0f0e0'], eixo: -.48, gira: .16 },
  'agente-aprovacoes': { raio: 122, tipo: 'deserto', cores: ['#9a90e0', '#5f6ac8', '#3a3f98'], eixo: .46, gira: .10, anel: 2 },
  'interface-linux-windows': { raio: 152, tipo: 'janelas', cores: ['#3f97e0', '#5a5fd0', '#8adccb'], eixo: -.24, gira: .10 },
  'gastos-pessoais': { raio: 140, tipo: 'deserto', cores: ['#86c690', '#2c8f68', '#e2b63e'], eixo: .34, gira: .10, lua: true },
}

/** quanto cada um está perto: os maiores passam um pouco na frente na paralaxe */
export const perto = (p: Planeta) => .96 + (p.raio - 114) / 74 * .08

const VS_PLANETA = `precision highp float;
uniform vec3 uOnde; uniform vec2 uTela; uniform float uExt; out vec2 vP;
void main(){ vec2 q = vec2(gl_VertexID&1, gl_VertexID>>1)*2.-1.; vP = q*uExt; vec2 p = uOnde.xy + vec2(q.x,-q.y)*uOnde.z*uExt; gl_Position = vec4(p.x/uTela.x*2.-1., 1.-p.y/uTela.y*2., 0., 1.); }`

/**
 * O planeta, pintado como em papel: a superfície é uma lavagem que gira por baixo; por cima, paradas como a tinta fica, a mancha que secou desigual,
 * a sombra em duas aguadas transparentes de beira marcada, o papel reservado na luz e a borda onde o pigmento juntou. Em volta, tinta que escapou e respingos.
 * y para cima, raio = 1.
 */
const FS_PLANETA = `${COMUM}${LE}
in vec2 vP; out vec4 o; uniform sampler2D uMapa, uRuido; uniform vec3 uOnde; uniform vec3 uAr, uAnelCor, uTinta; uniform float uExt, uGira, uEixo, uSem, uAceso, uForca, uLargura, uAnel, uLua;
void sobre(inout vec4 s, vec3 od, float a){ s = vec4(od*a + s.rgb*(1.-a), a + s.a*(1.-a)); }
mat2 vira(float a){ float c = cos(a), s = sin(a); return mat2(c,-s,s,c); }
void main(){
  vec2 q = vP; float raio = length(q), aa = 1.4/uOnde.z;
  vec4 r1 = texture(uRuido, q*.17+uSem), r2 = texture(uRuido, q*.37-uSem), r3 = texture(uRuido, q*.95+uSem*2.);
  float n = r1.r-.5, m = r2.r-.5, c = r2.g-.35, fino = r3.r-.5, crespo = r3.g-.35;
  float r = raio*(1.+.055*n+.020*m)+.010*crespo;                                  // redondo de mão
  const vec3 L = vec3(-.55,.61,.57); const vec2 L2 = vec2(-.67,.742);
  float lado = .5+.5*dot(q/max(raio,.001),L2), fora = 1.-smoothstep(uExt*.55,uExt*.98,raio);
  vec4 s = vec4((COBALTO*.34+NOITE*.26)*smoothstep(1.75,.95,raio)*fora, 0.);
  // tinta que escapou do contorno quando ainda estava molhada, com beira própria
  float solta = n+.22*m, foge = 1.015 + .85*max(0.,solta) + .018*crespo + .05*uAceso, poca = smoothstep(foge+.03,foge-.015,r)*smoothstep(.03,.14,solta+.08*uAceso);
  vec3 lavada = uTinta*.42+VIOLETA*.26;
  sobre(s, lavada*(.80+.75*smoothstep(foge-.06,foge-.004,r)), poca*(.34+.20*lado)*fora);
  float ar = exp(-max(0.,r-1.)*mix(10.,6.,uAceso))*(.04+.44*lado*lado+.34*uAceso)*(1.+1.6*m)*fora; sobre(s, uAr*.30, clamp(ar,0.,.9));
  // respingos do pincel
  for(int k=0;k<7-uMenos;k++){ vec2 h = sorte(ivec2(k,int(uSem*997.))), h2 = sorte(ivec2(k+31,int(uSem*997.))); float an = 6.2831853*h.x, ds = 1.16+.52*h.y*h.y, R = mix(.010,.048,h2.x*h2.x); float d = length(q-ds*vec2(cos(an),sin(an))); float g = smoothstep(R+aa,R-aa,d); sobre(s, lavada*(.45+.8*smoothstep(R*.4,R,d)), g*.80*fora); }
  mat2 M = vira(uEixo); vec2 e = M*q;
  // anel: pinceladas em volta, falhadas onde o pincel secou
  float an = 0.; vec3 anod = vec3(0.);
  if (uAnel > 0.) { vec2 k = vec2(e.x,e.y/.27); float t = length(k)+.09*n+.05*m, larg = uAnel > 1.5 ? 1.78 : 2.18, fx = texture(uRuido, vec2(t*.62,uSem)).r, vao = uAnel > 1.5 ? 0. : smoothstep(1.76,1.79,t)*smoothstep(1.90,1.87,t);
    float seco = smoothstep(.10,-.10, fino+.55*crespo+.9*(fx-.5));
    an = smoothstep(1.35,1.38,t)*smoothstep(larg,larg-.03,t)*(1.-.92*vao)*mix(.46,.93,seco);
    float beira = max(smoothstep(1.43,1.37,t), smoothstep(larg-.07,larg-.01,t)); if (uAnel < 1.5) beira = max(beira, max(smoothstep(1.71,1.76,t)*step(t,1.80), smoothstep(1.95,1.90,t)*step(1.85,t)));
    anod = uAnelCor*(.20+.34*smoothstep(.40,.60,fx)+.55*beira);
    float atras = dot(q,-L2), rente = abs(dot(q,vec2(-L2.y,L2.x)))+.14*m; anod += (INDIGO*.55+ULTRAMAR*.45)*smoothstep(1.0,.90,rente)*smoothstep(.2,.9,atras)*smoothstep(-.10,.16,e.y); }
  if (an > 0. && e.y > 0.) sobre(s, anod, an);
  // lua
  vec2 lp = vec2(0.); float ld = 0.; vec3 lod = vec3(0.); float th = uGira*1.7+uSem*4.;
  if (uLua > 0.) { lp = vec2(cos(th)*1.72,sin(th)*.42)*M; vec2 lq = (q-lp)/.17; float lr = length(lq)*(1.+.22*n+.10*m); ld = smoothstep(1.+aa*7.,1.-aa*7.,lr); float lz = sqrt(max(0.,1.-lr*lr)), dl = dot(vec3(lq,lz),L)+.5*m; lod = (PAYNE*.16+OCRE*.14)*(1.+1.5*smoothstep(.75,1.,lr)) + (INDIGO*.55+ULTRAMAR*.30)*smoothstep(.26,.14,dl); if (sin(th) > 0.) sobre(s, lod, ld); }
  float disco = smoothstep(1.+aa,1.-aa,r);
  if (disco > 0.) {
    float enc = min(r,.9995)/max(raio,.001); vec2 p = e*enc; float z = sqrt(max(0.,1.-dot(p,p)));
    // a superfície entorta um pouco com a mancha do papel, como traço que correu na água
    vec2 uv = vec2(atan(z,p.x)/6.2831853 - uGira/6.2831853, asin(clamp(p.y,-1.,1.))/3.14159265+.5) + .012*vec2(m,fino);
    float lod = log2(uLargura/(6.2831853*uOnde.z)/max(z,.16))+.35; vec3 od = abre(textureLod(uMapa, uv, max(0.,lod)).rgb);
    float gordo = dot(od, vec3(.333)); od = mix(od, od*(.55+.75*smoothstep(.15,1.0,gordo)), .7);      // o ralo fica mais ralo
    // secou desigual: poças claras com contorno
    float seca = r2.r+.35*r1.r+.25*crespo, anelz = smoothstep(.60,.64,seca)*smoothstep(.72,.645,seca); od *= (.78+.44*smoothstep(.75,.45,seca))*(1.+.34*anelz);
    float luzd = dot(vec3(q*enc,z),L), k1 = luzd+.34*n+.16*m+.06*crespo, k2 = luzd+.30*m-.20*n+.07*crespo, mole = smoothstep(-.10,.16,n-.6*m);
    float g1 = smoothstep(.40,mix(.36,.02,mole),k1), g2 = smoothstep(.05,mix(.01,-.34,1.-mole),k2);
    float b1 = g1*smoothstep(.20,.36,k1)*(1.-.8*mole), b2 = g2*smoothstep(-.14,.0,k2)*mole;
    vec3 sombra = mix(ULTRAMAR*.40+ROXO*.18, ULTRAMAR*.30+INDIGO*.30, .5+m);
    od = od*(1.-.12*g1) + sombra*g1*(.85+.55*b1) *.9 + (INDIGO*.20+ULTRAMAR*.38+ROXO*.14)*g2*(.78+.45*b2) + (INDIGO*.08+ULTRAMAR*.10)*smoothstep(-.20,-.72,luzd);
    // papel reservado: um claro de beira firme e o seco do pincel em volta
    float claro = smoothstep(.915,.945,luzd+.20*m+.07*crespo), roca = smoothstep(.60,.95,luzd+.10*n)*smoothstep(-.06,.10,fino+.6*crespo);
    od *= (1.-.80*claro)*(1.-.42*roca); od *= 1.-.20*smoothstep(.35,.95,luzd);
    // borda: o pigmento juntou, mais aqui, menos ali, e some onde a tinta escapou
    float junta = smoothstep(.915,.975,r)*smoothstep(-.22,.18,-m+.25*n)*(1.-.55*poca); od = od*(1.+.85*junta) + uTinta*.16*junta;
    od *= 1.+.30*fino+.22*crespo;                                                       // grão do pigmento
    sobre(s, od, disco*mix(1.,.90,smoothstep(.96,1.,r)*lado));
  }
  if (an > 0. && e.y <= 0.) sobre(s, anod, an);
  if (uLua > 0. && sin(th) <= 0.) sobre(s, lod, ld);
  o = vec4(max(s.rgb,0.)*uForca/ESC, s.a*uForca);
}`

export const FONTE_PLANETA: Fontes = [[VS_PLANETA, FS_PLANETA]]
/** cada superfície pronta de public/arte/planetas.webp: cinco por linha, na ordem de PLANETAS */
export const MAPA = { l: 512, a: 256, linha: 5 }

/** tomba = quanto o norte do céu está virado ali, em radianos */
export type Pinta = { x: number; y: number; r: number; gira: number; tomba: number; aceso: number; forca: number }
export class Planetas {
  private gl: GL
  prog: Prog; mapas = new Map<string, Tex>(); ids = Object.keys(PLANETAS)
  /** a superfície em alta do planeta que está perto: uma por vez */
  private fino: { id: string; t: Tex } | null = null; private vazio: Tex
  constructor(gl: GL) { this.gl = gl; this.prog = programa(gl, VS_PLANETA, FS_PLANETA); this.vazio = textura(gl, 1, 1, { alvo: false }) }
  private folha(b: ImageBitmap): Tex { const { gl } = this, t = textura(gl, b.width, b.height, { mip: true, dados: b, alvo: false }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); return t }
  poe(id: string, superficie: ImageBitmap) { this.mapas.set(id, this.folha(superficie)) }
  poePerto(id: string, superficie: ImageBitmap) { if (this.fino) apagar(this.gl, this.fino.t); this.fino = { id, t: this.folha(superficie) } }
  comeca(l: number, a: number, ruido: Tex) { const { gl, prog: p } = this; gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); liga(gl, p, 'uRuido', 1, ruido.t) }
  desenha(id: string, k: Pinta) {
    const { gl, prog: p, fino } = this, c = PLANETAS[id], m = fino?.id === id && k.r > 90 ? fino.t : this.mapas.get(id) ?? this.vazio
    liga(gl, p, 'uMapa', 0, m.t); gl.uniform1f(p.u('uLargura'), m.l); gl.uniform3f(p.u('uOnde'), k.x, k.y, k.r); gl.uniform1f(p.u('uExt'), extensao(c))
    gl.uniform1f(p.u('uGira'), k.gira); gl.uniform1f(p.u('uEixo'), c.eixo - k.tomba); gl.uniform1f(p.u('uSem'), this.ids.indexOf(id) * .173); gl.uniform1f(p.u('uAceso'), k.aceso); gl.uniform1f(p.u('uForca'), k.forca)
    gl.uniform1f(p.u('uAnel'), c.anel ?? 0); gl.uniform1f(p.u('uLua'), c.lua ? 1 : 0); gl.uniform3f(p.u('uAr'), ...absorve(c.cores[0])); gl.uniform3f(p.u('uAnelCor'), ...absorve(c.cores[1])); gl.uniform3f(p.u('uTinta'), ...absorve(c.cores[c.tipo === 'lava' ? 1 : 0])); quadro(gl)
  }
}
/** até onde o desenho vai, em raios */
export const extensao = (c: Planeta) => c.anel ? 2.36 : c.lua ? 2.1 : 1.85
/** meia largura da miniatura do índice, em raios: o anel precisa caber */
export const folgaDaMini = (c: Planeta) => c.anel === 1 ? 2.26 : c.anel ? 1.86 : 1.6
