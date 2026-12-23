import type { Fontes } from './gl.ts'
import { COMUM, ESC } from './ruido.ts'

/** Respingos instanciados, soltos no espaço em várias distâncias. Na entrada cada estrela vem do fundo, do meio para fora, estica no caminho e para no lugar. */
export const VS_RESPINGO = `precision highp float;
layout(location=0) in vec4 aPos;  // lugar no espaço, em raios da esfera dos planetas; tamanho em unidades
layout(location=1) in vec4 aMod;  // célula, ângulo, tom, hora da chegada
uniform vec3 uOlho; uniform mat3 uCam; uniform vec4 uLente; // dobro da distância focal; px por unidade a um raio de distância; menor e maior tamanho em px
uniform vec2 uTela;  // px
uniform float uHora;
out vec2 vP; out vec2 vCel; out float vTom, vForca; flat out vec2 vMiudo; // raio do ponto e meio lado do quadro, em px
void main(){
  vec2 q = vec2(gl_VertexID&1, gl_VertexID>>1)*2.-1.; vMiudo = vec2(9.,1.); vP = q*.5+.5; float id = aMod.x; vCel = vec2(mod(id,4.), floor(id/4.)); vTom = aMod.z; vForca = 0.;
  vec3 v = aPos.xyz-uOlho; float longe = length(v); vec3 c = v*uCam/longe;
  if (c.z < -.25) { gl_Position = vec4(2.,2.,0.,1.); return; }   // às costas
  float k = 2./(1.+c.z); vec2 lugar = vec2(c.x,-c.y)*k*uLente.x*.5;
  float h = clamp((uHora-aMod.w)/.9, 0., 1.);
  float voo = 1.-h; voo *= voo;
  float bate = h >= 1. ? 1.+.12*exp(-(uHora-aMod.w-.9)*9.) : 1.12;
  float px1 = aPos.w*uLente.y*k*length(aPos.xyz)/longe, tam = clamp(px1, uLente.z, uLente.w)*bate;
  if (h >= 1. && tam < 4.) { vMiudo = vec2(tam*.46, tam*.46+1.6); tam = vMiudo.y; }   // miúda demais para o desenho: vira um ponto redondo, que não treme quando o céu gira
  float cg = cos(aMod.y), sg = sin(aMod.y);
  vec2 r = mat2(cg,sg,-sg,cg)*q;
  if (h < 1.) { vec2 d = normalize(lugar+vec2(.01)); r = d*q.x*(1.+4.*voo) + vec2(-d.y,d.x)*q.y*.6; }
  vec2 px = lugar*(1.-.86*voo) + r*tam*(1.-.6*voo);
  vForca = step(.001,h)*mix(.55,1.,h)*mix(.58,1.,smoothstep(1.2,4.2,px1/uLente.z));
  gl_Position = vec4(px/uTela*vec2(2.,-2.), 0., 1.);
}`
const TONS = `vec3 tom(float t){ return t < .5 ? vec3(.02,.012,.0) : t < 1.5 ? OCRE*.42 : t < 2.5 ? CORAL*.40 : t < 3.5 ? CERULEO*.30 : QUINACRIDONA*.34; }`
export const FS_RESPINGO = `${COMUM}
in vec2 vP, vCel; in float vTom, vForca; flat in vec2 vMiudo; out vec4 o; uniform sampler2D uAtlas; 
${TONS}
void main(){
  vec2 uv = (vCel+clamp(vP,.004,.996))/4.;
  vec4 a = texture(uAtlas, uv);
  if (vMiudo.x < 3.) { float R = max(vMiudo.x,.80); a.rg = vec2((1.-smoothstep(R-.70,R+.70,length(vP*2.-1.)*vMiudo.y))*min(1.,vMiudo.x*vMiudo.x/(R*R)*1.25), 1.); }
  if (a.r < .01) discard;
  float c = a.r*(.62+.38*a.g)*vForca;
  o = vec4(tom(vTom)*c/ESC, c*.97);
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

export const FONTES_GUACHE: Fontes = [[VS_RISCO, FS_RISCO], [VS_RESPINGO, FS_RESPINGO]]
