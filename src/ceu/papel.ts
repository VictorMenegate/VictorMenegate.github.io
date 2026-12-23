import { VS_CHEIO, cheio, programa, textura, type GL } from './gl.ts'
import { COMUM } from './ruido.ts'

/** Papel prensado a frio, em azulejo: r = altura, g = luz rasante, ba = inclinação (para a tinta seguir o dente do papel). */
const FS = `${COMUM}
in vec2 vUv; out vec4 o;
const float L = 1024.;
vec2 grp(ivec2 i, int per){ return gr(ivec2((i.x%per+per)%per, (i.y%per+per)%per)+per*7); }
float gp(vec2 p, float per){ p *= per/L; vec2 b=floor(p), f=p-b; ivec2 i=ivec2(b); int P=int(per); vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  return 1.5*mix(mix(dot(grp(i,P),f), dot(grp(i+ivec2(1,0),P),f-vec2(1,0)),u.x), mix(dot(grp(i+ivec2(0,1),P),f-vec2(0,1)), dot(grp(i+ivec2(1,1),P),f-vec2(1,1)),u.x),u.y); }
float alt(vec2 p){
  p += 3.*vec2(gp(p,60.), gp(p+511.,60.));
  float a = gp(p,118.), b = gp(p+200.,190.), c = gp(p+77.,330.), g = gp(p+31.,40.);
  float h = .46*a + .44*b + .24*c + .12*g;
  return .5 + .60*h;
}
void main(){
  vec2 p = gl_FragCoord.xy; float e=1.;
  float h = alt(p), hx = alt(p+vec2(e,0))-alt(p-vec2(e,0)), hy = alt(p+vec2(0,e))-alt(p-vec2(0,e));
  float luz = dot(vec2(hx,hy), vec2(.62,-.78));
  o = vec4(clamp(h,0.,1.), clamp(.5+luz*1.9,0.,1.), clamp(.5+vec2(hx,hy)*2.2,0.,1.));
}`

/** Ruído em azulejo para o que é vivo (linha seca, frente molhada): r = manchas, g = lobos, b = fino, a = médio. */
const FS_RUIDO = `${COMUM}
in vec2 vUv; out vec4 o;
vec2 grp(ivec2 i, int per){ return gr(ivec2((i.x%per+per)%per, (i.y%per+per)%per)+per*13); }
float gp(vec2 uv, int per){ vec2 p=uv*float(per); vec2 b=floor(p), f=p-b; ivec2 i=ivec2(b); vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  return 1.5*mix(mix(dot(grp(i,per),f), dot(grp(i+ivec2(1,0),per),f-vec2(1,0)),u.x), mix(dot(grp(i+ivec2(0,1),per),f-vec2(0,1)), dot(grp(i+ivec2(1,1),per),f-vec2(1,1)),u.x),u.y); }
void main(){
  vec2 u=vUv; vec2 w = u + .03*vec2(gp(u,5),gp(u+.37,5));
  float r = .55*gp(w,4)+.28*gp(w,8)+.14*gp(w,16)+.07*gp(w,32);
  float g = .5*abs(gp(w,6))+.28*abs(gp(w,13))+.16*abs(gp(w,27))+.09*abs(gp(w,55));
  float b = .6*gp(u,64)+.4*gp(u,128);
  float a = .6*gp(u,16)+.4*gp(u,33);
  o = clamp(vec4(.5+.75*r, g*1.9, .5+.7*b, .5+.7*a),0.,1.);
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

export const FONTES_PAPEL: [string, string][] = [[VS_CHEIO, FS], [VS_CHEIO, FS_RUIDO]]
