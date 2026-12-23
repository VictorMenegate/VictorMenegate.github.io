import type { Cena, Peca, Vista } from './cena.ts'
import { absorve } from './gl.ts'
import { MUNDO } from './mapa.ts'
import { TINTA } from './ruido.ts'
import { amacia, voar } from './voo.ts'

/** distância de um ponto do mundo à linha mais próxima da constelação */
export function distancia(p: Peca, x: number, y: number): number {
  let d = Infinity
  for (const [a, b] of p.f.linhas) { const [ax, ay] = p.est[a], [bx, by] = p.est[b], dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * k, y - ay - dy * k)) }
  return d
}

type Avisos = { acorda(): void; livre(): boolean; passar(id: string | null): void; tocar(id: string | null): void }

/** Arrastar com inércia, roda e pinça no ponteiro, voo até uma constelação, rastro de água. */
export function ligaNavegacao(palco: HTMLElement, tela: HTMLCanvasElement, cena: Cena, v: Vista, avisos: Avisos) {
  const dedos = new Map<number, { x: number; y: number }>(), { acorda, livre } = avisos
  let vx = 0, vy = 0, zAlvo = v.z, ax = 0, ay = 0, ultimo = 0, sobre: Peca | null = null, abre = 0, mexido = false
  let voo: ReturnType<typeof voar> | null = null, vk = 0, rx = 0, ry = 0, cor = 0, dx0 = 0, dy0 = 0, andou = false
  const zMin = () => Math.max(cena.l / (MUNDO.l - 460), cena.a / (MUNDO.a - 420)), zMax = () => 2.2 * cena.dpr
  const px = (e: PointerEvent | WheelEvent) => ({ x: e.clientX * cena.dpr, y: e.clientY * cena.dpr })
  const mundo = (x: number, y: number) => ({ x: v.x + (x - cena.l / 2) / v.z, y: v.y + (y - cena.a / 2) / v.z })
  const limita = () => { const mx = Math.max(0, MUNDO.l / 2 - 230 - cena.l / 2 / v.z), my = Math.max(0, MUNDO.a / 2 - 210 - cena.a / 2 / v.z); const x = Math.max(-mx, Math.min(mx, v.x)), y = Math.max(-my, Math.min(my, v.y)); if (x !== v.x) vx = 0; if (y !== v.y) vy = 0; v.x = x; v.y = y }

  const acende = (p: Peca | null, x = .5, y = .5) => {
    if (p === sobre) return
    if (sobre) sobre.alvo = 0
    sobre = p
    if (p) { if (p.forca < .08) { p.esp = 0; p.cx = x; p.cy = y } p.alvo = 1 }
    acorda()
  }
  const TINTAS = [TINTA.magenta, TINTA.petroleo, TINTA.ouro, TINTA.cobalto, TINTA.violeta, TINTA.ferrugem]
  /** clicar no vazio pinga uma gota; o ponteiro solto deixa um rastro de água que seca */
  const pinga = (x: number, y: number, grande: boolean) => {
    const w = mundo(x, y), c = absorve(TINTAS[cor++ % TINTAS.length])
    cena.pingos.push(grande ? { ...w, r: (70 + 60 * Math.random()) * cena.dpr / v.z, cor: c, agua: .74, dura: 9, t: 0, sem: Math.random() } : { ...w, r: (13 + 15 * Math.random()) * cena.dpr / v.z, cor: [c[0] * .22, c[1] * .22, c[2] * .22], agua: .13, dura: 2.2, t: 0, sem: Math.random() })
    if (cena.pingos.length > 60) cena.pingos.shift()
    acorda()
  }
  const mira = (e: PointerEvent): Peca | null => {
    const s = px(e), w = mundo(s.x, s.y); let melhor: Peca | null = null, dm = Math.max(40, 20 * cena.dpr / v.z)
    for (const p of cena.pecas) { if (Math.abs(p.l.x - w.x) > 330 * p.l.e || Math.abs(p.l.y - w.y) > 330 * p.l.e) continue; const d = distancia(p, w.x, w.y); if (d < dm) { dm = d; melhor = p } }
    const m = melhor && 580 * melhor.l.e
    if (melhor !== sobre) avisos.passar(melhor?.f.id ?? null)
    acende(melhor, melhor && m ? (w.x - melhor.l.x) / m + .5 : .5, melhor && m ? (w.y - melhor.l.y) / m + .5 : .5)
    return melhor
  }

  // paralaxe do ponteiro: só com mouse, e não para quem pediu menos movimento
  let parX = 0, parY = 0
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !livre()) return; parX = e.clientX / innerWidth * 2 - 1; parY = e.clientY / innerHeight * 2 - 1; acorda() }, { passive: true })

  tela.addEventListener('pointerdown', (e) => {
    if (!livre() || e.button > 0) return
    tela.setPointerCapture(e.pointerId); const s = px(e); dedos.set(e.pointerId, s); dx0 = s.x; dy0 = s.y; andou = false; vx = vy = 0; voo = null; zAlvo = v.z; ultimo = performance.now()
    if (e.pointerType !== 'mouse') mira(e)
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; abre = Math.hypot(a.x - b.x, a.y - b.y); andou = true }
  })
  tela.addEventListener('pointermove', (e) => {
    if (!livre()) return
    const d = dedos.get(e.pointerId)
    if (!d) { mira(e); const s = px(e); if (e.pointerType === 'mouse' && !sobre && Math.hypot(s.x - rx, s.y - ry) > 26 * cena.dpr) { rx = s.x; ry = s.y; pinga(s.x, s.y, false) } return }
    const p = px(e), dx = p.x - d.x, dy = p.y - d.y; d.x = p.x; d.y = p.y
    if (!andou && Math.hypot(p.x - dx0, p.y - dy0) > 6 * cena.dpr) { andou = true; tela.classList.add('arrasta'); if (sobre) avisos.passar(null); acende(null) }
    if (dedos.size === 1) { if (!andou) return; v.x -= dx / v.z; v.y -= dy / v.z; const agora = performance.now(), dt = Math.max(4, agora - ultimo) / 1000; ultimo = agora; vx = vx * .6 - dx / dt * .4; vy = vy * .6 - dy / dt * .4 }
    else { const [a, b] = [...dedos.values()], k = Math.hypot(a.x - b.x, a.y - b.y); aproxima(k / (abre || k), (a.x + b.x) / 2, (a.y + b.y) / 2, true); abre = k; v.x -= dx / 2 / v.z; v.y -= dy / 2 / v.z }
    limita(); mexido = true; acorda()
  })
  const solta = (e: PointerEvent) => {
    const s = px(e), um = dedos.size === 1; if (!dedos.delete(e.pointerId)) return
    if (performance.now() - ultimo > 90) vx = vy = 0
    if (!dedos.size) tela.classList.remove('arrasta')
    if (e.type === 'pointerup' && um && !andou) { if (sobre) avisos.tocar(sobre.f.id); else { pinga(s.x, s.y, true); avisos.tocar(null) } }
    acorda()
  }
  tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta)
  tela.addEventListener('pointerleave', () => { if (sobre && !dedos.size) { avisos.passar(null); acende(null) } })
  palco.addEventListener('wheel', (e) => { e.preventDefault(); if (!livre()) return; const p = px(e), k = e.deltaMode === 1 ? 18 : 1; voo = null; aproxima(Math.exp(-Math.max(-90, Math.min(90, e.deltaY * k)) * .0022), p.x, p.y, false); acorda() }, { passive: false })

  function aproxima(f: number, x: number, y: number, ja: boolean) { if (voo) voo = null; if (Math.abs(zAlvo / v.z - 1) < .0008) zAlvo = v.z; zAlvo = Math.max(zMin(), Math.min(zMax(), (ja ? v.z : zAlvo) * f)); ax = x; ay = y; if (ja) aplica(zAlvo) }
  function aplica(z: number) { const w = mundo(ax, ay); v.z = z; v.x = w.x - (ax - cena.l / 2) / z; v.y = w.y - (ay - cena.a / 2) / z; limita() }

  return {
    acende: (id: string | null, ja = false) => { const p = cena.pecas.find((c) => c.f.id === id) ?? null; acende(p); if (p && ja) { p.esp = p.forca = 1 } },
    voarPara(para: Vista, ja: boolean) { vx = vy = 0; if (ja) { Object.assign(v, para); zAlvo = v.z; voo = null } else { voo = voar(v, para, cena.a); vk = 0; zAlvo = para.z } acorda() },
    empurra(dx: number, dy: number) { voo = null; vx -= dx * cena.dpr * 3.1; vy -= dy * cena.dpr * 3.1; acorda() },
    aproxima: (f: number) => { aproxima(f, cena.l / 2, cena.a / 2, false); acorda() },
    /** a janela mudou de tamanho: a vista não pode passar da beira da pintura */
    ajusta() { if (voo) return; v.z = zAlvo = Math.max(zMin(), v.z); limita() },
    reescala(k: number) { zAlvo *= k; vx *= k; vy *= k; if (voo) { v.z = zAlvo; voo = null } },
    zera() { zAlvo = v.z; voo = null; vx = vy = 0; acende(null); cena.pingos = [] },
    /** avança um quadro; devolve se a vista ainda se mexe */
    passo(dt: number): boolean {
      let m = mexido; mexido = false
      if (voo) { vk = Math.min(1, vk + dt / voo.dura); Object.assign(v, voo.em(amacia(vk))); if (vk >= 1) voo = null; m = true }
      else {
        if (!dedos.size && (Math.abs(vx) > 6 || Math.abs(vy) > 6)) { v.x += vx * dt / v.z; v.y += vy * dt / v.z; const k = Math.exp(-dt * 3.1); vx *= k; vy *= k; limita(); m = true }
        if (Math.abs(zAlvo / v.z - 1) > .0008 && !dedos.size) { aplica(v.z * Math.pow(zAlvo / v.z, 1 - Math.exp(-dt * 11))); m = true }
      }
      let tinta = false
      const p = cena.par, k = 1 - Math.exp(-dt * 4.5), fx = parX - p.x, fy = parY - p.y
      if (Math.abs(fx) + Math.abs(fy) > .004) { p.x += fx * k; p.y += fy * k; tinta = true }
      for (const p of cena.pecas) {
        if (p.alvo > 0 && (p.esp < 1 || p.forca < 1)) { p.esp = Math.min(1, p.esp + dt / .95 * (1.25 - .7 * p.esp)); p.forca = Math.min(1, p.forca + dt * 6); tinta = true }
        else if (p.alvo === 0 && p.forca > 0) { p.forca = Math.max(0, p.forca - dt / .7); if (p.forca === 0) p.esp = 0; tinta = true }
      }
      if (cena.pingos.length) { for (const g of cena.pingos) g.t += dt; cena.pingos = cena.pingos.filter((g) => g.t < g.dura); tinta = true }
      if (tinta) acorda()
      return m
    },
  }
}
