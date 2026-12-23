/** O mesmo ruído em três dimensões: o que é pintado numa esfera não tem emenda nem beliscão nos polos. */
export const COMUM3 = `uvec3 pcg3(uvec3 v){ v = v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 s3(ivec3 i){ return vec3(pcg3(uvec3(i+4000))&0xffffu)/65535.; }
float g3(ivec3 i, vec3 f){ return dot(s3(i)*2.-1., f); }
float n3(vec3 p){ vec3 b = floor(p), f = p-b, u = f*f*f*(f*(f*6.-15.)+10.); ivec3 i = ivec3(b); const ivec2 k = ivec2(0,1);
  return 1.25*mix(mix(mix(g3(i,f), g3(i+k.yxx,f-vec3(1,0,0)),u.x), mix(g3(i+k.xyx,f-vec3(0,1,0)), g3(i+k.yyx,f-vec3(1,1,0)),u.x),u.y),
    mix(mix(g3(i+k.xxy,f-vec3(0,0,1)), g3(i+k.yxy,f-vec3(1,0,1)),u.x), mix(g3(i+k.xyy,f-vec3(0,1,1)), g3(i+k.yyy,f-vec3(1,1,1)),u.x),u.y),u.z); }
float f3(vec3 p, int n){ float s=0., a=.5; for(int k=0;k<n-uMenos;k++){ s += a*n3(p); p = p.yzx*2.03+17.3; a *= .5; } return s; }
float cr3(vec3 p, int n){ float s=0., a=.6; for(int k=0;k<n-uMenos;k++){ float v = max(0.,1.-abs(n3(p))*3.1); s += a*v*v; p = p.yzx*2.05+11.7; a *= .5; } return s; }
`
