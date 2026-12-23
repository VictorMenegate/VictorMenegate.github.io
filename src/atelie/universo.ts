import { RF, VIA_N, VIA_T } from '../ceu/espaco.ts'
import { VS_CHEIO, absorve, cheio, programa, sorteio, textura, type GL, type Prog, type Tex } from '../ceu/gl.ts'
import { COMUM, TINTA } from '../ceu/ruido.ts'
import { COMUM3 } from './ruido3.ts'

const G = Math.PI / 180, dir = (lon: number, lat: number) => [Math.cos(lat * G) * Math.sin(lon * G), Math.sin(lat * G), Math.cos(lat * G) * Math.cos(lon * G)]
const mistura = (t: Partial<Record<keyof typeof TINTA, number>>) => Object.entries(t).reduce((s, [n, k]) => absorve(TINTA[n as keyof typeof TINTA]).map((v, i) => v * k + s[i]), [0, 0, 0])
type T = Parameters<typeof mistura>[0]

/** véus de gás: longitude, latitude, raios, giro, semente, as duas tintas, força. Um por região, os outros soltos. */
const VEUS: [number, number, number, number, number, number, T, T, number][] = [
  [-28, -15, 820, 430, -.42, 11.3, { ceruleo: .62 }, { quinacridona: .36, violeta: .16 }, 1],
  [27, 12, 760, 330, -.38, 23.7, { ceruleo: .70, ftalo: .12 }, { ceruleo: .35, violeta: .22 }, .84],
  [-124, 10, 820, 470, .30, 37.1, { ftalo: .55, ceruleo: .35 }, { cobalto: .55 }, .74],
  [105, 14, 800, 450, -.42, 53.9, { quinacridona: .70 }, { violeta: .55, carmim: .10 }, .82],
  [-70, -5, 780, 430, .22, 67.7, { quinacridona: .55, ocre: .14 }, { violeta: .60 }, .72],
  [64, -9, 800, 460, -.25, 83.1, { petroleo: .62 }, { ceruleo: .60, petroleo: .15 }, .76],
  [168, 3, 1050, 420, .06, 97.3, { cobalto: .55, violeta: .25 }, { ceruleo: .55 }, .80],
  [-4, 47, 800, 300, .1, 101.9, { ceruleo: .60, cobalto: .20 }, { violeta: .50 }, .62],
  [138, -36, 620, 430, .5, 131.2, { ceruleo: .50 }, { quinacridona: .45 }, .68],
  [-150, -40, 800, 380, -.3, 151.7, { quinacridona: .46, coral: .14 }, { violeta: .50 }, .70],
  [152, 43, 780, 360, .25, 171.3, { ftalo: .50, petroleo: .20 }, { cobalto: .50 }, .64],
  [-86, 45, 820, 340, -.2, 191.9, { ceruleo: .55 }, { quinacridona: .40, violeta: .20 }, .66],
  [38, -49, 820, 320, .15, 213.1, { violeta: .50 }, { ceruleo: .50 }, .62],
  [-48, -50, 700, 330, -.12, 233.3, { ceruleo: .50, petroleo: .22 }, { cobalto: .50 }, .60],
  [72, 47, 760, 330, .2, 257.9, { quinacridona: .48 }, { violeta: .50 }, .62],
  [-160, 74, 760, 460, .7, 277.7, { ceruleo: .5 }, { violeta: .5 }, .6],
  [100, -78, 760, 460, -.6, 299.1, { petroleo: .5 }, { violeta: .5 }, .6],
]
/** nuvens escuras na frente da luz: longitude, latitude, raios, giro, semente, força */
const POEIRA: [number, number, number, number, number, number, number][] = [
  [-13, -17.5, 620, 170, -.36, 5.1, .92], [13, -3.7, 520, 120, -.44, 17.4, .80], [-46, -30, 720, 250, -.20, 29.9, .90], [43, 26.6, 640, 190, -.40, 41.2, .82], [47, -17, 760, 300, .24, 57.7, .74],
  [-24, 24, 820, 260, .20, 71.5, .72], [-78, 5, 560, 300, .4, 83.6, .80], [17, -49, 900, 250, -.1, 95.8, .80], [108, -4, 640, 190, .34, 107.3, .84], [93, 35, 760, 240, -.16, 119.9, .78],
  [146, 27, 700, 200, .22, 131.4, .82], [178, -20, 780, 230, -.28, 143.6, .84], [-158, 11, 640, 170, .30, 157.2, .82], [-140, -12, 600, 200, .5, 169.8, .78], [-112, 25, 760, 240, -.2, 181.1, .80],
  [-100, -34, 720, 240, .16, 193.7, .80], [-58, 38, 740, 220, .28, 207.9, .74], [122, -52, 820, 240, -.14, 221.5, .78], [-172, 50, 820, 240, .1, 237.3, .76],
]
/** galáxias distantes: longitude, latitude, raio, giro, achatamento, tinta */
const GALAXIAS: [number, number, number, number, number, T][] = [
  [-3, 24, 205, .5, .46, { ultramar: .9, violeta: .5 }], [29, -30, 150, -.7, .38, { ceruleo: .9, ultramar: .3 }], [-84, 4, 165, 1.1, .62, { quinacridona: .6, violeta: .4 }], [62, -32, 170, .2, .34, { ocre: .5, coral: .3 }],
  [134, -5, 185, -.5, .42, { quinacridona: .7, violeta: .3 }], [-151, -1, 175, .8, .5, { ceruleo: .8, petroleo: .3 }], [95, 32, 150, .3, .36, { violeta: .8, ultramar: .3 }], [-118, -17, 140, -1.0, .55, { ocre: .45, coral: .35 }], [-41, 31, 160, -.3, .4, { ceruleo: .8, violeta: .3 }], [180, 38, 180, .6, .45, { coral: .5, quinacridona: .4 }],
]
const v3 = (v: number[]) => `vec3(${v.map((x) => x.toFixed(6)).join(',')})`


/** Onde cada pixel olha: uma face do cubo, com o ângulo dividido por igual. */
const ONDE = `#define RF ${RF.toFixed(1)}
uniform int uFace; uniform float uLado; // qual das seis, e quantos px ela tem de lado
vec3 daFace(int f, vec2 p){ vec2 t = tan(p*.78539816); return normalize(f == 0 ? vec3(1.,-t.y,-t.x) : f == 1 ? vec3(-1.,-t.y,t.x) : f == 2 ? vec3(t.x,1.,t.y) : f == 3 ? vec3(t.x,-1.,-t.y) : f == 4 ? vec3(t.x,-t.y,1.) : vec3(-t.x,-t.y,-1.)); }
/* direção de um ponto do quadro, de -1 a 1, e o tamanho de um pixel ali, em unidades */
vec3 olha(vec2 p, out float aa){ aa = 1.57079633*RF/uLado; return daFace(uFace, p); }
/* onde d cai no papel encostado na esfera em c, em unidades: leste para a direita, sul para baixo */
vec2 planta(vec3 d, vec3 c){ vec3 e = normalize(vec3(c.z,0.,-c.x)), n = cross(c,e); vec2 q = vec2(dot(d,e),-dot(d,n)); float s = length(q); return q*(atan(s,dot(d,c))/max(s,1e-6))*RF; }
`

/**
 * O universo inteiro em função da direção em que se olha: cada face sai em qualquer tamanho e dá a mesma pintura, sem emenda.
 * Aguadas de azul, violeta e petróleo; a luz é papel que sobra: Via Láctea com poeira densa, clarões de gás macio, nuvens escuras na frente, galáxias.
 */
const FS = `${COMUM}${COMUM3}${ONDE}
#define NV ${VEUS.length}
#define NP ${POEIRA.length}
#define NG ${GALAXIAS.length}
in vec2 vUv; out vec4 o;
uniform vec4 uVeu[${VEUS.length * 4}], uPo[${POEIRA.length * 2}], uGal[${GALAXIAS.length * 3}];
const vec3 VN = ${v3(VIA_N)}, VT = ${v3(VIA_T)};
/* o ruído de três dimensões com o contraste do de duas, para o qual a pintura foi afinada */
float N(vec3 p){ return 1.104*n3(p); }
float F(vec3 p, int n){ return 1.104*f3(p,n); }
vec3 N3(vec3 p){ vec3 b = floor(p), f = p-b, u = f*f*f*(f*(f*6.-15.)+10.), s = vec3(0.); ivec3 i = ivec3(b);
  for(int k=0;k<8-uMenos;k++){ ivec3 c = ivec3(k&1,(k>>1)&1,k>>2); vec3 g = s3(i+c)*2.-1., h = f-vec3(c), w = mix(1.-u,u,vec3(c)); s += w.x*w.y*w.z*vec3(dot(g,h),dot(g.yzx,h),dot(g.zxy,h)); } return 1.38*s; }
float lobos3(vec3 p, int o){ float s=0., a=.55; for(int k=0;k<o-uMenos;k++){ s += a*(abs(N(p))*2.-.55); p = p.yzx*2.1 + 9.1; a *= .52; } return s; }
float crista3(vec3 p, int o){ float s=0., a=.55, w=1.; for(int k=0;k<o-uMenos;k++){ float n = max(0., 1.-abs(N(p))*2.6); n *= n; s += a*n*w; w = clamp(n*1.8,0.,1.); p = p.yzx*2.08+11.7; a *= .55; } return s; }

mat2 roda(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }

/* Gás que se espalhou no molhado: véu macio, com bojos redondos, claro no miolo. Tira tinta do fundo e põe a dela. */
void veu(inout vec3 od, vec2 p, vec2 r, float giro, float sem, vec3 a, vec3 b, float forca){
  vec2 d = roda(giro)*p/r; float env = exp(-dot(d,d)); if (env < .02) return;
  vec2 w = d*1.15+sem; w += .55*vec2(fbm(w*.8+3.1,4), fbm(w*.8+41.,4));
  float n = fbm(w*1.25,6), bojo = -lobos(w*1.9+sem,5), tom = smoothstep(-.22,.26,fbm(w*.8+90.,4)+.10*bojo);
  float campo = env*1.10 + .95*n + .26*bojo - .20;
  float gas = smoothstep(.02,.95,campo), claro = smoothstep(.50,1.20,campo+.10*bojo);
  od = od*(1.-(gas*.62+claro*.38)*forca) + mix(a,b,tom)*gas*(1.-.70*claro)*forca;
}

/* Nuvem de poeira na frente da luz: massa índigo, rasgada numa beira, que se desfaz na outra. */
void poeira(inout vec3 od, vec2 p, vec2 r, float giro, float sem, float forca){
  vec2 d = roda(giro)*p/r; float env = exp(-dot(d,d)); if (env < .03) return;
  vec2 w = d*1.2+sem; w += .5*vec2(fbm(w*.9+7.,4), fbm(w*.9+57.,4));
  float n = fbm(w*1.5,6), k = env*1.25-.62+1.10*n-.20*lobos(w*2.2+sem,5), mole = smoothstep(-.15,.30,gn(w*1.1+20.)+.4*d.y);
  float m = smoothstep(-.03,mix(.16,.70,mole),k)*forca, borda = smoothstep(.0,.10,k)*smoothstep(.30,.08,k)*(1.-mole);
  od = mix(od, od*.42 + (NOITE*.62+ULTRAMAR*.50+ROXO*.16)*(1.+.75*n+.22*borda), m*.92);
}

/* em que face do cubo cai a direção, e onde nela, de -1 a 1 */
vec2 naFace(vec3 d, out int f){ vec3 m = abs(d); vec2 t;
  if (m.x >= m.y && m.x >= m.z) { f = d.x > 0. ? 0 : 1; t = vec2(-d.z*sign(d.x),-d.y)/m.x; } else if (m.y >= m.z) { f = d.y > 0. ? 2 : 3; t = vec2(d.x,d.z*sign(d.y))/m.y; } else { f = d.z > 0. ? 4 : 5; t = vec2(d.x*sign(d.z),-d.y)/m.z; }
  return atan(t)*1.27323954; }
/* Respingo miúdo: um ponto por casa, redondo, de papel. As casas fecham na beira da face. */
float pontos(vec3 d, int f, vec2 ab, float casas, float dens, float r0, float r1, int s, float aa){
  ivec2 b = ivec2(floor(ab*casas)), id = b + ivec2(f*977+s, s*3-f*613); vec2 h = sorte(id), h2 = sorte(id+777); if (h2.x > dens) return 0.;
  float r = mix(r0,r1,h2.y*h2.y*h2.y), R = clamp(r,aa*.62,aa*1.9);
  return (1.-smoothstep(R-.55*aa,R+.55*aa,length(d-daFace(f,(vec2(b)+.2+.6*h)/casas))*RF))*min(1.,(r*r)/(R*R)*1.25);
}

/* Galáxia espiral, inclinada: dois braços de papel, pó escuro entre eles. */
void galaxia(inout vec3 od, vec2 p, float R, float giro, float achata, float sem, vec3 cor){
  vec2 d = roda(giro)*p/R; d.y /= achata; float r = length(d); if (r > 1.6) return;
  float a = atan(d.y,d.x), n = fbm(d*3.+sem,4);
  float br = .5+.5*cos(2.*(a - 3.1*log(r+.09)) + 1.6*n), disco = exp(-r*r*3.1);
  float luz = disco*mix(.22,1.,pow(br,1.8))*(.75+.8*n) + 1.1*exp(-r*r*46.);
  float pinta = smoothstep(.55,.9,gn(d*17.+sem*7.))*disco*br;
  luz = clamp(luz*1.05+pinta*.4,0.,.96)*smoothstep(1.6,1.,r);
  od *= 1.-luz; od += cor*luz*(1.-.85*exp(-r*r*26.))*.72 + OCRE*.22*exp(-r*r*30.);
}

/* rgb = tinta; a = onde há estrela, que o grão do papel não entorta */
vec4 pinta(vec3 d, float aa){
  vec3 p = d*RF, q = p + 170.*N3(p/820.+3.1) + 60.*N3(p/270.+13.1), f = q + 26.*N3(p/88.+5.), D = normalize(q);

  // aguadas largas, molhado no molhado: violeta e índigo de um lado, azul no meio, petróleo do outro
  float n1 = F(q/1150.+1.7,5), n2 = F(q/620.+31.,5), nm = F(f/230.+61.,5), rumo = d.x*.92 + 1.15*n1 + .35*n2;
  vec3 od = mix(mix(ULTRAMAR*1.12+ROXO*.62, COBALTO*.92+ULTRAMAR*.55, smoothstep(-.80,-.05,rumo)), PRUSSIA*.95+FTALO*.52+COBALTO*.30, smoothstep(.10,.85,rumo));
  float fundo = .50 + .62*smoothstep(-.10,.40,n2+.30*nm) - .30*smoothstep(.0,.40,-n2-.2*nm);
  od = od*(.92+.38*nm+.25*n1) + NOITE*max(fundo,.10);
  od += ROXO*.50*smoothstep(.10,.50,F(q/900.+71.,4));

  // Via Láctea: faixa de luz macia em volta do céu todo
  float a = atan(dot(D,VT),D.z), eixo = asin(clamp(dot(D,VN),-1.,1.))*RF - 190.*sin(2.*a+.5) + 20.;
  float larg = 400.+110.*sin(4.*a+.7), faixa = exp(-pow(eixo/larg,2.)), nucleo = exp(-pow(eixo/(larg*.45),2.));
  float nuv = F(f/360.+17.,6), bj = -lobos3(f/300.+7.,5), fen = crista3(vec3(vec2(sin(a),cos(a))*(RF/820.),eixo/330.)+vec3(3.,9.,5.)+.26*vec3(n2,nm,n1),4);
  float leite = faixa*(.50+1.15*nuv+.22*bj) + .42*nucleo*(.8+1.1*nuv);
  float fenda = smoothstep(.42,.86,fen)*faixa*smoothstep(1.6,.2,abs(eixo)/larg);
  float L = clamp(smoothstep(.02,1.02,leite)*(1.-.62*fenda),0.,1.);
  od *= 1.-.80*L; od += (CERULEO*.42+COBALTO*.30)*L*(1.-.55*L) + QUINACRIDONA*.26*L*smoothstep(.02,.34,nm+.4*n1) + VIOLETA*.22*L*smoothstep(.0,.35,-n1);
  od += (CARMIM*.42+ROXO*.35)*fenda*(1.-.5*fenda)*smoothstep(.02,.30,n1+.5*nm+.1);

  for(int k=0;k<NV-uMenos;k++){ vec4 c = uVeu[k*4], r = uVeu[k*4+1], t = uVeu[k*4+2]; if (dot(D,c.xyz) > t.w) veu(od, planta(D,c.xyz), r.xy, c.w, r.z, t.rgb, uVeu[k*4+3].rgb, r.w); }
  for(int k=0;k<NP-uMenos;k++){ vec4 c = uPo[k*2], r = uPo[k*2+1]; if (dot(D,c.xyz) > cos(1.9*r.x/RF)) poeira(od, planta(D,c.xyz), r.xy, c.w, r.z, r.w); }

  // poeira de estrelas, densa na faixa e em cardumes
  float cardume = smoothstep(-.05,.45,N(p/260.+400.)+.6*N(p/90.+90.)), De = clamp(.10+.80*faixa*(.45+.9*nuv+.4*cardume)+.22*cardume,0.,.92);
  int fa; vec2 ab = naFace(d, fa);
  float pt = max(max(pontos(d,fa,ab,182.,De*.80,.55,1.5,11,aa)*.9, pontos(d,fa,ab,97.,De*.80,.8,2.4,23,aa)), max(pontos(d,fa,ab,39.,.12+.62*De,1.2,4.0,37,aa), pontos(d,fa,ab,16.,.20+.45*De,2.,5.8,53,aa)));
  od *= 1.-.93*pt;

  for(int k=0;k<NG-uMenos;k++){ vec4 c = uGal[k*3], r = uGal[k*3+1]; if (dot(d,c.xyz) > .955) galaxia(od, planta(d,c.xyz), r.x, c.w, r.y, r.z, uGal[k*3+2].rgb); }

  // pigmento que flocula, e o vaivém do pincel chato
  od *= 1.+.10*N(p/19.)+.05*N(p/7.5)+.07*N(vec3(dot(p,vec3(.36,.93,.10)),dot(p,vec3(.93,-.36,.0)),p.z)/vec3(38.,520.,520.));
  od = max(od,0.); od *= 15./(15.+max(od.r,max(od.g,od.b)));
  return vec4(od, pt);
}
void main(){ float aa; vec3 d = olha(vUv*2.-1., aa); vec4 t = pinta(d, aa); o = guarda(t.rgb, t.a); }`

/** Retorno (couve-flor): a água volta, empurra o pigmento e ele seca num contorno crespo. Carimbado por multiplicação sobre o que já foi assado. */
const VS_RETORNO = `${COMUM}${ONDE}
layout(location=0) in vec4 aR; layout(location=1) in float aS; // direção e raio; semente
out vec2 vP; flat out vec4 vR; flat out float vS;
/* onde a direção cai no quadro, de -1 a 1, ou além */
vec2 cai(vec3 d){
  vec3 t = uFace == 0 ? vec3(-d.z,-d.y,d.x) : uFace == 1 ? vec3(d.z,-d.y,-d.x) : uFace == 2 ? vec3(d.x,d.z,d.y) : uFace == 3 ? vec3(d.x,-d.z,-d.y) : uFace == 4 ? vec3(d.x,-d.y,d.z) : vec3(-d.x,-d.y,-d.z); return atan(t.xy,t.zz)*1.27323954;
}
void main(){
  vec3 c = aR.xyz, e = normalize(vec3(c.z,0.,-c.x)), n = cross(c,e); float al = aR.w*1.75*1.54/RF; vec2 m0 = vec2(9.), m1 = vec2(-9.);
  for(int k=0;k<8-uMenos;k++){ float a = float(k)*.78539816; vec2 s = cai(c*cos(al)+(e*cos(a)+n*sin(a))*sin(al)); m0 = min(m0,s); m1 = max(m1,s); }
  float frente = dot(c,daFace(uFace,vec2(0.)))-cos(.956+al);
  vec2 q = vec2(gl_VertexID&1, gl_VertexID>>1); vP = mix(clamp(m0,-1.,1.),clamp(m1,-1.,1.),q); vR = aR; vS = aS; gl_Position = vec4(frente > 0. ? vP : vec2(2.), 0., 1.); }`
const FS_RETORNO = `${COMUM}${ONDE}
in vec2 vP; flat in vec4 vR; flat in float vS; out vec4 o;
void main(){
  float aa; vec2 p = planta(olha(vP, aa), vR.xyz); float R = vR.w, s = vS, forca = (.10+.20*fract(s*3.7))*smoothstep(40.,150.,R);
  float r = length(p)/R + .44*lobos(p/(R*.72)+s, 4) + .62*gn(p/(R*1.25)+s*3.) + .10;
  float dentro = (1.-smoothstep(.93,1.,r))*(.55+.45*smoothstep(.2,1.,r));
  float borda = smoothstep(.72,.985,r)*(1.-smoothstep(.985,1.03,r))*(.25+.75*smoothstep(-.35,.35,gn(p/(R*.7)+s*7.)));
  float f = mix(1., (1.-.34*dentro*forca)*(1.+.60*borda*forca), 1.-smoothstep(1.45,1.72,max(abs(p.x),abs(p.y))/R));
  o = vec4(vec3(sqrt(f)*.5), .5);
}`

/** Pinta as seis faces do universo. Pesado de compilar e de rodar: só no ateliê, nunca no site. */
export class Universo {
  private gl: GL
  private tinta: Prog; private retorno: Prog; private vao: WebGLVertexArrayObject; private qtd: number
  constructor(gl: GL) {
    this.gl = gl
    const p = this.tinta = programa(gl, VS_CHEIO, FS); this.retorno = programa(gl, VS_RETORNO, FS_RETORNO)
    gl.useProgram(p.p)
    gl.uniform4fv(p.u('uVeu'), VEUS.flatMap(([lo, la, rx, ry, g, s, a, b, k]) => [...dir(lo, la), g, rx, ry, s, k, ...mistura(a), Math.cos(Math.min(3, 2 * Math.max(rx, ry) / RF)), ...mistura(b), 0]))
    gl.uniform4fv(p.u('uPo'), POEIRA.flatMap(([lo, la, rx, ry, g, s, k]) => [...dir(lo, la), g, rx, ry, s, k]))
    gl.uniform4fv(p.u('uGal'), GALAXIAS.flatMap(([lo, la, r, g, ac, t], i) => [...dir(lo, la), g, r, ac, i * 5.3 + 1, 0, ...mistura(t), 0]))
    const r = sorteio(360), d: number[] = []
    for (let i = 0; i < 34; i++) { const y = r() * 1.8 - .9, a = r() * 2 * Math.PI, c = Math.sqrt(1 - y * y); d.push(c * Math.sin(a), y, c * Math.cos(a), 62 + 190 * r() ** 1.6, r() * 60) }
    this.qtd = d.length / 5; this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW)
    for (const [i, n, o] of [[0, 4, 0], [1, 1, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 20, o); gl.vertexAttribDivisor(i, 1) }
    gl.bindVertexArray(null)
  }
  /** em faixas: uma face grande inteira num desenho só poderia passar do tempo que a placa dá a cada um */
  face(qual: number, lado: number, faixas = 8): Tex {
    const { gl, tinta, retorno } = this, t = textura(gl, lado, lado); gl.viewport(0, 0, lado, lado); gl.enable(gl.SCISSOR_TEST)
    for (let k = 0; k < faixas; k++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.scissor(0, Math.floor(lado * k / faixas), lado, Math.ceil(lado / faixas))
      for (const p of [tinta, retorno]) {
        gl.useProgram(p.p); gl.uniform1i(p.u('uFace'), qual); gl.uniform1f(p.u('uLado'), lado)
        if (p === tinta) { gl.disable(gl.BLEND); cheio(gl) } else { gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.qtd) }
      }
      gl.finish()
    }
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); return t
  }
}
