import { absorve, apagar, liga, ligaCubo, programa, quadro, cheio, sorteio, textura, type Fontes, type GL, type Prog, type Tex } from './gl.ts'
import { Camera, type V3, type Vista } from './camera.ts'
import { Espaco, naVia, RF, type Olhar } from './espaco.ts'
import { FONTES_GUACHE, FS_RESPINGO, FS_RISCO, VS_RESPINGO, VS_RISCO } from './guache.ts'
import { Travessia } from './travessia.ts'
import { CHEGADA, direcao, GRAU, LUGARES, pertoDe, RAIO, type Lugar } from './mapa.ts'
import { FONTES_MESA, Mesa } from './mesa.ts'
import { assaPapel, FONTES_PAPEL } from './papel.ts'
import { extensao, FONTE_PLANETA, perto, PLANETAS, Planetas } from './planetas.ts'
import { COMUM, ESC, LE, TINTA } from './ruido.ts'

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
/** uma gota no céu: lugar na esfera, raio em unidades */
export type Pingo = { em: V3; r: number; cor: [number, number, number]; agua: number; dura: number; t: number; sem: number }

/** o que a primeira imagem usa, o que só a subida usa, e o que pode esperar o céu já estar na tela */
export const FONTES_CEU: Fontes = [...FONTES_PAPEL, ...FONTES_MESA, ...FONTES_GUACHE, ...FONTE_PLANETA]
export const FONTES_ENTRADA: Fontes = [[VS_NUVEM, FS_NUVEM], [VS_PLACA, FS_NOME]]
export const FONTES_DEPOIS: Fontes = [[VS_PLACA, FS_PINGO]]

type Cor3 = [number, number, number]
/** um planeta no céu: em = lugar no espaço, em raios da esfera; aceso de 0 a 1; gira = ângulo da rotação */
export type Peca = { id: string; l: Lugar; em: V3; raio: number; ext: number; veloz: number; gira: number; aceso: number; alvo: number; ordem: number }
type Bola = ReturnType<Camera['bola']>
/** quanto o ponteiro leva a vista em volta do que está no meio dela, em radianos */
const ORBITA = { x: .10, y: .065 }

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
  risco: Prog; respingo: Prog; /** só existe depois de `afia` */ pingo: Prog | null = null; planetas: Planetas; vaoR: WebGLVertexArrayObject; qtdR = 0
  /** estrela cadente: de onde sai e para onde vai, em frações da tela; k = 0 a 1 */
  cadente: { x: number; y: number; dx: number; dy: number; k: number } | null = null
  pingos: Pingo[] = []; pecas: Peca[] = []; dpr = 1; l = 1; a = 1

  constructor(gl: GL) {
    this.gl = gl
    const p = assaPapel(gl); this.papel = p.papel; this.ruido = p.ruido
    this.mesa = new Mesa(gl); this.espaco = new Espaco(gl); this.atlas = textura(gl, 1, 1, { alvo: false })
    this.risco = programa(gl, VS_RISCO, FS_RISCO); this.respingo = programa(gl, VS_RESPINGO, FS_RESPINGO)
    this.planetas = new Planetas(gl)
    const ids = Object.keys(PLANETAS), n = ids.length
    this.pecas = ids.map((id, i) => { const p = PLANETAS[id], l = LUGARES[id], d = direcao(l), w = perto(p); return { id, l, em: [d[0] / w, d[1] / w, d[2] / w] as const, raio: p.raio, ext: extensao(p), veloz: p.gira, gira: i * 1.37, aceso: 0, alvo: 0, ordem: (i * 11 % n) / n } });
    [this.vaoR, this.qtdR] = this.montaPoeira()
  }

  /** as gotas; a fonte já deve estar compilada */
  afia() { this.pingo = programa(this.gl, VS_PLACA, FS_PINGO) }
  /** a arte da subida: o céu do dia, o nome e as nuvens */
  poeVoo([dia, nome, ...nuvens]: ImageBitmap[]) {
    this.manha = this.pronta(dia); this.poeNome(nome); this.nuvens = nuvens.map((n) => this.pronta(n))
  }
  /** os dezesseis desenhos de estrela */
  poeRespingos(b: ImageBitmap) { apagar(this.gl, this.atlas); this.atlas = this.pronta(b) }
  poeNome(b: ImageBitmap) { if (this.nome) apagar(this.gl, this.nome); this.nome = this.pronta(b) }
  private pronta(b: ImageBitmap): Tex { const { gl } = this, x = textura(gl, b.width, b.height, { mip: true, dados: b, alvo: false }); gl.generateMipmap(gl.TEXTURE_2D); b.close(); return x }
  abreTravessia() { this.trav = new Travessia(this.gl) }
  /** a subida acabou: devolve a memória da placa */
  largaVoo() { apagar(this.gl, ...this.nuvens, ...[this.manha, this.nome].filter((x) => x !== null)); this.nuvens = []; this.manha = this.nome = null }
  /** a primeira vez de cada pincel custa caro; aqui ela acontece num ponto só, antes de alguém ver */
  aquece(v: Vista) { const { gl } = this; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); this.desenha(v, null); gl.disable(gl.SCISSOR_TEST) }

  private vao(loc: [number, number][], dados: Float32Array, inst: boolean): WebGLVertexArrayObject {
    const { gl } = this, v = gl.createVertexArray()!, b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW)
    const passo = loc.reduce((s, [, n]) => s + n, 0) * 4; let o = 0
    for (const [i, n] of loc) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, passo, o); if (inst) gl.vertexAttribDivisor(i, 1); o += n * 4 }
    gl.bindVertexArray(null); return v
  }

  /** Poeira de estrelas solta no espaço, de longe a perto: densa na Via Láctea, em aglomerados aqui e ali, rala no resto. */
  private montaPoeira(): [WebGLVertexArrayObject, number] {
    const r = sorteio(2024), d: number[] = [], g = () => (r() + r() + r() - 1.5) / 1.5
    const solta = (): V3 => { const y = r() * 2 - 1, a = r() * 2 * Math.PI, c = Math.sqrt(1 - y * y); return [c * Math.sin(a), y, c * Math.cos(a)] }
    const poe = (p: V3, tam: number, tom: number, longe: number) => { const k = longe / Math.hypot(...p); d.push(p[0] * k, p[1] * k, p[2] * k, tam * 1.9, Math.floor(r() * 10), r() * 6.283, tom, 4.9 + 2.1 * r()) }
    // as miúdas ficam no fundo, as maiores na altura dos planetas, e umas poucas passam na frente
    const longe = (tam: number) => tam < 2 ? 3 + 3 * r() : tam > 6 ? .60 + .16 * r() : 1.15 + .9 * r()
    const tom = () => { const h = r(); return h < .78 ? 0 : h < .86 ? 1 : h < .90 ? 2 : h < .97 ? 3 : 4 }
    for (let i = 0; i < 11000; i++) { const lado = g() * (r() < .6 ? 300 : 720), tam = .9 + 3.4 * Math.pow(r(), 4.2); poe(naVia(r() * 2 * Math.PI, lado), tam, tom(), longe(tam)) }
    for (let i = 0; i < 4800; i++) { const tam = .9 + 3.4 * Math.pow(r(), 5); poe(solta(), tam, tom(), longe(tam)) }
    for (let k = 0; k < 38; k++) { const c = solta(), raio = (50 + 130 * r()) / RF, n = 16 + Math.floor(r() * 40), e: V3 = [c[2], 0, -c[0]], m = Math.hypot(...e) || 1; for (let i = 0; i < n; i++) { const a = r() * 6.283, q = raio * Math.pow(r(), 1.5), x = Math.cos(a) * q / m, y = Math.sin(a) * q * .8, tam = .9 + 4.4 * Math.pow(r(), 4.5); poe([c[0] + e[0] * x, c[1] + y, c[2] + e[2] * x], tam, r() < .7 ? 3 * Number(k % 2) : 0, longe(tam)) } }
    for (let i = 0; i < 130; i++) { const tam = 4 + 6 * Math.pow(r(), 2.6); poe(solta(), tam, tom(), longe(tam)) }
    // brilhos de quatro pontas, poucos e em várias distâncias
    for (let i = 0; i < 104; i++) { const p = solta(), k = 1.3 + 2.6 * r() * r(); d.push(p[0] * k, p[1] * k, p[2] * k, 24 + 62 * Math.pow(r(), 2.4), 10 + Math.floor(r() * 6), (r() - .5) * .24, [0, 0, 1, 3, 5][Math.floor(r() * 5)], 5.4 + 1.6 * r()) }
    return [this.vao([[0, 4], [1, 4]], new Float32Array(d), true), d.length / 8]
  }

  tamanho(l: number, a: number, dpr: number) { this.l = l; this.a = a; this.dpr = dpr; this.mesa.tamanho(l, a) }
  /** ponteiro de -1 a 1, amaciado: a vista anda em volta do que está no meio dela, e o universo escorrega atrás dos planetas */
  par = { x: 0, y: 0 }
  private ultima: { chave: string; c: Camera } | null = null
  /** o olho de uma vista, com a volta que o ponteiro dá nele */
  camera(v: Vista): Camera {
    const { par: p, l, a, dpr } = this, o = { x: -p.x * ORBITA.x, y: p.y * ORBITA.y }, chave = `${v.x},${v.y},${v.z},${o.x},${o.y},${l},${a}`
    if (this.ultima?.chave !== chave) this.ultima = { chave, c: new Camera(v, l, a, CHEGADA.z * dpr, o) }
    return this.ultima.c
  }
  private olhar(v: Vista): Olhar { const c = this.camera(v); return { m: c.matriz(), dobro: c.dobro } }

  /** onde um planeta aparece, em px do aparelho; z = 1 na frente, -1 às costas */
  ondeFica(p: Peca, v: Vista): Bola { return this.camera(v).bola(p.em, p.raio / RAIO) }
  /** a vista em que o planeta fica no meio da tela com raio r, em px do aparelho; vai pelo lado mais curto */
  vistaDe(p: Peca, r: number, v: Vista): Vista {
    const zc = CHEGADA.z * this.dpr, alvo = { x: pertoDe(p.l.x, v.x), y: p.l.y, z: zc }; let a = Math.log(zc / 50), b = Math.log(zc * 200)
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; alvo.z = Math.exp(m); if (new Camera(alvo, this.l, this.a, zc).bola(p.em, p.raio / RAIO).r < r) a = m; else b = m }
    return alvo
  }
  private fora([x, y, w, h]: [number, number, number, number]) { return x > this.l || y > this.a || x + w < 0 || y + h < 0 }

  /** t = segundos da subida, null = no espaço; calma = 1 quando o céu é só o fundo do índice, sem planetas; nasce = quanto do nome já foi pintado */
  desenha(vista: Vista, t: number | null, calma = 0, nasce = 1) {
    const { gl, mesa, l, a } = this, v = { ...vista }
    let frente = 9
    // quem sobe olha para cima; saindo das nuvens, a cabeça baixa até os planetas
    if (t !== null) { v.z *= .62 + .38 * mais(3.4, DURACAO - .2, t); v.y -= 40 * GRAU * (1 - mais(4.4, DURACAO - .1, t)); frente = -.55 + 2.6 * suave(3.5, 6.3, t) }
    const alto = t === null ? 99 : altura(t), dentro = !!this.trav && alto < 12.3
    if (dentro) this.trav!.calcula(l, a, alto, this.giro(t!), this.parte, 76)
    mesa.comeca()
    const o = this.olhar(v)
    { const f = mesa.fundo, dia = t !== null && frente < 1.9 && !!this.manha, e = this.espaco; gl.useProgram(f.p)
      ligaCubo(gl, f, 'uBase', 0, e.base); ligaCubo(gl, f, 'uNitida', 1, e.nitida ?? e.base); gl.uniform1f(f.u('uTroca'), e.nitida ? suave(0, 1, e.k) : 0); liga(gl, f, 'uRuido', 2, this.ruido.t); liga(gl, f, 'uManha', 3, (this.manha ?? this.ruido).t)
      gl.uniformMatrix3fv(f.u('uCam'), false, o.m); gl.uniform3f(f.u('uLente'), o.dobro, l / 2, a / 2)
      gl.uniform1f(f.u('uUsaManha'), dia ? 1 : 0); gl.uniform1f(f.u('uAsp'), l / a); gl.uniform1f(f.u('uPerto'), Math.min(1, 1.75 * a / l) * (1 - .52 * mais(.8, 6.4, t ?? 0))); gl.uniform1f(f.u('uGiro'), this.giro(t ?? 9) * 3); gl.uniform1f(f.u('uFrente'), frente)
      cheio(gl) }
    gl.enable(gl.BLEND); this.agua()
    if (t === null || t > 4.8) this.astros(v, t, 1 - calma)
    this.agua(); if (t !== null) this.voo(t, alto, dentro, nasce)
    gl.disable(gl.BLEND)
    // o grão é do universo, não do vidro: gira e cresce com o fundo e, na subida, vem de encontro à câmera
    mesa.termina(this.papel, this.dpr, .55, { m: o.m, dobro: o.dobro * Math.exp((Math.min(alto, 13) - 13) * .25) }, calma)
  }

  private astros(v: Vista, t: number | null, planetas: number) {
    const { gl, l, a, dpr } = this, hora = t ?? 1e3, cam = this.camera(v)
    if (this.pingos.length && this.pingo) { const p = this.pingo; gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); liga(gl, p, 'uRuido', 1, this.ruido.t)
      for (const g of this.pingos) { const c = cam.projeta(g.em), r = g.r * c.k / c.d / RAIO, x = c.x - r, y = c.y - r; if (c.z < 0 || this.fora([x, y, 2 * r, 2 * r])) continue
        const k = g.t / g.dura; gl.uniform4f(p.u('uRet'), x, y, 2 * r, 2 * r); gl.uniform3f(p.u('uCor'), ...g.cor); gl.uniform1f(p.u('uAbre'), .12 + .88 * (1 - Math.exp(-g.t * 2.6))); gl.uniform1f(p.u('uSeca'), 1 - suave(.45, 1, k)); gl.uniform1f(p.u('uSem'), g.sem); gl.uniform1f(p.u('uAgua'), g.agua); quadro(gl) } }
    this.corpo()
    { const p = this.respingo; gl.useProgram(p.p); liga(gl, p, 'uAtlas', 0, this.atlas.t); gl.uniform3f(p.u('uOlho'), ...cam.olho); gl.uniformMatrix3fv(p.u('uCam'), false, cam.matriz()); gl.uniform4f(p.u('uLente'), cam.dobro, 1.15 * cam.dobro / 2 / RAIO / .8, 1.35 * dpr, 7 * dpr); gl.uniform2f(p.u('uTela'), l, a); gl.uniform1f(p.u('uHora'), hora); gl.bindVertexArray(this.vaoR); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.qtdR) }
    if (this.cadente && t === null) { const c = this.cadente, p = this.risco, u = c.k, cab = u * (2 - u), C = Math.min(l, a * 1.6), X = c.x * l + c.dx * C * cab, Y = c.y * a + c.dy * C * cab, D = Math.hypot(c.dx, c.dy), comp = C * D * .62 * Math.sin(Math.PI * Math.min(1, .12 + u * .88)) + 1
      gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); gl.uniform4f(p.u('uRisco'), X, Y, c.dx / D, c.dy / D); gl.uniform2f(p.u('uTam'), comp, 2.1 * dpr); gl.uniform1f(p.u('uForca'), suave(0, .15, u) * (1 - suave(.72, 1, u))); quadro(gl) }
    if (planetas <= 0) return
    // os planetas, do mais longe para o mais perto; na chegada, cada um vem do fundo para o lugar dele
    this.planetas.comeca(l, a, this.ruido)
    const lista = this.pecas.map((c) => { const k = t === null ? 1 : suave(6.0 + c.ordem * 1.0, 7.8 + c.ordem * 1.0, t), m = 1 + 1.7 * (1 - k) ** 2; return { c, k, o: cam.bola([c.em[0] * m, c.em[1] * m, c.em[2] * m], c.raio / RAIO) } })
    for (const { c, k, o } of lista.sort((p, q) => q.o.d - p.o.d)) {
      const r = o.r * (1 + .05 * c.aceso), m = r * c.ext
      if (k > 0 && o.z > -.4 && !this.fora([o.x - m, o.y - m, 2 * m, 2 * m])) this.planetas.desenha(c.id, { x: o.x, y: o.y, r, gira: c.gira, tomba: cam.tomba(c.em, c.l), aceso: c.aceso, forca: Math.min(1, k * 2.2) * planetas })
    }
  }

  /** no alfa do acumulador fica marcado onde há guache: água apaga a marca, guache escreve */
  private agua() { const { gl } = this; gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA) }
  private corpo() { const { gl } = this; gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }

  /** a cabeça gira um pouco enquanto sobe */
  private giro(t: number) { return .055 * (1 - mais(.4, 7.4, t)) }

  /** o nome na subida: tamanho em px, quanto cresceu, a força dele e a da linha de baixo, que só entra com o nome já escrito; null quando a câmera passou por ele */
  nomeEm(t: number, nasce = 1) {
    const { l, a, nome } = this, d = 2.0 - altura(t), forca = d > .10 ? suave(.55, 1.25, d) : 0; if (!nome || forca <= 0) return null
    const s = 2.0 / d, w = (l < a ? .92 : .60) * l * s; return { w, h: w * nome.a / nome.l, s, forca, embaixo: forca * suave(.86, 1, nasce) }
  }

  private voo(t: number, cz: number, dentro: boolean, nasce: number) {
    const { gl, l, a } = this, emPe = l < a, gira = this.giro(t)
    if (dentro) this.trav!.assenta(this.ruido, l / a)
    const lista = VOO.map((c) => ({ c: c as Camada | null, z: c.z })).concat([{ c: null, z: 2.0 }]).filter((c) => c.z - cz > .10).sort((p, q) => q.z - p.z)
    for (const { c, z } of lista) {
      const d = z - cz, s = z / d
      if (!c) { // o nome fica no meio do buraco azul, e a câmera passa por ele
        const n = this.nomeEm(t); if (!n || !this.nome) continue
        const { w, h, forca: f } = n
        const p = programaDe(gl, VS_PLACA, FS_NOME); gl.useProgram(p.p); gl.uniform2f(p.u('uTela'), l, a); liga(gl, p, 'uT', 0, this.nome.t); liga(gl, p, 'uRuido', 1, this.ruido.t)
        gl.uniform4f(p.u('uRet'), l / 2 - w / 2, a / 2 - h * .5, w, h); gl.uniform2f(p.u('uAsp'), this.nome.l / this.nome.a, 1); gl.uniform1f(p.u('uNasce'), nasce); gl.uniform1f(p.u('uForca'), f); quadro(gl); continue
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
