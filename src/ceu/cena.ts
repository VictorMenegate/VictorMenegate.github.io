import { FIGURAS, type Figura } from '../figuras.ts'
import { PROJETOS, REGIOES } from '../projetos.ts'
import { absorve, adianta, esperaProgramas, liga, programa, quadro, cheio, sorteio, textura, type GL, type Prog, type Tex } from './gl.ts'
import { Aguada, FONTES_AGUADA } from './aguada.ts'
import { Espaco, FONTES_ESPACO } from './espaco.ts'
import { assaRespingos, FONTES_GUACHE, FS_LINHA, FS_RESPINGO, FS_RISCO, VS_LINHA, VS_RESPINGO, VS_RISCO } from './guache.ts'
import { assaNuvens, FONTES_VOO } from './nuvem.ts'
import { FONTES_TRAVESSIA, Travessia } from './travessia.ts'
import { CHEGADA, expoente, LONGE, LUGARES, MUNDO, QUADRO, type Lugar } from './mapa.ts'
import { FONTES_MESA, Mesa } from './mesa.ts'
import { assaPapel, FONTES_PAPEL } from './papel.ts'
import { COMUM, ESC, LE, TINTA } from './ruido.ts'

/** x, y no mundo; z em px do aparelho por unidade de mundo */
export type Vista = { x: number; y: number; z: number }

/** retângulo em px de tela (canto de cima à esquerda) */
const VS_PLACA = `precision highp float;
uniform vec4 uRet; uniform vec2 uTela; out vec2 vP;
void main(){ vec2 q = vec2(gl_VertexID&1, gl_VertexID>>1); vP = q; vec2 p = (uRet.xy+q*uRet.zw)/uTela; gl_Position = vec4(p.x*2.-1., 1.-p.y*2., 0., 1.); }`

/** nuvem: centro e tamanho em px */
const VS_NUVEM = `precision highp float;
uniform vec4 uRet; uniform vec2 uTela; uniform float uEspelho; out vec2 vP;
void main(){ vec2 q = vec2(gl_VertexID&1, gl_VertexID>>1); vP = vec2(uEspelho > 0. ? 1.-q.x : q.x, q.y);
  vec2 p = (uRet.xy + (q-.5)*uRet.zw)/uTela; gl_Position = vec4(p.x*2.-1., 1.-p.y*2., 0., 1.); }`
const FS_NUVEM = `precision highp float; in vec2 vP; out vec4 o; uniform sampler2D uT; uniform vec3 uAr; uniform float uForca, uSeco; ${LE}
void main(){ vec4 t = texture(uT, vP); if (t.a+t.b < .004) discard; o = vec4((abre(t.rgb)*uSeco + uAr*t.a)*uForca/${ESC.toFixed(1)}, t.a*uForca); }`

/** O nome: papel que ficou reservado no azul, com um pouco de cor que entrou pelas letras. */
const FS_NOME = `precision highp float; in vec2 vP; out vec4 o;
uniform sampler2D uT, uRuido; uniform vec2 uAsp; uniform float uNasce, uForca; ${LE}
void main(){
  vec4 t = texture(uT, vP); vec3 od = abre(t.rgb); vec2 q = vP*uAsp;
  float n = texture(uRuido, q*.9+.4).r-.5, l = texture(uRuido, q*1.5+.7).g-.35;
  float f = uNasce*1.42 - (vP.x*.95-.05)*1.12 - n*.42 - l*.16 - .06, m = max(smoothstep(0.,.11,f), smoothstep(.88,1.,uNasce));
  float entra = smoothstep(.30,.95,vP.y + n*.7);                                        // a cor subiu pelo pé das letras
  o = vec4(od*(.05+.62*entra)*m*uForca/${ESC.toFixed(1)}, t.a*m*uForca);
}`

/** Mancha em volta da constelação acesa: água que correu pelas linhas, com pigmento fundo da região na frente que secou. */
const FS_MANCHA = `${COMUM} in vec2 vP; out vec4 o; uniform sampler2D uT, uRuido; uniform vec3 uCor, uCor2; uniform vec2 uCentro; uniform float uEsp, uForca, uSem, uAceso;
void main(){
  float n = texture(uRuido, vP*.55+uSem).r-.5, l = texture(uRuido, vP*.95+uSem*1.7).g-.35, l2 = texture(uRuido, vP*2.6+uSem).g-.35;
  float perto = texture(uT, vP + .03*vec2(n,l)).r;                                      // 1 na linha, 0 longe dela
  float corre = uEsp < .31 ? 1. : smoothstep(0.,.10, uEsp*1.9 - distance(vP,uCentro)*1.25 - n*.6 - l*.2);
  float h = perto*(1.+1.5*n) - .55*l - .16*l2;
  float a1 = mix(.75,.20,uEsp), a2 = mix(.9,.42,uEsp), mole = smoothstep(.48,.66,texture(uRuido, vP*.8+uSem*3.1).r);
  float p1 = smoothstep(a1-.04,a1+mix(.10,.34,mole),h), p2 = smoothstep(a2,a2+mix(.12,.34,1.-mole),h);
  float b1 = p1*(1.-smoothstep(a1+.012,a1+.10,h))*(1.-.7*mole);
  float fofo = smoothstep(.02,.85,perto*(1.+.9*n)); vec3 calmo = REPOUSO_*fofo;
  float k = corre*uForca; vec2 e = min(vP,1.-vP); k *= smoothstep(0.,.05,min(e.x,e.y));
  // amarelo por cima do azul vira verde sujo: o que ele come de azul fica preso ao resto da cor
  vec3 c1 = vec3(uCor.rg, min(uCor.b, .5*(uCor.r+uCor.g))), c2 = vec3(uCor2.rg, min(uCor2.b, .5*(uCor2.r+uCor2.g)));
  vec3 tin = mix(CERULEO*.52+COBALTO*.20, c1*.26+CERULEO*.28, smoothstep(-.10,.30,n+.4*l))*(.60*p1+.16*p2)*(1.+.6*l) + (c2*.10+COBALTO*.16)*b1;
  float ac = smoothstep(.30,.42,uEsp)*uAceso; k = min(k,1.);
  o = vec4(mix(calmo, tin, ac)*k/ESC, (p1*.50+p2*.26)*k*ac);
}`.replace('REPOUSO_', '(COBALTO*.34+NOITE*.16)')

/** Pingo: gota de água com pigmento que cai no papel, abre em couve-flor e seca. Rastro é a mesma coisa quase sem cor. */
const FS_PINGO = `${COMUM} in vec2 vP; out vec4 o; uniform sampler2D uRuido; uniform vec3 uCor; uniform float uAbre, uSeca, uSem, uAgua;
void main(){
  vec2 p = vP*2.-1.; float n = texture(uRuido, vP*.42+uSem).r-.5, l = texture(uRuido, vP*.75+uSem*1.7).g-.35, l2 = texture(uRuido, vP*2.1+uSem).g-.35;
  float r = length(p) + n*.85 + l*.20 + l2*.035, R = uAbre*.62;
  float d = R - r; if (d < -.02) discard;
  float c = smoothstep(-.004,.012,d), borda = c*(1.-smoothstep(.0,.055,d)), miolo = smoothstep(.0,.5,d);
  float dens = (.34 + .9*borda + .30*n - .22*miolo)*uSeca;
  float beira = 1.-smoothstep(.86,1.,max(abs(p.x),abs(p.y)));
  o = vec4(uCor*max(dens,0.)*c*beira/ESC, c*uAgua*uSeca*beira);
}`
export type Pingo = { x: number; y: number; r: number; cor: [number, number, number]; agua: number; dura: number; t: number; sem: number }

/** compila tudo em paralelo antes de assar */
export async function compila(gl: GL, voo: boolean, leve = false) {
  for (const [v, f] of [...(leve ? [] : FONTES_ESPACO), ...(voo ? [...FONTES_VOO, ...FONTES_TRAVESSIA, ...FONTES_AGUADA, [VS_NUVEM, FS_NUVEM] as [string, string], [VS_PLACA, FS_NOME] as [string, string]] : []), ...FONTES_PAPEL, ...FONTES_MESA, ...FONTES_GUACHE, [VS_PLACA, FS_MANCHA], [VS_PLACA, FS_PINGO]]) adianta(gl, v, f)
  await esperaProgramas(gl)
}

type Cor3 = [number, number, number]
export type Peca = {
  f: Figura; l: Lugar; est: Cor3[]; base: number; mancha: Tex; cor: Cor3; cor2: Cor3
  ini: number; qtd: number; vao: WebGLVertexArrayObject
  esp: number; forca: number; alvo: number; cx: number; cy: number
}
const CORES: Record<string, [string, string]> = {
  proprios: [TINTA.ouro, TINTA.ferrugem], pedidos: [TINTA.ferrugem, TINTA.carmim], produto: [TINTA.petroleo, TINTA.viridian],
  dinheiro: [TINTA.viridian, TINTA.dourado], marketing: [TINTA.magenta, TINTA.roxo], equipe: [TINTA.violeta, TINTA.cobalto],
}
/** Cobertura da mancha em volta do quadro da constelação, em unidades dela. */
const FOLGA = 90

/**
 * As nuvens da abertura, soltas no céu. x e y = onde ficam na tela quando tudo começa, em meias telas; z = distância; w = largura em alturas de tela.
 * Quando a câmera sobe, cada uma passa por ela no seu tempo; a massa em que se entra depois é a travessia.
 */
type Camada = { t: number; x: number; y: number; z: number; w: number; e?: boolean }
const VOO: Camada[] = [
  { t: 0, x: -.80, y: .88, z: 1.25, w: 1.34 }, { t: 4, x: .66, y: 1.02, z: 1.55, w: 1.22 }, { t: 2, x: 1.0, y: -.66, z: 1.45, w: 1.02, e: true }, { t: 1, x: -.76, y: -1.0, z: 1.8, w: 1.16 },
  { t: 3, x: -1.0, y: .08, z: 2.5, w: .72, e: true }, { t: 4, x: .16, y: -.86, z: 2.7, w: .72, e: true }, { t: 1, x: .84, y: .26, z: 3.0, w: .52 }, { t: 3, x: -.10, y: .70, z: 3.3, w: .50 },
  { t: 0, x: -.40, y: -.52, z: 3.8, w: .30, e: true }, { t: 2, x: .42, y: .56, z: 4.0, w: .22 }, { t: 3, x: .56, y: -.44, z: 4.2, w: .26 },
]
const AR = (() => { const c = absorve(TINTA.ceruleo), k = absorve(TINTA.cobalto); return c.map((_, i) => c[i] * .20 + k[i] * .05) as Cor3 })()
/** altura da câmera: sai devagar, atravessa correndo, chega sem tranco */
const altura = (t: number) => .10 * suave(0, 2.4, t) + 12.7 * (.52 * mais(1.0, 7.0, t) + .48 * suave(1.4, 8.2, t))

export const DURACAO = 9
const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mais = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10) }

export class Cena {
  gl: GL; mesa: Mesa; espaco: Espaco; papel: Tex; ruido: Tex; atlas: Tex; nuvens: Tex[] = []; manha: Tex | null = null; trav: Travessia | null = null; /** fração da tela em que o volume é calculado */ parte = .42; nome: Tex | null = null
  linha: Prog; risco: Prog; respingo: Prog; mancha: Prog; pingo: Prog; vaoL: WebGLVertexArrayObject; vaoR: WebGLVertexArrayObject; qtdR = 0
  /** estrela cadente: de onde sai e para onde vai, em frações da tela; k = 0 a 1 */
  cadente: { x: number; y: number; dx: number; dy: number; k: number } | null = null
  pingos: Pingo[] = []; pecas: Peca[] = []; dpr = 1; l = 1; a = 1
  foco: Tex | null = null; focoRet: [number, number, number, number] = [0, 0, 1, 1]; focoK = 0; prox: Tex | null = null; proxRet: [number, number, number, number] = [0, 0, 1, 1]; proxI = -1

  constructor(gl: GL, pronta?: ImageBitmap) {
    this.gl = gl
    const p = assaPapel(gl); this.papel = p.papel; this.ruido = p.ruido
    this.mesa = new Mesa(gl); this.espaco = new Espaco(gl, 4096, pronta); this.atlas = assaRespingos(gl)
    this.mancha = programa(gl, VS_PLACA, FS_MANCHA); this.pingo = programa(gl, VS_PLACA, FS_PINGO); this.linha = programa(gl, VS_LINHA, FS_LINHA); this.risco = programa(gl, VS_RISCO, FS_RISCO); this.respingo = programa(gl, VS_RESPINGO, FS_RESPINGO)
    this.vaoL = this.montaPecas(); [this.vaoR, this.qtdR] = this.montaPoeira()
  }

  /** o nome, letra por letra, cada uma com um tico de giro, carregada de duas cores */
  assaNome(emPe: boolean, letra: string) {
    const L = emPe ? 1000 : 1920, A = emPe ? 620 : 460, linhas = emPe ? ['Victor', 'Menegate'] : ['Victor Menegate'], cores = [TINTA.laranja, TINTA.magenta, TINTA.amarelo, TINTA.laranja, TINTA.magenta, TINTA.ftalo], r = sorteio(5)
    const med = document.createElement('canvas').getContext('2d')!, cabe = (c: number) => { med.font = `${c}px "${letra}"`; return Math.max(...linhas.map((s) => med.measureText(s).width)) }, corpo = Math.floor((emPe ? 262 : 290) * Math.min(1, (L - 110) / cabe(emPe ? 262 : 290))), fonte = `${corpo}px "${letra}"`; med.font = fonte
    const pecas: Parameters<Aguada['pinta']>[3] = []
    linhas.forEach((s, k) => {
      let x = (L - med.measureText(s).width) / 2; const base = emPe ? 235 + k * 270 : 300
      ;[...s].forEach((ch, i) => {
        const w = med.measureText(s.slice(0, i + 1)).width - med.measureText(s.slice(0, i)).width, gx = (r() - .5) * .035, dy = (r() - .5) * 9, x0 = x
        if (ch !== ' ') pecas.push({ cor: cores[pecas.length % cores.length], cor2: cores[(pecas.length + 1) % cores.length], raios: [1.7, 4.4, 13], desenha: (c) => { c.font = fonte; c.textBaseline = 'alphabetic'; c.translate(x0 + w / 2, base + dy); c.rotate(gx); c.fillText(ch, -w / 2, 0); c.lineWidth = corpo * .034; c.strokeText(ch, -w / 2, 0) } })
        x += w
      })
    })
    this.nome = new Aguada(this.gl).pinta(L, A, A, pecas, .35)
  }
  async assaVoo(folego: () => Promise<void>) { const v = await assaNuvens(this.gl, folego); this.nuvens = v.nuvens; this.manha = v.dia; this.trav = new Travessia(this.gl, v.n3) }

  private vao(loc: [number, number][], dados: Float32Array, inst: boolean): WebGLVertexArrayObject {
    const { gl } = this, v = gl.createVertexArray()!, b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW)
    const passo = loc.reduce((s, [, n]) => s + n, 0) * 4; let o = 0
    for (const [i, n] of loc) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, passo, o); if (inst) gl.vertexAttribDivisor(i, 1); o += n * 4 }
    gl.bindVertexArray(null); return v
  }

  private montaPecas() {
    const d: number[] = [], sr = sorteio(77)
    FIGURAS.forEach((f) => {
      const l = LUGARES[f.id], c = Math.cos(l.g * Math.PI / 180), s0 = Math.sin(l.g * Math.PI / 180), n0 = d.length / 8, r = sorteio(f.id.length * 31 + 7)
      const P = f.estrelas.map(([x, y, g]): Cor3 => { const u = (x - 200) * l.e, v = (y - 200) * l.e; return [l.x + u * c - v * s0, l.y + u * s0 + v * c, g] })
      let s = r() * 900; const T = f.linhas.length
      f.linhas.forEach(([a, b], k) => {
        const A = P[a], B = P[b], D = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / D, uy = (B[1] - A[1]) / D, folga = (g: number) => g === 1 ? 30 : g === 2 ? 21 : 14, fa = folga(A[2]), fb = folga(B[2]), cv = (r() - .5) * D * .022, N = 10
        const pt = (t: number) => { const q = fa + (D - fa - fb) * t, arc = 4 * t * (1 - t) * cv; return [A[0] + ux * q - uy * arc, A[1] + uy * q + ux * arc, s + q] }
        for (let i = 0; i < N; i++) { const p = pt(i / N), q = pt((i + 1) / N), t0 = (k + i / N) / T, t1 = (k + (i + 1) / N) / T
          const v = (w: number[], lado: number, t: number) => d.push(w[0], w[1], -uy, ux, lado, w[2], t, t * T - k)
          v(p, -1, t0); v(p, 1, t0); v(q, -1, t1); v(q, -1, t1); v(p, 1, t0); v(q, 1, t1) }
        s += D + 40
      })
      const est = new Float32Array(P.flatMap(([x, y, g], i) => [x, y, g === 1 ? 118 : g === 2 ? 72 : 21, 1, g === 3 ? Math.floor(sr() * 10) : 10 + Math.floor(sr() * 6), g === 3 ? sr() * 6.283 : (sr() - .5) * .22, g === 3 ? 0 : [0, 1, 3, 5][Math.floor(sr() * 4)], 6.0 + .9 * i / P.length + sr() * .25]))
      const [c1, c2] = CORES[PROJETOS.find((p) => p.id === f.id)!.regiao] ?? CORES[REGIOES[0].id]
      this.pecas.push({ f, l, est: P, base: Math.max(...P.map((p) => p[1])), mancha: this.assaMancha(f, l), cor: absorve(c1), cor2: absorve(c2), ini: n0, qtd: d.length / 8 - n0, vao: this.vao([[0, 4], [1, 4]], est, true), esp: 0, forca: 0, alvo: 0, cx: .5, cy: .5 })
    })
    return this.vao([[0, 4], [1, 4]], new Float32Array(d), false)
  }
  /** proximidade das linhas, em traços cada vez mais finos somados: serve de mapa para a água correr */
  private assaMancha(f: Figura, l: Lugar): Tex {
    const N = 128, k = N / (QUADRO + 2 * FOLGA), c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = c.height = N
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.translate(N / 2, N / 2); x.rotate(l.g * Math.PI / 180); x.scale(k, k); x.translate(-200, -200)
    x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = 'rgb(14,14,14)'
    const d = new Path2D(); for (const [a, b] of f.linhas) { d.moveTo(f.estrelas[a][0], f.estrelas[a][1]); d.lineTo(f.estrelas[b][0], f.estrelas[b][1]) }
    for (let i = 0; i < 18; i++) { x.lineWidth = 176 * (1 - i / 18) ** 1.25 + 4; x.stroke(d) }
    return textura(this.gl, N, N, { dados: c, alvo: false })
  }
  /** Poeira de estrelas: densa na Via Láctea, em aglomerados aqui e ali, rala no resto. */
  private montaPoeira(): [WebGLVertexArrayObject, number] {
    const r = sorteio(2024), d: number[] = [], W = MUNDO.l / 2 - 170, H = MUNDO.a / 2 - 160, g = () => (r() + r() + r() - 1.5) / 1.5
    const perto = (x: number, y: number, raio: number) => this.pecas.some((p) => Math.hypot(x - p.l.x, y - p.l.y) < 330 * p.l.e && p.est.some((e) => Math.hypot(x - e[0], y - e[1]) < raio))
    const poe = (x: number, y: number, tam: number, tom: number) => {
      if (Math.abs(x) > W || Math.abs(y) > H || (tam > 3 && perto(x, y, 34 + tam * 3))) return       // nada graúdo que se confunda com as estrelas do traçado
      const fundo = tam < 2 ? LONGE + .08 * r() : tam > 6 ? 1.16 + .10 * r() : .88 + .07 * r()
      d.push(x, y, tam * 1.9, fundo, Math.floor(r() * 10), r() * 6.283, tom, 4.9 + 2.1 * r())
    }
    const tom = () => { const h = r(); return h < .78 ? 0 : h < .86 ? 1 : h < .90 ? 2 : h < .97 ? 3 : 4 }
    for (let i = 0; i < 8200; i++) { const longo = (r() * 2 - 1) * 3700, lado = g() * (r() < .6 ? 300 : 720), qx = longo * .93, y0 = -.40 * qx + 190 * Math.sin(qx / 980 + .5) - 20; poe(qx + lado * .37, y0 + lado * .93, .9 + 3.4 * Math.pow(r(), 4.2), tom()) }
    for (let i = 0; i < 3400; i++) poe((r() * 2 - 1) * W, (r() * 2 - 1) * H, .9 + 3.4 * Math.pow(r(), 5), tom())
    for (let k = 0; k < 26; k++) { const cx = g() * 1.3 * W, cy = g() * 1.3 * H, raio = 50 + 130 * r(), n = 16 + Math.floor(r() * 40); for (let i = 0; i < n; i++) { const a = r() * 6.283, q = raio * Math.pow(r(), 1.5); poe(cx + Math.cos(a) * q, cy + Math.sin(a) * q * .8, .9 + 4.4 * Math.pow(r(), 4.5), r() < .7 ? 3 * Number(k % 2) : 0) } }
    for (let i = 0; i < 90; i++) poe((r() * 2 - 1) * W, (r() * 2 - 1) * H, 4 + 6 * Math.pow(r(), 2.6), tom())
    return [this.vao([[0, 4], [1, 4]], new Float32Array(d), true), d.length / 8]
  }

  tamanho(l: number, a: number, dpr: number) { this.l = l; this.a = a; this.dpr = dpr; this.mesa.tamanho(l, a); this.focoK = 0; for (const t of [this.foco, this.prox]) if (t) { this.gl.deleteTexture(t.t); this.gl.deleteFramebuffer(t.fb) } this.foco = this.prox = null; this.proxI = -1 }
  /** ponteiro de -1 a 1, amaciado: o universo escorrega atrás das constelações */
  par = { x: 0, y: 0 }
  private parPx(): [number, number] { return [this.par.x * 150 * this.dpr, this.par.y * 95 * this.dpr] }
  /** a vista do fundo, que fica mais longe: anda menos e cresce menos que a das constelações */
  baseDe(v: Vista, ponteiro = true): Vista { const zc = CHEGADA.z * this.dpr, z = zc * Math.pow(v.z / zc, expoente(LONGE)), [px, py] = ponteiro ? this.parPx() : [0, 0], k = (LONGE - 1) / z; return { x: v.x * LONGE + px * k, y: v.y * LONGE + py * k, z } }
  ret(v: Vista, folga = 0): [number, number, number, number] { const w = this.l / v.z * (1 + folga), h = this.a / v.z * (1 + folga); return [v.x - w / 2, v.y - h / 2, w, h] }

  /** Foco: quando a vista para, o pedaço visível é repintado na resolução da tela, em fatias, e entra por cima da base. */
  focaJa(v: Vista) { const n = 8; this.comecaFoco(v); for (let i = 0; i < n; i++) this.fatiaFoco(n); this.focoK = 1 }
  comecaFoco(v: Vista) { this.prox ??= textura(this.gl, Math.round(this.l * 1.16), Math.round(this.a * 1.16)); this.proxRet = this.ret(this.baseDe(v, false), .16); this.proxI = 0 }
  fatiaFoco(n: number): boolean {
    this.espaco.assa(this.prox!, this.proxRet, this.proxI++, n)
    if (this.proxI < n) return false
    ;[this.foco, this.prox] = [this.prox, this.foco]; this.focoRet = this.proxRet; this.proxI = -1; this.focoK = 0; return true
  }

  private quadroDe(v: Vista, p: Peca): [number, number, number, number] { const m = (QUADRO / 2 + FOLGA) * p.l.e, w = 2 * m * v.z; return [this.l / 2 + (p.l.x - m - v.x) * v.z, this.a / 2 + (p.l.y - m - v.y) * v.z, w, w] }
  private fora([x, y, w, h]: [number, number, number, number]) { return x > this.l || y > this.a || x + w < 0 || y + h < 0 }

  /** t = segundos da entrada; null = no espaço */
  desenha(vista: Vista, t: number | null) {
    const { gl, mesa, l, a } = this, v = { ...vista }
    let frente = 9
    if (t !== null) { v.z *= .46 + .54 * mais(3.4, DURACAO - .2, t); frente = -.55 + 2.6 * suave(3.5, 6.3, t) }
    const alto = t === null ? 99 : altura(t), dentro = !!this.trav && alto < 12.3
    if (dentro) this.trav!.calcula(l, a, alto, this.giro(t!), this.parte, 76)
    mesa.comeca()
    { const f = mesa.fundo, b = this.baseDe(v), r = this.ret(b), dia = t !== null && frente < 1.9 && !!this.manha; gl.useProgram(f.p)
      liga(gl, f, 'uBase', 0, this.espaco.base.t); liga(gl, f, 'uFoco', 1, (this.foco ?? this.ruido).t); liga(gl, f, 'uRuido', 2, this.ruido.t); liga(gl, f, 'uManha', 3, (this.manha ?? this.ruido).t)
      gl.uniform4f(f.u('uVista'), ...r); gl.uniform4f(f.u('uMundo'), -MUNDO.l / 2, -MUNDO.a / 2, MUNDO.l, MUNDO.a); gl.uniform4f(f.u('uRetFoco'), ...this.focoRet); gl.uniform1f(f.u('uTemFoco'), this.foco ? this.focoK : 0)
      gl.uniform1f(f.u('uUsaManha'), dia ? 1 : 0); gl.uniform1f(f.u('uAsp'), l / a); gl.uniform1f(f.u('uPerto'), Math.min(1, 1.75 * a / l) * (1 - .52 * mais(.8, 6.4, t ?? 0))); gl.uniform1f(f.u('uGiro'), this.giro(t ?? 9) * 3); gl.uniform1f(f.u('uFrente'), frente)
      cheio(gl) }
    gl.enable(gl.BLEND); this.agua()
    if (t === null || t > 4.8) this.astros(v, t)
    this.agua(); if (t !== null) this.voo(t, alto, dentro)
    gl.disable(gl.BLEND)
    // o grão é do universo, não do vidro: anda e cresce com o fundo e, na subida, vem de encontro à câmera
    const g = this.baseDe(v); mesa.termina(this.papel, this.dpr, .55, [g.x, g.y, g.z * Math.exp((Math.min(alto, 13) - 13) * .25)])
  }

  private astros(v: Vista, t: number | null) {
    const { gl, l, a, dpr } = this, hora = t ?? 1e3, vezes = this.ruido.t
    if (this.pingos.length) { const p = this.pingo; gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); liga(gl, p, 'uRuido', 1, vezes)
      for (const g of this.pingos) { const w = g.r * 2 * v.z, x = l / 2 + (g.x - g.r - v.x) * v.z, y = a / 2 + (g.y - g.r - v.y) * v.z; if (this.fora([x, y, w, w])) continue
        const k = g.t / g.dura; gl.uniform4f(p.u('uRet'), x, y, w, w); gl.uniform3f(p.u('uCor'), ...g.cor); gl.uniform1f(p.u('uAbre'), .12 + .88 * (1 - Math.exp(-g.t * 2.6))); gl.uniform1f(p.u('uSeca'), 1 - suave(.45, 1, k)); gl.uniform1f(p.u('uSem'), g.sem); gl.uniform1f(p.u('uAgua'), g.agua); quadro(gl) } }
    { const p = this.mancha; gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); liga(gl, p, 'uRuido', 1, vezes)
      this.pecas.forEach((c, i) => { const r = this.quadroDe(v, c); const nasce = t === null ? 1 : suave(6.6, 8.6, t); if (nasce <= 0 || this.fora(r)) return
        liga(gl, p, 'uT', 0, c.mancha.t); gl.uniform4f(p.u('uRet'), ...r); gl.uniform3f(p.u('uCor'), ...c.cor); gl.uniform3f(p.u('uCor2'), ...c.cor2); gl.uniform1f(p.u('uSem'), i * .173); gl.uniform1f(p.u('uEsp'), .30 + .70 * c.esp * c.forca); gl.uniform1f(p.u('uForca'), nasce); gl.uniform1f(p.u('uAceso'), c.forca); gl.uniform2f(p.u('uCentro'), c.cx, c.cy); quadro(gl) }) }
    this.corpo()
    const gotas = (vao: WebGLVertexArrayObject, n: number, ganho: number, min: number, max = 1e4) => { const p = this.respingo; gl.useProgram(p.p); liga(gl, p, 'uAtlas', 0, this.atlas.t); gl.uniform4f(p.u('uCam'), v.x, v.y, v.z, ganho); gl.uniform2f(p.u('uTela'), l, a); gl.uniform1f(p.u('uHora'), hora); gl.uniform1f(p.u('uMinPx'), min * dpr); gl.uniform1f(p.u('uMaxPx'), max * dpr); gl.uniform3f(p.u('uPar'), ...this.parPx(), CHEGADA.z * dpr); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n) }
    gotas(this.vaoR, this.qtdR, 1.15, 1.35, 7)
    if (this.cadente && t === null) { const c = this.cadente, p = this.risco, u = c.k, cab = u * (2 - u), C = Math.min(l, a * 1.6), X = c.x * l + c.dx * C * cab, Y = c.y * a + c.dy * C * cab, D = Math.hypot(c.dx, c.dy), comp = C * D * .62 * Math.sin(Math.PI * Math.min(1, .12 + u * .88)) + 1
      gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); gl.uniform4f(p.u('uRisco'), X, Y, c.dx / D, c.dy / D); gl.uniform2f(p.u('uTam'), comp, 2.1 * dpr); gl.uniform1f(p.u('uForca'), suave(0, .15, u) * (1 - suave(.72, 1, u))); quadro(gl) }
    { const p = this.linha; gl.useProgram(p.p); liga(gl, p, 'uRuido', 0, vezes); gl.uniform4f(p.u('uCam'), v.x, v.y, v.z, 0); gl.uniform2f(p.u('uTela'), l, a); gl.uniform1f(p.u('uMinPx'), .55 * dpr); gl.bindVertexArray(this.vaoL)
      this.pecas.forEach((c, i) => { const ate = t === null ? 1.1 : 1.1 * suave(6.5 + (i % 9) * .11, 8.0 + (i % 9) * .11, t); if (ate <= 0 || this.fora(this.quadroDe(v, c))) return
        gl.uniform1f(p.u('uAte'), ate); gl.uniform1f(p.u('uLarg'), (4.4 + 2.2 * c.forca) * Math.min(1, (.62 * dpr / v.z) ** .5)); gl.uniform1f(p.u('uForca'), .90 + .10 * c.forca); gl.drawArrays(gl.TRIANGLES, c.ini, c.qtd) }) }
    const tam = Math.min(1.3, .80 + .12 * dpr / v.z)
    for (const c of this.pecas) if (!this.fora(this.quadroDe(v, c))) gotas(c.vao, c.est.length, tam * (1 + .32 * c.forca), 2.3)
  }

  /** no alfa do acumulador fica marcado onde há guache: água apaga a marca, guache escreve */
  private agua() { const { gl } = this; gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA) }
  private corpo() { const { gl } = this; gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }

  /** a cabeça gira um pouco enquanto sobe */
  private giro(t: number) { return .055 * (1 - mais(.4, 7.4, t)) }

  private voo(t: number, cz: number, dentro: boolean) {
    const { gl, l, a } = this, emPe = l < a, gira = this.giro(t)
    if (dentro) this.trav!.assenta(this.ruido, l / a)
    const lista = VOO.map((c) => ({ c: c as Camada | null, z: c.z })).concat([{ c: null, z: 2.0 }]).filter((c) => c.z - cz > .10).sort((p, q) => q.z - p.z)
    for (const { c, z } of lista) {
      const d = z - cz, s = z / d
      if (!c) { // o nome fica no meio do buraco azul, e a câmera passa por ele
        if (!this.nome) continue
        const w = (emPe ? .92 : .60) * l * s, h = w * this.nome.a / this.nome.l, f = suave(.55, 1.25, d); if (f <= 0) continue
        const p = programaDe(gl, VS_PLACA, FS_NOME); gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); liga(gl, p, 'uT', 0, this.nome.t); liga(gl, p, 'uRuido', 1, this.ruido.t)
        gl.uniform4f(p.u('uRet'), l / 2 - w / 2, a / 2 - h * .5, w, h); gl.uniform2f(p.u('uAsp'), this.nome.l / this.nome.a, 1); gl.uniform1f(p.u('uNasce'), Math.min(1, .52 + t / 2.6)); gl.uniform1f(p.u('uForca'), f); quadro(gl); continue
      }
      const tex = this.nuvens[c.t], g = gira * (1 + .4 * z), X = c.x * l / 2 * s, Y = c.y * a / 2 * s, x = l / 2 + X * Math.cos(g) - Y * Math.sin(g), y = a / 2 + X * Math.sin(g) + Y * Math.cos(g), w = c.w * s * a * (emPe ? .62 : 1), h = w * tex.a / tex.l
      // perto demais, a nuvem vira vapor em volta da câmera e se desfaz
      const f = suave(.10, .60, d); if (f <= .004 || x + w / 2 < 0 || x - w / 2 > l || y + h / 2 < 0 || y - h / 2 > a) continue
      const p = programaDe(gl, VS_NUVEM, FS_NUVEM), n = suave(1.6, 4.4, d); gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); liga(gl, p, 'uT', 0, tex.t); gl.uniform4f(p.u('uRet'), x, y, w, h); gl.uniform1f(p.u('uEspelho'), c.e ? 1 : 0)
      gl.uniform3f(p.u('uAr'), AR[0] * n, AR[1] * n, AR[2] * n); gl.uniform1f(p.u('uSeco'), 1 - .30 * n); gl.uniform1f(p.u('uForca'), f); quadro(gl)
    }
  }
}

const guardados = new WeakMap<GL, Map<string, Prog>>()
/** programas só da entrada: compilados na primeira vez que ela toca */
function programaDe(gl: GL, vs: string, fs: string): Prog {
  let m = guardados.get(gl); if (!m) guardados.set(gl, m = new Map())
  let p = m.get(vs + fs); if (!p) m.set(vs + fs, p = programa(gl, vs, fs)); return p
}
