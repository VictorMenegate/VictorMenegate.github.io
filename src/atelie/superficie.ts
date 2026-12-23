import { VS_CHEIO, absorve, cheio, programa, textura, type GL, type Prog, type Tex } from '../ceu/gl.ts'
import { PLANETAS, TIPOS } from '../ceu/planetas.ts'
import { COMUM } from '../ceu/ruido.ts'
import { COMUM3 } from './ruido3.ts'

/** Superfície desenrolada (longitude por latitude), calculada na esfera para não ter emenda nem beliscão nos polos. */
const FS_MAPA = `${COMUM}${COMUM3}
in vec2 vUv; out vec4 o; uniform int uTipo; uniform float uSem; uniform vec3 uA, uB, uC;
/* células: distância à mais próxima, à segunda, e quem é ela */
vec2 cel(vec3 p, out vec3 id){ ivec3 b = ivec3(floor(p)); vec3 f = fract(p); float d1 = 9., d2 = 9.; id = vec3(0.);
  for(int z=-1;z<=1-uMenos;z++) for(int y=-1;y<=1-uMenos;y++) for(int x=-1;x<=1-uMenos;x++){ ivec3 c = ivec3(x,y,z); vec3 h = s3(b+c); float d = length(vec3(c)+h*.86+.07-f); if (d < d1) { d2 = d1; d1 = d; id = s3(b+c+91); } else if (d < d2) d2 = d; }
  return vec2(d1,d2); }
void main(){
  float lon = (vUv.x-.5)*6.2831853, lat = (vUv.y-.5)*3.14159265; vec3 d = vec3(cos(lat)*cos(lon), sin(lat), cos(lat)*sin(lon)), s = vec3(7.3,3.1,5.7)*uSem, od = uA, id;
  float n = f3(d*1.8+s,5), fino = f3(d*6.5-s,4);
  if (uTipo == 0) {
    float y = d.y + .075*n, t = f3(vec3(d.xz*.6,y*4.4)+s,3), v = f3(vec3(d.xz*1.3,y*8.)+s*2.,3), w = f3(vec3(d.xz*.5,y*6.)-s,3), beira = smoothstep(.030,.0,abs(t-.02));
    od = mix(uA*.62,uB*.95,smoothstep(-.015,.035,t))*(.80+.40*smoothstep(-.25,.25,v)); od *= 1.-.72*smoothstep(.09,.13,w); od *= 1.+.55*beira; od *= 1.+.40*smoothstep(.03,.0,abs(w-.10));
    float a = uSem*2.4; vec3 q = d-normalize(vec3(cos(a),-.42,sin(a))); q.y *= 2.; float r = length(q)+.10*n;
    od = mix(od, uC*(.9+.5*fino), smoothstep(.33,.26,r)); od *= 1.-.55*(smoothstep(.42,.36,r)-smoothstep(.35,.29,r));
  } else if (uTipo == 1) {
    float h = n + .30*f3(d*.8-s,2), terra = smoothstep(.030,.052,h), raso = smoothstep(-.10,.035,h);
    vec3 mar = uA*(1.05+.55*smoothstep(.0,-.30,h))*(1.-.42*raso)*(.86+.4*fino), chao = mix(uB,uC,smoothstep(.10,.34,h+.30*fino))*(.72+.75*smoothstep(-.35,.35,fino));
    od = mix(mar, chao, terra) + uA*.42*(smoothstep(.020,.046,h)-smoothstep(.05,.085,h));
    vec3 w = d*vec3(1.9,3.2,1.9)+s*1.7; float c = f3(w+1.1*vec3(f3(w,3),0.,f3(w+9.,3)),5); od *= 1.-.90*smoothstep(.06,.27,c);
    od *= 1.-.85*smoothstep(.86,.92,abs(d.y)+.12*n);
  } else if (uTipo == 2 || uTipo == 6) {
    bool pinta = uTipo == 6;
    od = (pinta ? uA*(.62+.55*smoothstep(-.3,.3,n)) : mix(uA*.70,uB*.85,smoothstep(-.05,.07,n))*(.82+.36*smoothstep(-.35,.35,fino))*(1.+.35*smoothstep(.03,.0,abs(n-.01))));
    for(int k=0;k<2-uMenos;k++){ float F = pinta ? 2.1+2.3*float(k) : 1.9+2.6*float(k); vec2 c = cel(d*F+s*float(k+1),id); float R = mix(pinta ? .20 : .14, pinta ? .46 : .44, id.x), r = c.x+.035*fino+.03*n;
      if (id.y < (pinta ? .30 : .22)) continue;
      float dentro = smoothstep(R,R-.035,r), beira = smoothstep(R+.09,R+.01,r)*(1.-dentro);
      if (pinta) { vec3 cor = id.z < .55 ? uB : uC; od = mix(od, cor*(.62+.40*smoothstep(R*.4,R,r)+.3*fino), dentro); od *= 1.-.45*beira; }
      else { od *= 1.-.52*beira; od += uC*(.50*dentro*smoothstep(0.,R,r)+.14*dentro); } }
  } else if (uTipo == 3) {
    vec3 w = d*1.5+s+.5*vec3(n,fino*.3,n); float r = cr3(w,4), r2 = cr3(d*3.6-s,3);
    od = uA*(.34+.62*smoothstep(-.25,.32,n)) + uB*(.85*smoothstep(.46,.92,r)+.30*smoothstep(.55,.95,r2)); od += uC*.5*smoothstep(.10,.36,f3(d*1.1-s*2.,4));
    od *= 1.-.7*smoothstep(.70,.86,abs(d.y)+.2*n);
  } else if (uTipo == 4) {
    vec3 q = vec3(f3(d*1.1+s,3), f3(d*1.1+s+5.2,3), f3(d*1.1-s,3)); float t = f3(d*1.1+2.4*q+s,4);
    od = mix(uA*.80,uB*.85,smoothstep(-.03,.07,t)); od = mix(od,uC*.80,smoothstep(.12,.17,q.x+.45*t)); od *= .80+.42*smoothstep(-.28,.30,f3(d*1.4+3.4*q-s,4)); od *= 1.-.68*smoothstep(.20,.25,q.y-.5*t); od *= 1.+.42*smoothstep(.035,.0,abs(t-.02))+.40*smoothstep(.03,.0,abs(q.x+.45*t-.145));
  } else if (uTipo == 5) {
    vec3 w = d*1.35+s+.55*vec3(n,f3(d*1.9-s,3),n); float r = cr3(w,5)+.10*n;
    od = uA*(1.05+.55*fino+.4*n); od = mix(od, uB*(1.05+.4*fino), smoothstep(.38,.62,r)); od = mix(od, uC*.72, smoothstep(.66,.86,r)); od *= 1.-.45*smoothstep(.92,1.10,r);
  } else if (uTipo == 7) {
    float y = d.y+.14*n, t = f3(vec3(d.xz*1.1,y*3.)+s,5), r = cr3(d*vec3(1.1,1.9,1.1)+s*1.3+.4*n,4), duna = .5+.5*sin(y*46.+9.*n);
    od = mix(uA*.72,uB*.90,smoothstep(-.03,.05,t))*(.84+.30*smoothstep(-.35,.35,fino)+.06*duna)*(1.+.40*smoothstep(.03,.0,abs(t-.01))); od += uC*.62*smoothstep(.60,.95,r);
    od *= 1.-.90*smoothstep(.80,.86,abs(d.y)+.16*n+.05*fino);
  } else if (uTipo == 9) {
    // janelas lado a lado: fileiras de retângulos de canto redondo, com o papel aparecendo no vão
    float y = vUv.y*5.+.035*n, fy = fract(y); int j = int(floor(y)); float nx = j == 2 ? 6. : j == 1 || j == 3 ? 5. : 3., x = vUv.x*nx+sorte(ivec2(j,71)).x*3.+.05*n, i0 = floor(x);
    #define JUNTA(i) ((i)+.56*(sorte(ivec2(int(mod((i)+.5,nx)),j+40)).x-.5))
    float i = x < JUNTA(i0) ? i0-1. : x > JUNTA(i0+1.) ? i0+1. : i0, b0 = JUNTA(i), b1 = JUNTA(i+1.), cl = cos((float(j)+.5)/5.*3.14159265-1.5707963);
    vec2 tam = vec2((b1-b0)/nx*6.2831853*max(cl,.3), .62831853), q = abs(vec2((x-b0)/(b1-b0),fy)-.5)*tam, m = tam*.5-.030-.10; float dist = length(max(q-m,0.))+min(max(q.x-m.x,q.y-m.y),0.)-.10+.012*fino;
    vec3 h = s3(ivec3(int(mod((i)+.5,nx)),j,17)), cor = h.x < .42 ? uA : h.x < .74 ? uB : uC; float dentro = smoothstep(.010,-.012,dist), beira = smoothstep(-.050,-.006,dist)*dentro, alto = smoothstep(.76,.80,fy+.02*fino);
    od = uA*.13 + cor*dentro*((.52+.50*h.y)*(1.+.55*f3(d*2.6+s*2.,4))*(1.-.34*smoothstep(.2,.75,fy)*h.z) + .30*beira + .42*alto);
    od *= 1.-.5*smoothstep(.88,.97,abs(d.y));
  } else {
    // vidro de vitral: um caco de cada cor, com o chumbo escuro no meio
    vec2 c = cel(d*2.7+s+.10*vec3(n,fino,n),id); float junta = c.y-c.x;
    od = id.x < .34 ? uA : id.x < .60 ? uB : id.x < .82 ? uC : id.x < .92 ? OCRE*1.05 : QUINACRIDONA*.95;
    od *= (.38+.62*id.y)*(.82+.7*smoothstep(-.3,.3,f3(d*3.+s,4)))*(1.+.35*smoothstep(.20,.05,junta)); od *= 1.-.45*smoothstep(.25,.55,junta)*id.z;
    od = mix(od, NOITE*.95+ULTRAMAR*.3, smoothstep(.066,.040,junta));
  }
  o = guarda(max(od,0.), 1.);
}`

/** Pinta as superfícies. Pesado de compilar: só no ateliê, nunca no site. */
export class Superficies {
  private gl: GL
  private p: Prog
  constructor(gl: GL) { this.gl = gl; this.p = programa(gl, VS_CHEIO, FS_MAPA) }
  assa(id: string, l: number, a: number): Tex {
    const { gl, p } = this, c = PLANETAS[id], t = textura(gl, l, a, { mip: true })
    gl.disable(gl.BLEND); gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, l, a)
    gl.uniform1i(p.u('uTipo'), TIPOS.indexOf(c.tipo)); gl.uniform1f(p.u('uSem'), 1.3 + Object.keys(PLANETAS).indexOf(id) * .77)
    c.cores.forEach((h, i) => gl.uniform3f(p.u(['uA', 'uB', 'uC'][i]), ...absorve(h))); cheio(gl); gl.finish()
    return t
  }
}
