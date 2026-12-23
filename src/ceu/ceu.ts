import '@fontsource/fondamento/latin-400.css'
import type { Area, Motor, Ouvintes } from '../motor.ts'
import { Cena, compila, DURACAO, type Vista } from './cena.ts'
import { CHEGADA, QUADRO } from './mapa.ts'
import { ligaNavegacao } from './navegacao.ts'
import { esquece, semPlaca } from './gl.ts'

const LETRA = 'Fondamento'

/** a placa de vídeo caiu enquanto o céu era montado */
export class CeuCaiu extends Error {}

/** Sobe a pintura inteira. `voar`: já prepara a entrada; `quieto`: monta de uma vez, sem ceder quadros (fotos e testes). */
export async function criarCeu(tela: HTMLCanvasElement, ouv: Ouvintes, op: { voar: boolean; quieto: boolean }): Promise<Motor> {
  const gl = tela.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' })
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('sem WebGL2 com textura de ponto flutuante')
  // a placa pode cair a qualquer hora, até no meio da montagem: quem chamou tenta de novo
  let morto = false, montado = false
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (morto) return; morto = true; if (montado) ouv.perdido() })
  // sem placa de vídeo não há subida nem repintura: o universo vem pronto e o céu só se mexe quando mandam
  const leve = semPlaca(gl), pronta = leve ? await fetch('universo.webp').then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })) : undefined
  if (leve) op = { ...op, voar: false }
  esquece()
  await compila(gl, op.voar, leve)
  const cena = new Cena(gl, pronta), vista: Vista = { ...CHEGADA }
  const folego = () => new Promise<void>((ok) => { if (op.quieto) ok(); else requestAnimationFrame(() => ok()) })
  let folga = 1 // cai em degraus quando a placa não acompanha
  const mede = () => { const d = Math.min(devicePixelRatio || 1, leve ? .75 : innerWidth < 760 ? 2 : 1.5) * folga, l = Math.round(innerWidth * d), a = Math.round(innerHeight * d); if (l === cena.l && a === cena.a) return false; tela.width = l; tela.height = a; cena.tamanho(l, a, d); return true }
  mede()
  const casa = (): Vista => innerWidth < innerHeight ? { x: -20, y: 40, z: Math.max(.33, innerWidth / 1150) * cena.dpr } : { ...CHEGADA, z: CHEGADA.z * Math.max(.8, Math.min(innerWidth / 1360, innerHeight / 860 * 1.12)) * cena.dpr }
  Object.assign(vista, casa())
  const N = leve ? 0 : 16; for (let i = 0; i < N; i++) { cena.espaco.assaBase(i, N); if (i % 3 === 2) await folego() }
  const preparaVoo = async () => { if (leve) return; if (!cena.manha) await cena.assaVoo(folego); if (!cena.nome) { await document.fonts.load(`400 40px "${LETRA}"`); cena.assaNome(innerWidth < innerHeight, LETRA) } }
  if (op.voar) await preparaVoo()

  let t: number | null = null, t0 = 0, foco = false, quieto = 0, antes = 0, sujo = true, ligado = true, travado = false, chegando = 0, ped = 0, media = 12, conta = 0, segue = false
  let antesDaFicha: Vista | null = null
  const pede = () => { if (ligado && !morto && !travado) ped ||= requestAnimationFrame(quadro) }
  const nav = ligaNavegacao(tela.parentElement!, tela, cena, vista, { acorda() { sujo = true; pede() }, livre: () => t === null && !travado && !morto, passar: ouv.passar, tocar: ouv.tocar })
  const px = () => vista.z / cena.dpr
  const avisa = () => ouv.quadro({
    subida: t === null ? 1 : t / DURACAO, zoom: px(),
    lugar(id) { const p = cena.pecas.find((c) => c.f.id === id)!, z = px(); return { x: innerWidth / 2 + (p.l.x - vista.x) * z, y: innerHeight / 2 + (p.l.y - vista.y) * z, base: innerHeight / 2 + (p.base + 18 - vista.y) * z, tamanho: QUADRO * p.l.e * z } },
  })
  const pinta = () => { cena.desenha(vista, t); avisa() }

  function quadro(agora: number) {
    const ms = Math.min(250, agora - antes || 16), dt = Math.min(.05, ms / 1000), seguido = segue; ped = 0; antes = agora; segue = false
    // qualidade adaptável: média móvel do intervalo entre quadros seguidos; quadro muito longo pesa mais, para a placa lenta não esperar
    if (sujo && seguido && !op.quieto) {
      media += (ms - media) * (ms > 50 ? .2 : .08); conta += ms > 50 ? 4 : 1
      if (t !== null && conta > 8 && media > 19 && cena.parte > .27) { cena.parte *= media > 45 ? .65 : .84; conta = 0; media = 14 }
      else if (conta > 25 && media > 26 && folga > .6) { folga *= media > 45 ? .67 : .82; conta = 0; media = 14; const z = cena.dpr; if (mede()) { vista.z *= cena.dpr / z; nav.reescala(cena.dpr / z) } }
      // já no mínimo e ainda aos trancos: melhor chegar logo do que subir em câmera lenta
      else if (t !== null && !chegando && conta > 40 && media > 90) { t = null; ouv.chegou() }
    }
    if (t !== null) {
      if (!t0) t0 = agora
      t = (agora - t0) / 1000
      if (chegando) t = Math.max(t, chegando + (DURACAO - chegando) * Math.min(1, (agora - t0) / 1000 - chegando))
      if (t >= DURACAO) { t = null; chegando = 0; ouv.chegou() }
      sujo = true
    }
    const mexe = nav.passo(dt) && t === null
    if (mexe) { sujo = true; quieto = 0; foco = false; cena.proxI = -1 } else if (t === null) quieto += dt
    if (leve) foco = true
    if (t === null && !foco && quieto > .10) { if (cena.proxI < 0) cena.comecaFoco(vista); if (cena.fatiaFoco(12)) foco = true; ped ||= requestAnimationFrame(quadro) }
    if (foco && cena.foco && cena.focoK < 1) { cena.focoK = Math.min(1, cena.focoK + dt * 3.2); sujo = true }
    if (cena.cadente && !op.quieto) { cena.cadente.k += dt / 1.25; if (cena.cadente.k >= 1) cena.cadente = null; sujo = true }
    if (sujo) { sujo = false; pinta() }
    segue = t !== null || mexe
    if (t !== null || mexe || !foco || (cena.foco && cena.focoK < 1) || (cena.cadente && !op.quieto)) pede(); else if (!cena.pecas.some((p) => p.alvo > 0 && p.esp < 1)) ouv.parado()
  }
  // de vez em quando, uma estrela cadente; nenhuma para quem pediu menos movimento
  const cai = () => { const d = Math.random() < .75 ? 1 : -1, g = .28 + Math.random() * .3; cena.cadente = { x: d > 0 ? .08 + Math.random() * .5 : .45 + Math.random() * .45, y: .05 + Math.random() * .4, dx: d * Math.cos(g) * .42, dy: Math.sin(g) * .42, k: 0 }; sujo = true; pede() }
  let proxima = 0
  const agenda = (ms: number) => { clearTimeout(proxima); if (!op.quieto && !leve && !morto && !matchMedia('(prefers-reduced-motion: reduce)').matches) proxima = window.setTimeout(() => { if (ligado && t === null && !document.hidden) cai(); agenda(6000 + Math.random() * 8000) }, ms) }
  agenda(DURACAO * 1000 + 2500)
  const jaPronto = () => { if (!leve) cena.focaJa(vista); foco = true; pinta(); gl.finish(); requestAnimationFrame(() => ouv.parado()) }
  addEventListener('resize', () => { if (morto) return; const z = cena.dpr; if (mede()) { vista.z *= cena.dpr / z; nav.reescala(cena.dpr / z); if (t !== null && cena.nome) cena.assaNome(innerWidth < innerHeight, LETRA) } if (t === null) nav.ajusta(); foco = false; sujo = true; pede() })

  const enquadra = (id: string, area: Area): Vista => {
    const p = cena.pecas.find((c) => c.f.id === id)!, xs = p.est.map((e) => e[0]), ys = p.est.map((e) => e[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const z = Math.min(1.9, Math.min(area.w * .72 / (x1 - x0), area.h * .80 / (y1 - y0))) * cena.dpr
    return { x: (x0 + x1) / 2 - ((area.x + area.w / 2) - innerWidth / 2) * cena.dpr / z, y: (y0 + y1) / 2 - ((area.y + area.h / 2) - innerHeight / 2) * cena.dpr / z, z }
  }

  if (morto || gl.isContextLost()) { morto = true; throw new CeuCaiu() }
  montado = true
  return {
    duracao: DURACAO, leve,
    async subir() { if (leve) { ouv.chegou(); sujo = true; pede(); return } await preparaVoo(); Object.assign(vista, casa()); nav.zera(); antesDaFicha = null; t = 0; t0 = 0; chegando = 0; foco = false; cena.focoK = 0; cena.proxI = -1; sujo = true; pede() },
    chegar(suave) { if (t === null) { ouv.chegou(); if (op.quieto) jaPronto(); else { sujo = true; pede() } return } if (suave) { if (!chegando) { chegando = Math.max(.01, t) } } else { t = null; ouv.chegou(); sujo = true; pede() } },
    congelar(s) { t = Math.max(0, s); if (leve || t >= DURACAO) { t = null; ouv.chegou(); jaPronto(); return } if (t > 4.6) cena.focaJa(vista); travado = true; pinta(); gl.finish(); requestAnimationFrame(() => ouv.parado()) },
    ir(id, area, imediato) { antesDaFicha ??= { ...vista }; nav.voarPara(enquadra(id, area), !!imediato); nav.acende(id, imediato); if (imediato && op.quieto) jaPronto(); else foco = false },
    soltar() { nav.acende(null); if (antesDaFicha) { nav.voarPara(antesDaFicha, false); antesDaFicha = null } },
    realce(id, imediato) { nav.acende(id, imediato); if (imediato && op.quieto) jaPronto() },
    ligar(sim) { if (sim === ligado) return; ligado = sim; if (sim) { if (t !== null) t0 = performance.now() - t * 1000; antes = performance.now(); sujo = true; pede() } else if (ped) { cancelAnimationFrame(ped); ped = 0 } },
    mostrar(id) { const p = cena.pecas.find((c) => c.f.id === id)!, m = 230 * p.l.e, w = cena.l / 2 / vista.z, h = cena.a / 2 / vista.z; if (Math.abs(p.l.x - vista.x) + m > w || Math.abs(p.l.y - vista.y) + m > h) nav.voarPara({ x: p.l.x, y: p.l.y, z: Math.max(vista.z, .5 * cena.dpr) }, op.quieto) },
    olhar(x, y, z) { nav.voarPara({ x, y, z: z * cena.dpr }, true); if (op.quieto) jaPronto() },
    risca(k) { cena.cadente = { x: .52, y: .10, dx: .36, dy: .16, k }; pinta(); gl.finish() },
    mover: nav.empurra, aproximar: nav.aproxima,
  }
}
