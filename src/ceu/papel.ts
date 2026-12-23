import { VS_CHEIO, cheio, programa, textura, type Fontes, type GL } from './gl.ts'
import { COMUM } from './ruido.ts'

/** Papel prensado a frio, em azulejo: r = altura, g = luz rasante, ba = inclinação (para a tinta seguir o dente do papel). */
const FS = `${COMUM}
in vec2 vUv; out vec4 o;
const float L = 1024.;
vec2 grp(ivec2 i, int per){ return gr(ivec2((i.x%per+per)%per, (i.y%per+per)%per)+per*7); }
float gp(vec2 p, float per){ p *= per/L; vec2 b=floor(p), f=p-b; ivec2 i=ivec2(b); int P=int(per); vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  return 1.5*mix(mix(dot(grp(i,P),f), dot(grp(i+ivec2(1,0),P),f-vec2(1,0)),u.x), mix(dot(grp(i+ivec2(0,1),P),f-vec2(0,1)), dot(grp(i+ivec2(1,1),P),f-vec2(1,1)),u.x),u.y); }
// as duas primeiras camadas entortam o papel, as outras somam a altura; tudo num laço só, que compila depressa
const float PER[6] = float[6](60.,60.,118.,190.,330.,40.), DES[6] = float[6](0.,511.,0.,200.,77.,31.), PESO[6] = float[6](0.,0.,.46,.44,.24,.12);
void main(){
  float h = 0.; vec2 d = vec2(0.);
  for (int i=0;i<5-uMenos;i++){   // o ponto e os quatro vizinhos, para a inclinação
    vec2 lado = vec2(float(i==1)-float(i==2), float(i==3)-float(i==4)), p = gl_FragCoord.xy+lado, w = vec2(0.); float s = 0.;
    for (int k=0;k<6-uMenos;k++){ float n = gp((k < 2 ? p : p+3.*w)+DES[k], PER[k]); if (k==0) w.x = n; else if (k==1) w.y = n; else s += PESO[k]*n; }
    float a = .5+.60*s; if (i==0) h = a; d += lado*a;
  }
  float luz = dot(d, vec2(.62,-.78));
  o = vec4(clamp(h,0.,1.), clamp(.5+luz*1.9,0.,1.), clamp(.5+d*2.2,0.,1.));
}`

/** Ruído em azulejo para o que é vivo (linha seca, frente molhada): r = manchas, g = lobos, b = fino, a = médio. */
const FS_RUIDO = `${COMUM}
in vec2 vUv; out vec4 o;
vec2 grp(ivec2 i, int per){ return gr(ivec2((i.x%per+per)%per, (i.y%per+per)%per)+per*13); }
float gp(vec2 uv, int per){ vec2 p=uv*float(per); vec2 b=floor(p), f=p-b; ivec2 i=ivec2(b); vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  return 1.5*mix(mix(dot(grp(i,per),f), dot(grp(i+ivec2(1,0),per),f-vec2(1,0)),u.x), mix(dot(grp(i+ivec2(0,1),per),f-vec2(0,1)), dot(grp(i+ivec2(1,1),per),f-vec2(1,1)),u.x),u.y); }
// duas camadas para entortar, quatro de manchas, quatro de lobos, duas finas e duas médias
const int PER[14] = int[14](5,5, 4,8,16,32, 6,13,27,55, 64,128, 16,33);
const float PESO[14] = float[14](0.,0., .55,.28,.14,.07, .5,.28,.16,.09, .6,.4, .6,.4);
void main(){
  vec2 w = vec2(0.); vec4 s = vec4(0.);
  for (int k=0;k<14-uMenos;k++){
    float n = gp(k==1 ? vUv+.37 : k > 1 && k < 10 ? vUv+.03*w : vUv, PER[k]);
    if (k==0) w.x = n; else if (k==1) w.y = n;
    else { int c = k < 6 ? 0 : k < 10 ? 1 : k < 12 ? 2 : 3; s += vec4(equal(ivec4(c), ivec4(0,1,2,3)))*PESO[k]*(c==1 ? abs(n) : n); }
  }
  o = clamp(vec4(.5+.75*s.r, s.g*1.9, .5+.7*s.b, .5+.7*s.a),0.,1.);
}`

export function assaPapel(gl: GL) {
  const papel = textura(gl, 1024, 1024, { repete: true, mip: true }), ruido = textura(gl, 512, 512, { repete: true, mip: true })
  for (const [t, fs] of [[papel, FS], [ruido, FS_RUIDO]] as const) {
    const p = programa(gl, VS_CHEIO, fs)
    gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.l, t.a); cheio(gl)
    gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteProgram(p.p)
  }
  return { papel, ruido }
}

export const FONTES_PAPEL: Fontes = [[VS_CHEIO, FS], [VS_CHEIO, FS_RUIDO]]
