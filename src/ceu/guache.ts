import { VS_CHEIO, cheio, programa, textura, type GL, type Tex } from './gl.ts'
import { COMUM, ESC } from './ruido.ts'

/** Dezesseis respingos: 0 a 9 gotas redondas, 10 a 15 estrelas de quatro pontas finas, com halo. r = cobre, g = espessura. */
const FS_ATLAS = `${COMUM}
in vec2 vUv; out vec4 o;
void main(){
  vec2 g = vUv*4.; ivec2 cel = ivec2(floor(g)); int id = cel.y*4+cel.x; float S = float(id)*13.7+2.; vec2 p = fract(g)*2.-1.;
  vec2 w = p + .035*vec2(gn(p*5.+S),gn(p*5.+S+9.)) + .014*vec2(gn(p*17.+S),gn(p*17.+S+9.));
  float c = 0., t = .0;
  if (id < 10) {
    float r = length(w*vec2(1.,mix(.92,1.08,sorte(ivec2(id,2)).x)))/mix(.42,.50,sorte(ivec2(id,3)).x) + .07*gn(w*2.3+S) + .035*lobos(w*3.4+S,3);
    c = 1.-smoothstep(.93,1.04,r); t = c*(.80+.20*smoothstep(.2,1.,r)); c = max(c, .20*exp(-r*r*.9)*smoothstep(1.,.7,length(p)));
  } else {
    // brilho em cruz: quatro pontas finas e compridas, quatro curtas em algumas, um halo ralo em volta
    float r = length(w), nuc = 1.-smoothstep(.090,.125,r+.02*gn(w*7.+S)), V = mix(.86,.97,sorte(ivec2(id,8)).x), H = V*mix(.58,.82,sorte(ivec2(id,8)).y);
    for (int k=0;k<8-uMenos;k++){ bool diag = k > 3; if (diag && id%2 == 0) continue; float an = float(k)*1.5707963+(diag ? .785398 : 0.), Lk = diag ? .34 : ((k%2==1) ? V : H)*mix(.90,1.04,sorte(ivec2(id*9+k,15)).x);
      vec2 e = vec2(cos(an),sin(an)); float x = dot(p,e), y = dot(p,vec2(-e.y,e.x)) + .006*sin(x*7.+S), m = (diag ? .040 : .062)*pow(clamp(1.-x/Lk,0.,1.),1.9)+.004;
      float s = (1.-smoothstep(m-.008,m+.012,abs(y)))*step(0.,x)*smoothstep(Lk,Lk*.92,x); c = max(c,s); }
    c = max(c,nuc); t = c; c = max(c, .34*exp(-r*r*15.)+.12*exp(-r*r*4.5)*smoothstep(1.,.7,r)); 
  }
  o = vec4(c, t, 0., c);
}`
export function assaRespingos(gl: GL): Tex {
  const t = textura(gl, 1024, 1024, { mip: true }), p = programa(gl, VS_CHEIO, FS_ATLAS)
  gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, 1024, 1024); gl.disable(gl.BLEND); cheio(gl)
  gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D)
  return t
}

/** Respingos instanciados. Na entrada cada estrela vem do fundo, do meio para fora, estica no caminho e para no lugar. */
export const VS_RESPINGO = `precision highp float;
layout(location=0) in vec4 aPos;  // x, y, tamanho, fundo (paralaxe)
layout(location=1) in vec4 aMod;  // célula, ângulo, tom, hora da chegada
uniform vec4 uCam;   // x, y, zoom, ganho de tamanho
uniform vec2 uTela;  // px
uniform float uHora, uMinPx, uMaxPx;
uniform vec3 uPar;   // ponteiro em px, aproximação de referência
out vec2 vP; out vec2 vCel; out float vTom, vForca;
void main(){
  vec2 q = vec2(gl_VertexID&1, gl_VertexID>>1)*2.-1.;
  float h = clamp((uHora-aMod.w)/.9, 0., 1.);
  float voo = 1.-h; voo *= voo;
  float bate = h >= 1. ? 1.+.12*exp(-(uHora-aMod.w-.9)*9.) : 1.12;
  float tam = clamp(aPos.z*uCam.z*uCam.w, uMinPx, uMaxPx)*bate;
  float c = cos(aMod.y), s = sin(aMod.y);
  vec2 r = mat2(c,s,-s,c)*q;
  float w = aPos.w, zc = uPar.z*pow(uCam.z/uPar.z, 1.-(1.-w)*.75);
  vec2 lugar = (aPos.xy-uCam.xy*w)*zc - uPar.xy*(w-1.);
  if (h < 1.) { vec2 d = normalize(lugar+vec2(.01)); r = d*q.x*(1.+4.*voo) + vec2(-d.y,d.x)*q.y*.6; }
  vec2 px = lugar*(1.-.86*voo) + r*tam*(1.-.6*voo);
  vP = q*.5+.5; float id = aMod.x; vCel = vec2(mod(id,4.), floor(id/4.));
  vTom = aMod.z; vForca = step(.001,h)*mix(.55,1.,h)*mix(.58,1.,smoothstep(1.2,4.2,aPos.z*uCam.z/uMinPx));
  gl_Position = vec4(px/uTela*vec2(2.,-2.), 0., 1.);
}`
const TONS = `vec3 tom(float t){ return t < .5 ? vec3(.02,.012,.0) : t < 1.5 ? OCRE*.42 : t < 2.5 ? CORAL*.40 : t < 3.5 ? CERULEO*.30 : QUINACRIDONA*.34; }`
export const FS_RESPINGO = `${COMUM}
in vec2 vP, vCel; in float vTom, vForca; out vec4 o; uniform sampler2D uAtlas; 
${TONS}
void main(){
  vec2 uv = (vCel+clamp(vP,.004,.996))/4.;
  vec4 a = texture(uAtlas, uv);
  if (a.r < .01) discard;
  float c = a.r*(.62+.38*a.g)*vForca;
  o = vec4(tom(vTom)*c/ESC, c*.97);
}`

/** Linha de constelação: guache quase seco, puxado à mão, com um fio de tinta escura ao lado para aparecer também no claro. */
export const VS_LINHA = `precision highp float;
layout(location=0) in vec4 aPos; // x, y, normal x, y
layout(location=1) in vec4 aMod; // lado (-1..1), distância ao longo, ordem no desenho (0..1), lugar no próprio traço (0..1)
uniform vec4 uCam; uniform vec2 uTela; uniform float uLarg, uMinPx;
out float vLado, vS, vT, vPx, vPonta;
void main(){
  float meia = max(uLarg*uCam.z*.5, uMinPx) + 2.2;
  vec2 px = (aPos.xy-uCam.xy)*uCam.z + aPos.zw*aMod.x*meia;
  vLado = aMod.x*meia; vS = aMod.y; vT = aMod.z; vPonta = min(aMod.w, 1.-aMod.w); vPx = meia-2.2;
  gl_Position = vec4(px/uTela*vec2(2.,-2.),0.,1.);
}`
export const FS_LINHA = `${COMUM}
in float vLado, vS, vT, vPx, vPonta; out vec4 o; uniform sampler2D uRuido; uniform float uAte, uForca;
void main(){
  if (vT > uAte) discard;
  float n = texture(uRuido, vec2(vS/620., .13)).r, f = texture(uRuido, vec2(vS/210., vLado/170.+.5)).b, g = texture(uRuido, vec2(vS/260.,.71)).a;
  float meia = vPx*(.34+1.35*n)*(.72+.6*texture(uRuido, vec2(vS/95.,.37)).r)*(.30+.70*smoothstep(-.005,.16,vPonta));   // a ponta do pincel entra e sai fina
  float l = abs(vLado + (g-.5)*(2.2+.5*vPx) + (f-.5)*.7);
  float c = 1.-smoothstep(meia-.55, meia+.55, l);
  c *= mix(1., smoothstep(.36,.60,f), smoothstep(.46,.68,g));          // onde o pincel secou
  c *= smoothstep(0.,.018,uAte-vT);
  float fio = (1.-smoothstep(meia+.2, meia+2.1, l))*(1.-c);
  float k = c*uForca;
  o = vec4((ULTRAMAR*.20+INDIGO*.10)*fio*uForca/ESC, k*.94);
}`

/** Estrela cadente: risco fino que engrossa até a cabeça. */
export const VS_RISCO = `precision highp float;
uniform vec4 uRisco; uniform vec2 uTam, uTela; out vec2 vQ;
void main(){ vec2 q = vec2(gl_VertexID&1, gl_VertexID>>1); vQ = vec2(q.x, q.y*2.-1.); vec2 d = uRisco.zw, n = vec2(-d.y,d.x); float g = uTam.y*5.;
  vec2 px = uRisco.xy + d*(g - q.x*(uTam.x+g)) + n*vQ.y*g; vec2 u = px/uTela; gl_Position = vec4(u.x*2.-1., 1.-u.y*2., 0., 1.); vQ.x = (q.x*(uTam.x+g)-g); }`
export const FS_RISCO = `precision highp float; in vec2 vQ; out vec4 o; uniform vec2 uTam; uniform float uForca;
void main(){ float g = uTam.y*5., y = abs(vQ.y)*g, x = vQ.x, k = clamp(1.-x/uTam.x,0.,1.), m = uTam.y*pow(k,.8)*.8;
  float c = x > 0. ? (1.-smoothstep(m-.6,m+.8,y))*pow(k,.6) : 0., r = length(vec2(x,y)); c = max(c, 1.-smoothstep(uTam.y*.9,uTam.y*1.5,r)); c = max(c, .42*exp(-r*r/(g*g*.14)));
  c *= uForca; if (c < .004) discard; o = vec4(vec3(.05,.02,.0)*c/${ESC.toFixed(1)}, c*.96); }`

export const FONTES_GUACHE: [string, string][] = [[VS_RISCO, FS_RISCO], [VS_CHEIO, FS_ATLAS], [VS_LINHA, FS_LINHA], [VS_RESPINGO, FS_RESPINGO]]
