import { VS_CHEIO, cheio, programa, textura, type GL, type Tex } from '../ceu/gl.ts'
import { COMUM } from '../ceu/ruido.ts'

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
  const t = textura(gl, 1024, 1024, {}), p = programa(gl, VS_CHEIO, FS_ATLAS)
  gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, 1024, 1024); gl.disable(gl.BLEND); cheio(gl)
  return t
}
