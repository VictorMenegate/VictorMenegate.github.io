import type { Cena, Peca } from './cena.ts'
import { longeMax, prende, type V3, type Vista } from './camera.ts'
import { absorve } from './gl.ts'
import { GRAU, pertoDe, RAIO, TETO, VOLTA } from './mapa.ts'
import { TINTA } from './ruido.ts'
import { amacia, voar } from './voo.ts'

type Avisos = { acorda(): void; livre(): boolean; passar(id: string | null): void; tocar(id: string | null): void; segurar(id: string): void; girou(): void }

/** Girar o céu com inércia, roda e pinça no ponteiro, voo até um planeta, rastro de água. */
export function ligaNavegacao(palco: HTMLElement, tela: HTMLCanvasElement, cena: Cena, v: Vista, avisos: Avisos) {
  const dedos = new Map<number, { x: number; y: number }>(), { acorda, livre } = avisos
  let vx = 0, vy = 0, zAlvo = v.z, ax = 0, ay = 0, ultimo = 0, sobre: Peca | null = null, abre = 0, segura = 0, segurou = false, mexido = false
  let voo: ReturnType<typeof voar> | null = null, vk = 0, rx = 0, ry = 0, cor = 0, dx0 = 0, dy0 = 0, andou = false
  /** o ponto do céu que está preso ao dedo, ou ao meio dos dois dedos */
  let preso: V3 = [0, 0, 1]
  const zMin = () => longeMax(cena.l, cena.a), zMax = () => 2.2 * cena.dpr, olho = (w: Vista) => cena.camera(w)
  const px = (e: PointerEvent | WheelEvent) => ({ x: e.clientX * cena.dpr, y: e.clientY * cena.dpr })
  const agarra = (x: number, y: number) => { preso = olho(v).toca(x, y) }
  const leva = (x: number, y: number) => { if (!prende(v, preso, x, y, olho)) agarra(x, y) }
  /** gira tantos px, medidos no meio da tela; perto dos polos a longitude rende mais */
  const gira = (dx: number, dy: number) => { v.x += dx / v.z / Math.max(.45, Math.cos(v.y / RAIO)); const y = v.y + dy / v.z; v.y = Math.max(-TETO, Math.min(TETO, y)); return v.y === y }

  const acende = (p: Peca | null) => {
    if (p === sobre) return
    if (sobre) sobre.alvo = 0
    sobre = p
    if (p) p.alvo = 1
    acorda()
  }
  const TINTAS = [TINTA.magenta, TINTA.petroleo, TINTA.ouro, TINTA.cobalto, TINTA.violeta, TINTA.ferrugem]
  /** clicar no vazio pinga uma gota; o ponteiro solto deixa um rastro de água que seca */
  const pinga = (x: number, y: number, grande: boolean) => {
    const c = olho(v), em = c.toca(x, y), o = c.projeta(em), u = o.d * RAIO / o.k * cena.dpr, tinta = absorve(TINTAS[cor++ % TINTAS.length])
    cena.pingos.push(grande ? { em, r: (70 + 60 * Math.random()) * u, cor: tinta, agua: .74, dura: 9, t: 0, sem: Math.random() } : { em, r: (13 + 15 * Math.random()) * u, cor: [tinta[0] * .22, tinta[1] * .22, tinta[2] * .22], agua: .13, dura: 2.2, t: 0, sem: Math.random() })
    if (cena.pingos.length > 60) cena.pingos.shift()
    acorda()
  }
  /** o planeta debaixo do ponteiro; o nome, embaixo dele, também vale */
  const mira = (e: PointerEvent): Peca | null => {
    const s = px(e), dedo = e.pointerType !== 'mouse', folga = (dedo ? 16 : 6) * cena.dpr; let melhor: Peca | null = null, dm = Infinity
    for (const p of cena.pecas) {
      const o = cena.ondeFica(p, v); if (o.z < 0) continue
      const dx = Math.abs(s.x - o.x), dy = s.y - o.y, d = Math.hypot(dx, dy), nome = dedo && dy > 0 && dy < o.r * 1.1 + 44 * cena.dpr && dx < 74 * cena.dpr
      if ((d < o.r * 1.06 + folga || nome) && d < dm) { dm = d; melhor = p }
    }
    if (melhor !== sobre && !dedo) avisos.passar(melhor?.id ?? null)
    acende(melhor); return melhor
  }

  // paralaxe do ponteiro: só com mouse solto, e não para quem pediu menos movimento
  let parX = 0, parY = 0
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || dedos.size || !livre()) return; parX = e.clientX / innerWidth * 2 - 1; parY = e.clientY / innerHeight * 2 - 1; acorda() }, { passive: true })

  tela.addEventListener('pointerdown', (e) => {
    if (!livre() || e.button > 0) return
    tela.setPointerCapture(e.pointerId); const s = px(e); dedos.set(e.pointerId, s); dx0 = s.x; dy0 = s.y; andou = false; vx = vy = 0; voo = null; zAlvo = v.z; rolaX = rolaY = rolaG = 0; ultimo = performance.now()
    clearTimeout(segura); segurou = false
    // no toque, segurar mostra a prévia; tocar abre
    if (e.pointerType !== 'mouse') { const alvo = mira(e); if (alvo) segura = window.setTimeout(() => { if (!andou && dedos.size === 1) { segurou = true; avisos.segurar(alvo.id) } }, 360) }
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; abre = Math.hypot(a.x - b.x, a.y - b.y); andou = true; agarra((a.x + b.x) / 2, (a.y + b.y) / 2) }
  })
  tela.addEventListener('pointermove', (e) => {
    if (!livre()) return
    const d = dedos.get(e.pointerId)
    if (!d) { mira(e); const s = px(e); if (e.pointerType === 'mouse' && !sobre && Math.hypot(s.x - rx, s.y - ry) > 26 * cena.dpr) { rx = s.x; ry = s.y; pinga(s.x, s.y, false) } return }
    const p = px(e), dx = p.x - d.x, dy = p.y - d.y; d.x = p.x; d.y = p.y
    if (!andou && Math.hypot(p.x - dx0, p.y - dy0) > 6 * cena.dpr) { andou = true; clearTimeout(segura); tela.classList.add('arrasta'); avisos.passar(null); acende(null); agarra(p.x - dx, p.y - dy); avisos.girou() }
    if (!andou) return
    if (dedos.size === 1) { leva(p.x, p.y); const agora = performance.now(), dt = Math.max(4, agora - ultimo) / 1000; ultimo = agora; vx = vx * .6 - dx / dt * .4; vy = vy * .6 - dy / dt * .4 }
    else { const [a, b] = [...dedos.values()], k = Math.hypot(a.x - b.x, a.y - b.y); v.z = zAlvo = Math.max(zMin(), Math.min(zMax(), v.z * k / (abre || k))); abre = k; leva((a.x + b.x) / 2, (a.y + b.y) / 2) }
    mexido = true; acorda()
  })
  const solta = (e: PointerEvent) => {
    const s = px(e), um = dedos.size === 1; if (!dedos.delete(e.pointerId)) return
    if (performance.now() - ultimo > 90) vx = vy = 0
    clearTimeout(segura); if (!dedos.size) tela.classList.remove('arrasta')
    if (dedos.size === 1) { const [r] = dedos.values(); agarra(r.x, r.y); vx = vy = 0 } // da pinça para um dedo só: ele segue de onde está
    if (segurou) { segurou = false; return }
    if (e.type === 'pointerup' && um && !andou) { if (sobre) avisos.tocar(sobre.id); else { pinga(s.x, s.y, true); avisos.tocar(null) } }
    acorda()
  }
  tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta)
  tela.addEventListener('contextmenu', (e) => { if (matchMedia('(hover: none)').matches) e.preventDefault() })
  // no toque, tirar o dedo também dispara isto, e a prévia precisa ficar
  tela.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && sobre && !dedos.size) { avisos.passar(null); acende(null) } })

  // A roda do mouse dá a volta no céu, subindo e descendo em onda: em duas voltas passa por todos os planetas. O trackpad gira para os dois lados. Com Ctrl, ou a pinça no trackpad, aproxima.
  let rolaX = 0, rolaY = 0, rolaG = 0, onda = 0, trackpad = 0
  palco.addEventListener('wheel', (e) => {
    e.preventDefault(); if (!livre()) return
    const p = px(e), k = e.deltaMode === 1 ? 18 : 1, dentes = (e as unknown as { wheelDeltaY?: number }).wheelDeltaY ?? 0; voo = null
    if (e.ctrlKey) { aproxima(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * k)) * .0075), p.x, p.y); acorda(); return }
    if (e.deltaX || e.deltaMode === 0 && dentes % 120) trackpad = e.timeStamp
    zAlvo = v.z; avisos.girou()
    if (trackpad && e.timeStamp - trackpad < 500) { rolaX += e.deltaX * k * 1.4 * cena.dpr; rolaY += e.deltaY * k * 1.4 * cena.dpr } else { if (!rolaG) onda = Math.asin(Math.max(-1, Math.min(1, -v.y / ALTO))) * (Math.cos(onda) < 0 ? -1 : 1) + (Math.cos(onda) < 0 ? Math.PI : 0); rolaG += e.deltaY * k * 1.7 * cena.dpr }
    acorda()
  }, { passive: false })
  /** até onde a onda da roda sobe e desce */
  const ALTO = 25 * GRAU

  function aproxima(f: number, x: number, y: number) { voo = null; if (Math.abs(zAlvo / v.z - 1) < .0008) zAlvo = v.z; zAlvo = Math.max(zMin(), Math.min(zMax(), zAlvo * f)); ax = x; ay = y }
  /** aproxima sem soltar o que está debaixo do ponteiro */
  function aplica(z: number) { agarra(ax, ay); v.z = z; prende(v, preso, ax, ay, olho) }

  return {
    acende: (id: string | null, ja = false) => { const p = cena.pecas.find((c) => c.id === id) ?? null; acende(p); if (p && ja) p.aceso = 1 },
    /** devolve quantos segundos leva */
    voarPara(para: Vista, ja: boolean): number { vx = vy = rolaX = rolaY = rolaG = 0; para = { ...para, x: pertoDe(para.x, v.x) }; if (ja) { Object.assign(v, para); zAlvo = v.z; voo = null } else { voo = voar(v, para, cena.a); vk = 0; zAlvo = para.z } acorda(); return voo?.dura ?? 0 },
    empurra(dx: number, dy: number) { voo = null; vx -= dx * cena.dpr * 3.1; vy -= dy * cena.dpr * 3.1; avisos.girou(); acorda() },
    aproxima: (f: number) => { aproxima(f, cena.l / 2, cena.a / 2); acorda() },
    /** a janela mudou de tamanho: de longe ainda cabe o mesmo tanto de céu */
    ajusta() { if (voo) return; v.z = zAlvo = Math.max(zMin(), v.z) },
    reescala(k: number) { zAlvo *= k; vx *= k; vy *= k; if (voo) { const em = voo.em; voo = { ...voo, em: (q) => { const r = em(q); return { ...r, z: r.z * k } } } } },
    zera() { zAlvo = v.z; voo = null; vx = vy = rolaX = rolaY = rolaG = 0; acende(null); cena.pingos = [] },
    /** avança um quadro; devolve se a vista ainda se mexe */
    passo(dt: number): boolean {
      let m = mexido; mexido = false
      if (voo) { vk = Math.min(1, vk + dt / voo.dura); Object.assign(v, voo.em(amacia(vk))); if (vk >= 1) voo = null; m = true }
      else {
        if (!dedos.size && (Math.abs(vx) > 6 || Math.abs(vy) > 6)) { if (!gira(vx * dt, vy * dt)) vy = 0; const k = Math.exp(-dt * 3.1); vx *= k; vy *= k; m = true }
        if (Math.abs(zAlvo / v.z - 1) > .0008 && !dedos.size) { aplica(v.z * Math.pow(zAlvo / v.z, 1 - Math.exp(-dt * 11))); m = true }
        if (Math.abs(rolaX) + Math.abs(rolaY) + Math.abs(rolaG) > .4) {
          const f = 1 - Math.exp(-dt * 9), g = rolaG * f; gira(rolaX * f, rolaY * f)
          if (rolaG) { gira(g, 0); onda += 1.5 * g / v.z / RAIO; v.y += (-ALTO * Math.sin(onda) - v.y) * (1 - Math.exp(-Math.abs(g) / v.z / RAIO * 2.4)) }
          rolaX *= 1 - f; rolaY *= 1 - f; rolaG *= 1 - f; m = true
        } else rolaX = rolaY = rolaG = 0
        if (Math.abs(v.x) > VOLTA / 2 && !dedos.size) v.x -= VOLTA * Math.sign(v.x)
      }
      let tinta = false
      const p = cena.par, k = 1 - Math.exp(-dt * 4.5), fx = parX - p.x, fy = parY - p.y
      if (Math.abs(fx) + Math.abs(fy) > .004) { p.x += fx * k; p.y += fy * k; tinta = true }
      for (const p of cena.pecas) {
        if (p.aceso !== p.alvo) { p.aceso += (p.alvo - p.aceso) * (1 - Math.exp(-dt * (p.alvo ? 9 : 5))); if (Math.abs(p.aceso - p.alvo) < .004) p.aceso = p.alvo; tinta = true }
        p.gira += p.veloz * dt * (1 + 1.6 * p.aceso)
      }
      if (cena.pingos.length) { for (const g of cena.pingos) g.t += dt; cena.pingos = cena.pingos.filter((g) => g.t < g.dura); tinta = true }
      if (tinta) acorda()
      return m
    },
  }
}
