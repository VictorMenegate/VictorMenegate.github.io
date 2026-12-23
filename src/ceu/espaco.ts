import { VS_CHEIO, cheio, programa, sorteio, textura, type GL, type Prog, type Tex } from './gl.ts'
import { MUNDO, NEBULOSAS } from './mapa.ts'
import { COMUM } from './ruido.ts'

const v2 = (id: keyof typeof NEBULOSAS) => `vec2(${NEBULOSAS[id].x.toFixed(1)},${NEBULOSAS[id].y.toFixed(1)})`

/**
 * O universo inteiro, em função da posição no mundo: qualquer retângulo pode ser assado em qualquer resolução e dá a mesma pintura.
 * Aguadas de azul, violeta e petróleo; a luz é papel que sobra: Via Láctea com poeira densa, clarões de gás macio, nuvens escuras na frente, galáxias, planetas.
 */
const FS = `${COMUM}
in vec2 vUv; out vec4 o;
uniform vec4 uRet; // x, y, largura, altura no mundo

mat2 roda(float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }

/* Gás que se espalhou no molhado: véu macio, com bojos redondos, claro no miolo. Tira tinta do fundo e põe a dela. */
void veu(inout vec3 od, vec2 p, vec2 c, vec2 r, float giro, float sem, vec3 a, vec3 b, float forca){
  vec2 d = roda(giro)*(p-c)/r; float env = exp(-dot(d,d)); if (env < .02) return;
  vec2 w = d*1.15+sem; w += .55*vec2(fbm(w*.8+3.1,4), fbm(w*.8+41.,4));
  float n = fbm(w*1.25,6), bojo = -lobos(w*1.9+sem,5), tom = smoothstep(-.22,.26,fbm(w*.8+90.,4)+.10*bojo);
  float campo = env*1.10 + .95*n + .26*bojo - .20;
  float gas = smoothstep(.02,.95,campo), claro = smoothstep(.50,1.20,campo+.10*bojo);
  od = od*(1.-(gas*.62+claro*.38)*forca) + mix(a,b,tom)*gas*(1.-.70*claro)*forca;
}

/* Nuvem de poeira na frente da luz: massa índigo, rasgada numa beira, que se desfaz na outra. */
void poeira(inout vec3 od, vec2 p, vec2 c, vec2 r, float giro, float sem, float forca){
  vec2 d = roda(giro)*(p-c)/r; float env = exp(-dot(d,d)); if (env < .03) return;
  vec2 w = d*1.2+sem; w += .5*vec2(fbm(w*.9+7.,4), fbm(w*.9+57.,4));
  float n = fbm(w*1.5,6), k = env*1.25-.62+1.10*n-.20*lobos(w*2.2+sem,5), mole = smoothstep(-.15,.30,gn(w*1.1+20.)+.4*d.y);
  float m = smoothstep(-.01,mix(.06,.55,mole),k)*forca;
  od = mix(od, (NOITE*1.02+ULTRAMAR*.62+ROXO*.18)*(1.+.40*n), m*.90);
}

/* Respingo miúdo: um ponto por casa, redondo, de papel. */
float pontos(vec2 p, float casa, float dens, float r0, float r1, int s, float aa){
  vec2 g = p/casa; ivec2 b = ivec2(floor(g)); vec2 h = sorte(b+s), h2 = sorte(b+s+777); if (h2.x > dens) return 0.;
  float r = mix(r0,r1,h2.y*h2.y*h2.y), R = clamp(r,aa*.62,aa*1.9); vec2 d = (g-vec2(b)-(.2+.6*h))*casa;
  return (1.-smoothstep(R-.55*aa,R+.55*aa,length(d)))*min(1.,(r*r)/(R*R)*1.25);
}

/* Galáxia espiral, inclinada: dois braços de papel, pó escuro entre eles. */
void galaxia(inout vec3 od, vec2 p, vec2 c, float R, float giro, float achata, vec3 cor){
  vec2 d = roda(giro)*(p-c)/R; d.y /= achata; float r = length(d); if (r > 1.6) return;
  float a = atan(d.y,d.x), n = fbm(d*3.+c.x*.01,4);
  float br = .5+.5*cos(2.*(a - 3.1*log(r+.09)) + 1.6*n), disco = exp(-r*r*3.1);
  float luz = disco*mix(.22,1.,pow(br,1.8))*(.75+.8*n) + 1.1*exp(-r*r*46.);
  float pinta = smoothstep(.55,.9,gn(d*17.+c.y))*disco*br;
  luz = clamp(luz*1.05+pinta*.4,0.,.96)*smoothstep(1.6,1.,r);
  od *= 1.-luz; od += cor*luz*(1.-.85*exp(-r*r*26.))*.72 + OCRE*.22*exp(-r*r*30.);
}

/* Planeta: aguada redonda com faixas, sombra de um lado e borda onde a tinta juntou. */
void planeta(inout vec3 od, vec2 p, vec2 c, float R, float giro, float anel, vec3 a, vec3 b, float sem){
  vec2 q = p + 1.0*vec2(gn(p/34.+sem),gn(p/34.+sem+9.)); vec2 d = roda(giro)*(q-c)/R; float r = length(d);
  if (r > 2.7) return;
  float disco = 1.-smoothstep(.985,1.015,r);
  if (disco > 0.) {
    float esf = sqrt(max(0.,1.-r*r)); float fx = d.y/(.55+.45*esf);
    float faixa = fbm(vec2(d.x*.7+sem,fx*4.6)+.35*vec2(0.,fbm(d*2.4+sem,3)),4);
    vec2 sol = roda(-giro)*vec2(0.); float sombra = smoothstep(-.35,.95,dot((q-c)/R,vec2(.62,.62))+.10*gn(d*3.+sem));
    vec3 t = mix(a,b,smoothstep(-.20,.24,faixa))*(.42+.55*smoothstep(-.4,.4,fbm(d*3.1+sem*2.,4)));
    t += (ULTRAMAR*.5+NOITE*.75)*sombra*sombra + (a*.5+ULTRAMAR*.25)*smoothstep(.86,.985,r)*.8;
    od = mix(od, t+sol.x, disco*.97);
  }
  if (anel > 0.) {
    vec2 e = vec2(d.x, d.y/.26); float s = length(e), na = gn(vec2(s*22.,sem))*.5+.5;
    float an = smoothstep(1.34,1.38,s)*(1.-smoothstep(2.16,2.24,s))*(.40+.60*na)*(1.-.8*(smoothstep(1.76,1.79,s)-smoothstep(1.84,1.87,s)));
    an *= 1.-disco*step(d.y,0.);                                                          // passa por trás em cima, pela frente embaixo
    an *= .72+.4*gn(d*4.+sem);
    od *= 1.-.88*clamp(an,0.,1.); od += (b*.42+OCRE*.16)*clamp(an,0.,1.);
  }
}

void main(){
  vec2 p = uRet.xy + vUv*uRet.zw;
  vec2 q = p + 170.*vec2(gn(p/820.+3.1), gn(p/820.+44.7)) + 60.*vec2(gn(p/270.+13.1), gn(p/270.+94.7));
  vec2 f = q + 26.*vec2(gn(p/88.+5.), gn(p/88.+55.));

  // aguadas largas, molhado no molhado: violeta e índigo de um lado, azul no meio, petróleo do outro
  float n1 = fbm(q/1150.+1.7,5), n2 = fbm(q/620.+31.,5), n3 = fbm(f/230.+61.,5), rumo = p.x/2300. + 1.15*n1 + .35*n2;
  vec3 od = mix(mix(ULTRAMAR*1.12+ROXO*.62, COBALTO*.92+ULTRAMAR*.55, smoothstep(-.80,-.05,rumo)), PRUSSIA*.95+FTALO*.52+COBALTO*.30, smoothstep(.10,.85,rumo));
  float fundo = .50 + .62*smoothstep(-.10,.40,n2+.30*n3) - .30*smoothstep(.0,.40,-n2-.2*n3);
  od = od*(.92+.38*n3+.25*n1) + NOITE*max(fundo,.10);
  od += ROXO*.50*smoothstep(.10,.50,fbm(q/900.+71.,4));

  // Via Láctea: faixa de luz macia, da esquerda embaixo para a direita em cima
  float eixo = q.y + .40*q.x - 190.*sin(q.x/980.+.5) + 20., longo = q.x*.93 - q.y*.37;
  float larg = 400.+110.*sin(longo/700.+.7), faixa = exp(-pow(eixo/larg,2.)), nucleo = exp(-pow(eixo/(larg*.45),2.));
  float nuv = fbm(f/360.+17.,6), bj = -lobos(f/300.+7.,5), fen = crista(vec2(longo/820.,eixo/330.)+vec2(3.,9.)+.26*vec2(n2,n3),4);
  float leite = faixa*(.50+1.15*nuv+.22*bj) + .42*nucleo*(.8+1.1*nuv);
  float fenda = smoothstep(.42,.86,fen)*faixa*smoothstep(1.6,.2,abs(eixo)/larg);
  float L = clamp(smoothstep(.02,1.02,leite)*(1.-.62*fenda),0.,1.);
  od *= 1.-.80*L; od += (CERULEO*.42+COBALTO*.30)*L*(1.-.55*L) + QUINACRIDONA*.26*L*smoothstep(.02,.34,n3+.4*n1) + VIOLETA*.22*L*smoothstep(.0,.35,-n1);
  od += (CARMIM*.42+ROXO*.35)*fenda*(1.-.5*fenda)*smoothstep(.02,.30,n1+.5*n3+.1);

  // clarões: ciano quase branco e malva
  veu(od, q, vec2(-900.,470.), vec2(820.,430.), -.42, 11.3, CERULEO*.62, QUINACRIDONA*.36+VIOLETA*.16, 1.);
  veu(od, q, vec2(880.,-400.), vec2(760.,330.), -.38, 23.7, CERULEO*.70+FTALO*.12, CERULEO*.35+VIOLETA*.22, .84);
  veu(od, q, ${v2('produto')}, vec2(800.,460.), .30, 37.1, FTALO*.55+CERULEO*.35, COBALTO*.55, .66);
  veu(od, q, ${v2('marketing')}, vec2(780.,440.), -.42, 53.9, QUINACRIDONA*.70, VIOLETA*.55+CARMIM*.10, .80);
  veu(od, q, ${v2('pedidos')}, vec2(760.,420.), .22, 67.7, QUINACRIDONA*.55+OCRE*.14, VIOLETA*.60, .68);
  veu(od, q, ${v2('dinheiro')}, vec2(800.,460.), -.25, 83.1, PETROLEO*.62, CERULEO*.60+PETROLEO*.15, .74);
  veu(od, q, ${v2('equipe')}, vec2(1100.,380.), .06, 97.3, COBALTO*.55+VIOLETA*.25, CERULEO*.55, .70);
  veu(od, q, vec2(-120.,-1500.), vec2(800.,300.), .1, 101.9, CERULEO*.6+COBALTO*.2, VIOLETA*.5, .62);
  veu(od, q, vec2(2850.,-250.), vec2(480.,460.), .5, 131.2, CERULEO*.5, QUINACRIDONA*.45, .6);

  // poeira escura na frente
  poeira(od, q, vec2(-420.,560.), vec2(620.,170.), -.36, 5.1, .92);
  poeira(od, q, vec2(420.,120.), vec2(520.,120.), -.44, 17.4, .80);
  poeira(od, q, vec2(-1500.,960.), vec2(720.,250.), -.20, 29.9, .90);
  poeira(od, q, vec2(1380.,-860.), vec2(640.,190.), -.40, 41.2, .82);
  poeira(od, q, vec2(1500.,560.), vec2(760.,300.), .24, 57.7, .74);
  poeira(od, q, vec2(-760.,-760.), vec2(820.,260.), .20, 71.5, .72);
  poeira(od, q, vec2(-2500.,-200.), vec2(560.,330.), .4, 83.6, .8);
  poeira(od, q, vec2(560.,1560.), vec2(900.,250.), -.1, 95.8, .8);
  od += NOITE*.85*smoothstep(.55,1.15,length(p/vec2(3350.,2080.))+.2*n1);

  // poeira de estrelas, densa na faixa e em cardumes
  float aa = max(abs(dFdx(p.x)),.05), cardume = smoothstep(-.05,.45,gn(p/260.+400.)+.6*gn(p/90.+90.)), D = clamp(.10+.80*faixa*(.45+.9*nuv+.4*cardume)+.22*cardume,0.,.92);
  float pt = max(max(pontos(p,8.,D*.80,.55,1.5,11,aa)*.9, pontos(p,15.,D*.80,.8,2.4,23,aa)), max(pontos(p,37.,.12+.62*D,1.2,4.0,37,aa), pontos(p,92.,.20+.45*D,2.,5.8,53,aa)));
  od *= 1.-.93*pt;

  // galáxias distantes
  galaxia(od, p, vec2(-90.,-720.), 205., .5, .46, ULTRAMAR*.9+VIOLETA*.5);
  galaxia(od, p, vec2(1250.,1010.), 150., -.7, .38, CERULEO*.9+ULTRAMAR*.3);
  galaxia(od, p, vec2(-2860.,-330.), 170., 1.1, .62, QUINACRIDONA*.6+VIOLETA*.4);
  galaxia(od, p, vec2(2960.,1500.), 190., .2, .34, OCRE*.5+CORAL*.3);

  planeta(od, p, vec2(1130.,-1010.), 96., -.42, 1., OCRE*.60+QUINACRIDONA*.10, TERRA*.50+QUINACRIDONA*.12, 4.);
  planeta(od, p, vec2(-2960.,-1500.), 84., .5, 0., CERULEO*1., COBALTO*.9, 31.);

  // pigmento que flocula, e o vaivém do pincel chato
  od *= 1.+.10*gn(p/19.)+.05*gn(p/7.5)+.07*gn(vec2(p.x*.7+p.y*.7,p.y*.7-p.x*.7)/vec2(520.,38.));
  od = max(od,0.); od *= 15./(15.+max(od.r,max(od.g,od.b)));

  // beira do quadro: a aguada termina em pincelada e sobra papel
  vec2 m = vec2(${MUNDO.l / 2}., ${MUNDO.a / 2}.);
  float bx = (m.x-150.-abs(p.x)) + 70.*gn(vec2(p.x/900.,p.y/46.)) + 60.*gn(p/230.);
  float by = (m.y-130.-abs(p.y)) + 40.*gn(vec2(p.x/210.,p.y/60.)) + 50.*gn(p/300.);
  float beira = min(bx,by);
  float q0 = smoothstep(-2.,4.,beira), risca = smoothstep(.0,.5,gn(vec2(p.x/300.,p.y/9.)) + beira/120.);
  od *= q0*mix(risca,1.,smoothstep(0.,130.,beira)); od *= 1.+.3*smoothstep(26.,2.,beira);
  o = guarda(od, 0.);
}`

/** Retorno (couve-flor): a água volta, empurra o pigmento e ele seca num contorno crespo. Carimbado por multiplicação sobre o que já foi assado. */
const VS_RETORNO = `precision highp float;
layout(location=0) in vec4 aR; // x, y, raio, semente
uniform vec4 uRet; out vec2 vPos; flat out vec4 vR;
void main(){ vec2 q = vec2(gl_VertexID&1, gl_VertexID>>1)*2.-1.; vPos = aR.xy + q*aR.z*1.75; vR = aR; vec2 u = (vPos-uRet.xy)/uRet.zw; gl_Position = vec4(u*2.-1., 0., 1.); }`
const FS_RETORNO = `${COMUM}
in vec2 vPos; flat in vec4 vR; out vec4 o;
void main(){
  vec2 p = vPos; float R = vR.z, s = vR.w, forca = (.10+.20*fract(s*3.7))*smoothstep(40.,150.,R);
  float r = length(p-vR.xy)/R + .44*lobos(p/(R*.72)+s, 4) + .62*gn(p/(R*1.25)+s*3.) + .10;
  float dentro = (1.-smoothstep(.93,1.,r))*(.55+.45*smoothstep(.2,1.,r));
  float borda = smoothstep(.72,.985,r)*(1.-smoothstep(.985,1.03,r))*(.25+.75*smoothstep(-.35,.35,gn(p/(R*.7)+s*7.)));
  float beira = 1.-smoothstep(1.45,1.72,max(abs(p.x-vR.x),abs(p.y-vR.y))/R);
  float f = mix(1., (1.-.34*dentro*forca)*(1.+.60*borda*forca), beira);
  o = vec4(vec3(sqrt(f)*.5), .5);
}`

export class Espaco {
  retorno!: Prog; vao!: WebGLVertexArrayObject; qtd = 0
  base: Tex; prog!: Prog
  gl: GL
  /** `pronta`: o universo já pintado (public/universo.webp), para quem não tem placa de vídeo */
  constructor(gl: GL, largura: number, pronta?: ImageBitmap) {
    this.gl = gl
    if (pronta) { this.base = textura(gl, pronta.width, pronta.height, { mip: true, dados: pronta, alvo: false }); gl.bindTexture(gl.TEXTURE_2D, this.base.t); gl.generateMipmap(gl.TEXTURE_2D); return }
    this.prog = programa(gl, VS_CHEIO, FS)
    this.retorno = programa(gl, VS_RETORNO, FS_RETORNO)
    const r = sorteio(360), d: number[] = []
    for (let y = -6; y < 6; y++) for (let x = -9; x < 9; x++) { if (r() > .07) continue; const h = r(); d.push((x + r()) * 360, (y + r()) * 350, 62 + 190 * Math.pow(h, 1.6), r() * 60) }
    this.qtd = d.length / 4; this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(null)
    this.base = textura(gl, largura, Math.round(largura * MUNDO.a / MUNDO.l), { mip: true })
  }
  /** assa um pedaço (faixa horizontal i de n) de um retângulo do mundo num alvo */
  assa(alvo: Tex, ret: [number, number, number, number], i = 0, n = 1) {
    const { gl, prog } = this
    gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.fb); gl.viewport(0, 0, alvo.l, alvo.a); gl.disable(gl.BLEND)
    const y0 = Math.floor(alvo.a * i / n), y1 = Math.floor(alvo.a * (i + 1) / n)
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, alvo.l, y1 - y0)
    gl.useProgram(prog.p); gl.uniform4f(prog.u('uRet'), ...ret); cheio(gl)
    gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); gl.useProgram(this.retorno.p); gl.uniform4f(this.retorno.u('uRet'), ...ret); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.qtd); gl.disable(gl.BLEND)
    gl.disable(gl.SCISSOR_TEST)
  }
  assaBase(i: number, n: number) {
    this.assa(this.base, [-MUNDO.l / 2, -MUNDO.a / 2, MUNDO.l, MUNDO.a], i, n)
    if (i === n - 1) { const { gl } = this; gl.bindTexture(gl.TEXTURE_2D, this.base.t); gl.generateMipmap(gl.TEXTURE_2D) }
  }
}

export const FONTES_ESPACO: [string, string][] = [[VS_CHEIO, FS], [VS_RETORNO, FS_RETORNO]]
