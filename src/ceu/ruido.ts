import { absorve } from './gl.ts'

/** Pigmentos: a cor que cada um deixa no papel com densidade 1. Viram absorbância, então ralo e grosso têm matiz diferente, como na tinta. */
export const TINTA = {
  ultramar: '#3a54b4', ceruleo: '#4fa3d1', prussia: '#1f5b86', indigo: '#2b3a66', payne: '#4a5468',
  violeta: '#7350a8', quinacridona: '#dd5a92', coral: '#f0745a', ocre: '#e5a83a', viridian: '#2f9c84', dourado: '#b5ab3c', terra: '#a8603a',
  // os do espaço, fundos, e os da manhã, cheios
  noite: '#0b1136', carmim: '#a81d58', magenta: '#e3267c', ferrugem: '#cf4f22', petroleo: '#0d7c86', ouro: '#e79a18', roxo: '#4a2796',
  cobalto: '#1a55d2', ftalo: '#0a93dc', laranja: '#ff7414', amarelo: '#ffc60f',
} as const

const glv = (v: number[]) => `vec3(${v.map((x) => x.toFixed(4)).join(',')})`
export const TINTAS_GLSL = Object.entries(TINTA).map(([n, h]) => `const vec3 ${n.toUpperCase()} = ${glv(absorve(h))};`).join('\n')

/** Escala das texturas: densidade óptica vai em raiz, para dar mais passos às lavagens ralas. */
export const ESC = 6
export const COMUM = `precision highp float; precision highp int;
#define ESC ${ESC.toFixed(1)}
${TINTAS_GLSL}
uvec2 pcg(uvec2 v){ v = v*1664525u + 1013904223u; v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v>>16u; v.x += v.y*1664525u; v.y += v.x*1664525u; v ^= v>>16u; return v; }
vec2 gr(ivec2 i){ uvec2 v = pcg(uvec2(i + 40000)); return vec2(v & 0xffffu)/32767.5 - 1.; }
vec2 sorte(ivec2 i){ return gr(i)*.5+.5; }
float gn(vec2 p){ vec2 b = floor(p), f = p-b; ivec2 i = ivec2(b); vec2 u = f*f*f*(f*(f*6.-15.)+10.);
  return 1.5*mix(mix(dot(gr(i),f), dot(gr(i+ivec2(1,0)),f-vec2(1,0)), u.x), mix(dot(gr(i+ivec2(0,1)),f-vec2(0,1)), dot(gr(i+ivec2(1,1)),f-vec2(1,1)), u.x), u.y); }
const mat2 GIRO = mat2(.8,.6,-.6,.8);
/* uMenos fica sempre em 0: só impede o driver de desenrolar os laços, o que deixava a compilação lenta */
uniform int uMenos;
float fbm(vec2 p, int o){ float s=0., a=.5; for(int k=0;k<o-uMenos;k++){ s += a*gn(p); p = GIRO*p*2.03 + 17.3; a *= .5; } return s; }
/* lobos redondos com cúspides para dentro: a couve-flor dos retornos */
float lobos(vec2 p, int o){ float s=0., a=.55; for(int k=0;k<o-uMenos;k++){ s += a*(abs(gn(p))*2.-.55); p = GIRO*p*2.1 + 9.1; a *= .52; } return s; }
/* cristas finas: os filamentos das nebulosas */
float crista(vec2 p, int o){ float s=0., a=.55, w=1.; for(int k=0;k<o-uMenos;k++){ float n = max(0., 1.-abs(gn(p))*2.6); n *= n; s += a*n*w; w = clamp(n*1.8,0.,1.); p = GIRO*p*2.08+11.7; a *= .55; } return s; }
vec2 torce(vec2 p, float e, float f){ return p + e*vec2(fbm(p/f+3.7,3), fbm(p/f+81.2,3)); }
float faixa(float a, float b, float x){ return smoothstep(a,b,x); }
vec4 guarda(vec3 od, float c){ return vec4(sqrt(clamp(od/ESC,0.,1.)), c); }
`

export const LE = `vec3 abre(vec3 c){ return c*c*${ESC.toFixed(1)}; }\n`
