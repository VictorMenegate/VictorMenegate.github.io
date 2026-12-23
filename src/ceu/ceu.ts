import type { Motor, Ouvintes } from '../motor.ts'
import { daEntrada, folha, nomeDaVez, recorta } from './arte.ts'
import type { Vista } from './camera.ts'
import { Cena, DURACAO, FONTES_CEU, FONTES_DEPOIS, FONTES_ENTRADA } from './cena.ts'
import { compila, esquece, semPlaca } from './gl.ts'
import { CHEGADA, direcao, GRAU, pertoDe, RAIO } from './mapa.ts'
import { ligaNavegacao } from './navegacao.ts'
import { MAPA } from './planetas.ts'
import { FONTES_TRAVESSIA } from './travessia.ts'
import { amacia } from './voo.ts'

/** a placa de vídeo caiu enquanto o céu era montado */
export class CeuCaiu extends Error {}
/** no meio da subida, quando as nuvens já fecharam: dali só se sai com o universo pronto */
const FECHADO = 3.3
/** para onde o céu olha quando é só o fundo do índice */
const CALMO = { y: -20 * GRAU, z: .40 }

/** Abre o céu, com a arte que já vem pintada. `voar`: começa pela subida; `quieto`: só volta com tudo pronto (fotos e testes). */
export async function criarCeu(tela: HTMLCanvasElement, ouv: Ouvintes, op: { voar: boolean; quieto: boolean }): Promise<Motor> {
  /** px do aparelho por px da página, e o tamanho da tela neles */
  const medida = (folga: number, leve: boolean) => {
    const pequena = innerWidth < 760, teto = Math.sqrt((pequena ? 1.6e6 : 3e6) / (innerWidth * innerHeight)), d = Math.min(devicePixelRatio || 1, leve ? .75 : pequena ? 2 : 1.5, teto) * folga
    return [Math.round(innerWidth * d), Math.round(innerHeight * d), d] as const
  }
  // já no tamanho certo antes de pedir a placa: mudar depois refaz a memória dela
  ;[tela.width, tela.height] = medida(1, false)
  const gl = tela.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' })
  if (!gl) throw new Error('sem WebGL2')
  // a placa pode cair a qualquer hora, até no meio da montagem: quem chamou tenta de novo
  let morto = false, montado = false
  const cai = () => { if (morto) return; morto = true; if (montado) ouv.perdido() }
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cai() })
  const vivo = () => { if (morto || gl.isContextLost()) { morto = true; throw new CeuCaiu() } }
  // sem placa de vídeo não há subida nem repintura, e o céu só se mexe quando mandam
  const leve = semPlaca(gl); if (leve) op = { ...op, voar: false }
  esquece()

  // as folhas são decodificadas e os pincéis compilados ao mesmo tempo, cada um pela sua via
  const faces = [0, 1, 2, 3, 4, 5].map((i) => folha(`universo-${i}`)), superficies = folha('planetas'), respingos = folha('respingos'), entrada = op.voar ? Promise.all(daEntrada().map(folha)) : null
  for (const p of [...faces, superficies, respingos, entrada]) p?.catch(() => {}) // o erro aparece para quem usa
  await compila(gl, op.voar ? [...FONTES_CEU, ...FONTES_ENTRADA] : FONTES_CEU); vivo()
  const cena = new Cena(gl), vista: Vista = { ...CHEGADA }

  let folga = 1 // cai em degraus quando a placa não acompanha
  const mede = () => {
    const [l, a, d] = medida(folga, leve); if (l === cena.l && a === cena.a) return false
    if (tela.width !== l) tela.width = l; if (tela.height !== a) tela.height = a
    cena.tamanho(l, a, d); return true
  }
  mede()
  /** a vista de chegada; em pé, abre mais para cima e para baixo */
  const casa = (): Vista => innerWidth < innerHeight ? { x: 0, y: 6 * GRAU, z: Math.max(.205, innerWidth / 1900) * cena.dpr } : { ...CHEGADA, z: CHEGADA.z * Math.max(.8, Math.min(innerWidth / 1360, innerHeight / 860 * 1.12)) * cena.dpr }
  Object.assign(vista, casa())

  /** segundos da subida; null = já no céu */
  let t: number | null = null, desde = 0, pintados = 0, pulo: { de: number; k: number } | null = null
  /** as seis faces e os planetas já estão na placa; o resto já foi pedido */
  let completo = false, pedido = false
  let antes = 0, mexeu = performance.now(), sujo = true, ligado = true, travado = false, ped = 0, media = 12, conta = 0, segue = false
  let calma = 0, querCalma = 0, rola = 0, querRola = 0
  let antesDeEntrar: Vista | null = null, primeira = true, giro = 0
  const quietude = matchMedia('(prefers-reduced-motion: reduce)').matches
  const pede = () => { if (ligado && !morto && !travado) ped ||= requestAnimationFrame(quadro) }
  const falhou = (e: unknown) => { if (!(e instanceof CeuCaiu)) console.warn('O céu parou.', e); cai() }

  /** Na subida, cada pedaço entra num quadro; fora dela nada se mexe ainda, e tudo entra de uma vez. */
  const folego = () => t === null || op.quieto ? null : new Promise<void>((ok) => requestAnimationFrame(() => ok()))
  const chegaUniverso = async () => {
    cena.poeRespingos(await respingos); vivo()
    for (const [i, f] of faces.entries()) { const b = await f; vivo(); cena.espaco.poe(i, b); b.close(); await folego() }
    cena.espaco.fecha()
    const s = await superficies, ids = cena.planetas.ids, lote = t === null || op.quieto ? ids.length : 4
    for (let i = 0; i < ids.length; i += lote) {
      const estes = ids.slice(i, i + lote), cada = await Promise.all(estes.map((_, k) => recorta(s, ((i + k) % MAPA.linha) * MAPA.l, Math.floor((i + k) / MAPA.linha) * MAPA.a, MAPA.l, MAPA.a))); vivo()
      for (const [k, b] of cada.entries()) { cena.planetas.poe(estes[k], b); b.close() }
      await folego()
    }
    s.close(); completo = true
  }
  const abreTravessia = async () => { await compila(gl, FONTES_TRAVESSIA); vivo(); cena.abreTravessia() }
  /** espera a vista parar: subir uma folha grande para a placa custa um quadro */
  const sossego = async () => { while (!op.quieto && ligado && performance.now() - mexeu < 260) await new Promise((ok) => setTimeout(ok, 60)); vivo() }
  /** o que espera o céu já estar na tela: as gotas e, onde a versão leve não basta, o universo em alta */
  const completa = async () => {
    await compila(gl, FONTES_DEPOIS, !op.quieto); vivo(); cena.afia()
    const rede = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    if (RAIO * casa().z < 800 || rede?.saveData || /2g|3g/.test(rede?.effectiveType ?? '')) return // cada face leve dá 650 px por radiano
    for (const i of [4, 0, 1, 5, 2, 3]) {
      const b = await folha(`nitido-${i}`)
      // uma faixa por quadro: a face inteira de uma vez seguraria a página
      for (let y = 0; y < b.height; y += 256) { await sossego(); const f = await recorta(b, 0, y, b.width, 256); vivo(); cena.espaco.poe(i, f, y); f.close(); if (!op.quieto) await new Promise((ok) => setTimeout(ok, 24)) }
      b.close()
    }
    await sossego(); cena.espaco.fecha(!op.quieto); sujo = true; pede()
  }
  // sem ele o céu continua inteiro, só menos nítido
  const pedeResto = () => { if (pedido || leve) return; pedido = true; setTimeout(() => completa().catch((e) => { if (morto) falhou(e) }), 300) }
  /** a superfície em alta do planeta que está perto, ou em que se vai entrar */
  let perto = ''
  const chegaPerto = async (id: string) => {
    if (leve || perto === id) return; perto = id
    try { const b = await folha(`perto/${id}`); if (!morto && perto === id) { cena.planetas.poePerto(id, b); sujo = true; pede() } b.close() } catch { if (perto === id) perto = '' }
  }
  /** com a vista aproximada, o planeta grande mais perto do meio */
  const grande = () => {
    if (vista.z < .8 * cena.dpr) return; let quem = '', dm = Infinity
    for (const p of cena.pecas) { const o = cena.ondeFica(p, vista), d = Math.hypot(o.x - cena.l / 2, o.y - cena.a / 2); if (o.z > 0 && o.r > 110 * cena.dpr && d < dm) { dm = d; quem = p.id } }
    if (quem) void chegaPerto(quem)
  }

  if (op.voar) {
    cena.poeVoo(await entrada!); vivo(); t = 0
    const resto = Promise.all([abreTravessia(), chegaUniverso()])
    if (op.quieto) await resto; else resto.catch(falhou)
  } else await chegaUniverso()
  if (op.quieto && !leve) { pedido = true; await completa() }
  cena.aquece(vista)

  let abrindo = op.voar
  /** a subida de novo: a arte dela já saiu da placa, mas ainda está na memória */
  const preparaSubida = async () => {
    if (!cena.manha) { const [folhas] = await Promise.all([Promise.all(daEntrada().map(folha)), abrindo ? null : compila(gl, FONTES_ENTRADA)]); vivo(); cena.poeVoo(folhas) }
    if (!abrindo) { abrindo = true; abreTravessia().catch(falhou) }
  }

  const nav = ligaNavegacao(tela.parentElement!, tela, cena, vista, { acorda() { sujo = true; pede() }, livre: () => t === null && !travado && !morto && !querCalma, passar: ouv.passar, tocar: ouv.tocar, segurar: ouv.segurar, girou: ouv.girou })
  /** a vista de agora; atrás do índice o céu olha para cima, sem planetas, e gira com a rolagem */
  const olhar = (): Vista => { if (!calma) return vista; const k = amacia(calma); return { x: vista.x + rola * k, y: vista.y + (CALMO.y - vista.y) * k, z: vista.z * (CALMO.z * cena.dpr / vista.z) ** k } }
  /** quanto do nome já foi pintado */
  const nasce = () => Math.min(1, .52 + desde / 2.6)
  const avisa = (v: Vista) => ouv.quadro({
    nome: (() => { const n = t === null ? null : cena.nomeEm(t, nasce()); return n && { base: (cena.a + n.h) / 2 / cena.dpr, escala: n.s, forca: n.embaixo } })(),
    subida: t === null ? 1 : t / DURACAO, zoom: v.z / casa().z,
    ponto(l) { const o = cena.camera(v).projeta(direcao(l)), d = cena.dpr; return { x: o.x / d, y: o.y / d, frente: o.z > .1 } },
    lugar(id) { const p = cena.pecas.find((c) => c.id === id)!, o = cena.ondeFica(p, v), d = cena.dpr; return { x: o.x / d, y: o.y / d, raio: o.r / d, base: (o.y + o.r * 1.1) / d, frente: o.z > .05 } },
  })
  /** outra resolução: tudo o que está em px do aparelho muda junto */
  const remede = () => { const z = cena.dpr; if (!mede()) return false; const k = cena.dpr / z; vista.z *= k; if (antesDeEntrar) antesDeEntrar.z *= k; nav.reescala(k); return true }
  const pinta = () => { const v = olhar(); cena.desenha(v, t, calma, nasce()); avisa(v) }
  const chega = () => { t = null; pulo = null; ouv.chegou(); setTimeout(() => { if (t === null && !morto) cena.largaVoo() }, 1500) }

  function quadro(agora: number) {
    const ms = Math.min(250, agora - antes || 16), dt = Math.min(.05, ms / 1000), seguido = segue; ped = 0; antes = agora; segue = false
    // qualidade adaptável: média móvel do intervalo entre quadros seguidos; quadro muito longo pesa mais, para a placa lenta não esperar
    if (sujo && seguido && !op.quieto && (t === null || t > .3)) {
      media += (ms - media) * (ms > 50 ? .2 : .08); conta += ms > 50 ? 4 : 1
      if (t !== null && conta > 8 && media > 19 && cena.parte > .27) { cena.parte *= media > 45 ? .65 : .84; conta = 0; media = 14 }
      else if (conta > 25 && media > 26 && folga > .6) { folga *= media > 45 ? .67 : .82; conta = 0; media = 14; remede() }
      // já no mínimo e ainda aos trancos: melhor chegar logo do que subir em câmera lenta
      else if (t !== null && completo && !pulo && conta > 40 && media > 90) chega()
    }
    if (t !== null) {
      const s = ms / 1000; desde += s; pintados++; sujo = true
      // o nome espera a travessia compilar; as nuvens esperam o universo
      const presa = t < .05 ? desde < 2.6 && (!cena.trav || pintados < 4) : t > FECHADO && !completo
      if (!presa) {
        t += s
        if (pulo) { pulo.k += s; t = Math.max(t, pulo.de + (DURACAO - pulo.de) * Math.min(1, pulo.k)); if (!completo) t = Math.min(t, FECHADO + .01) }
        if (t >= DURACAO) chega()
      }
    }
    if (t === null) pedeResto()
    let mexe = nav.passo(dt) && t === null
    if (calma !== querCalma) { calma = querCalma ? Math.min(1, calma + dt * 2) : Math.max(0, calma - dt * 2); mexe = true }
    if (Math.abs(querRola - rola) > .4) { rola += (querRola - rola) * (1 - Math.exp(-dt * 9)); mexe = true }
    if (mexe) sujo = true
    if (mexe || t !== null) mexeu = agora
    else if (!antesDeEntrar) { const alvo = cena.pecas.find((p) => p.alvo && p.aceso > .7); if (alvo) void chegaPerto(alvo.id); else grande() }
    const trocando = cena.espaco.avanca(dt); if (trocando) sujo = true
    if (cena.cadente && !op.quieto) { cena.cadente.k += dt / 1.25; if (cena.cadente.k >= 1) cena.cadente = null; sujo = true }
    if (sujo) { sujo = false; pinta() }
    segue = t !== null || mexe
    if (segue || trocando || (cena.cadente && !op.quieto)) pede()
    else {
      if (primeira && !cena.pecas.some((p) => p.alvo > 0 && p.aceso < 1)) { primeira = false; ouv.parado() }
      // parado, o céu ainda gira os planetas, devagar; quem está com a placa no limite não paga por isso
      if (!op.quieto && !leve && !quietude && folga === 1 && calma < 1) { clearTimeout(giro); giro = window.setTimeout(() => { sujo = true; pede() }, 45) }
    }
  }
  // de vez em quando, uma estrela cadente; nenhuma para quem pediu menos movimento
  const cadente = () => { const d = Math.random() < .75 ? 1 : -1, g = .28 + Math.random() * .3; cena.cadente = { x: d > 0 ? .08 + Math.random() * .5 : .45 + Math.random() * .45, y: .05 + Math.random() * .4, dx: d * Math.cos(g) * .42, dy: Math.sin(g) * .42, k: 0 }; sujo = true; pede() }
  let proxima = 0
  const agenda = (ms: number) => { clearTimeout(proxima); if (!op.quieto && !leve && !morto && !quietude) proxima = window.setTimeout(() => { if (ligado && t === null && !antesDeEntrar && !document.hidden) cadente(); agenda(6000 + Math.random() * 8000) }, ms) }
  agenda(DURACAO * 1000 + 2500)
  const jaPronto = () => { pinta(); gl.finish(); requestAnimationFrame(() => ouv.parado()) }
  addEventListener('resize', () => {
    if (morto) return
    if (remede() && t !== null) folha(nomeDaVez()).then((b) => { if (!morto && t !== null) cena.poeNome(b) }).catch(() => {})
    if (t === null && !antesDeEntrar) nav.ajusta(); sujo = true; pede()
  })

  /** o planeta cresce até passar dos cantos da tela */
  const enche = (id: string): Vista => cena.vistaDe(cena.pecas.find((c) => c.id === id)!, Math.hypot(cena.l, cena.a) * .56, vista)

  vivo(); montado = true
  return {
    duracao: DURACAO, leve,
    async subir() {
      if (leve) { ouv.chegou(); sujo = true; pede(); return }
      await preparaSubida(); Object.assign(vista, casa()); nav.zera(); antesDeEntrar = null; t = 0; desde = 0; pintados = 0; pulo = null; antes = performance.now(); sujo = true; pede()
    },
    chegar(suave) {
      if (t === null) { ouv.chegou(); if (op.quieto) jaPronto(); else { sujo = true; pede() } return }
      if (suave) pulo ??= { de: t, k: 0 }; else if (completo) { chega(); sujo = true; pede() } else pulo ??= { de: t, k: 1 }
    },
    congelar(s) { t = Math.max(0, s); desde = t; if (leve || t >= DURACAO) { t = null; ouv.chegou(); jaPronto(); return } travado = true; pinta(); gl.finish(); requestAnimationFrame(() => ouv.parado()) },
    ir(id, imediato) {
      const veio = chegaPerto(id); antesDeEntrar ??= { ...vista }; nav.acende(null); const dura = nav.voarPara(enche(id), !!imediato)
      if (imediato && op.quieto) void veio.then(jaPronto)
      return dura
    },
    soltar() { nav.acende(null); if (antesDeEntrar) { nav.voarPara(antesDeEntrar, false); antesDeEntrar = null } },
    realce(id, imediato) { nav.acende(id, imediato); if (imediato && op.quieto) jaPronto() },
    ligar(sim) { if (sim === ligado) return; ligado = sim; if (sim) { antes = performance.now(); sujo = true; pede() } else if (ped) { cancelAnimationFrame(ped); ped = 0 } },
    calmo(sim, ja) {
      if (!!querCalma !== sim) { querCalma = sim ? 1 : 0; if (!sim) { vista.x += rola; rola = querRola = 0 } nav.acende(null) }
      if (ja || leve || quietude) calma = querCalma; sujo = true; if (ja && op.quieto) jaPronto(); else pede()
    },
    rolar(px) { if (leve || quietude || !querCalma) return; querRola = px * .13 / CHEGADA.z; pede() },
    mostrar(id) { const p = cena.pecas.find((c) => c.id === id)!, o = cena.ondeFica(p, vista), m = o.r + 40 * cena.dpr; if (o.z < .05 || o.x < m || o.y < m || o.x > cena.l - m || o.y > cena.a - m) nav.voarPara({ x: pertoDe(p.l.x, vista.x), y: p.l.y, z: Math.max(vista.z, casa().z) }, op.quieto) },
    olhar(lon, lat, z) { nav.voarPara({ x: lon * GRAU, y: -lat * GRAU, z: z * cena.dpr }, true); if (op.quieto) jaPronto() },
    risca(k) { cena.cadente = { x: .52, y: .10, dx: .36, dy: .16, k }; pinta(); gl.finish() },
    mover: nav.empurra, aproximar: nav.aproxima,
  }
}
