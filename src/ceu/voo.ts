import type { Vista } from './camera.ts'

/** Voo suave entre duas vistas (van Wijk e Nuij, 2003): afasta, anda e aproxima numa curva só. Devolve a duração em segundos e a vista em k de 0 a 1. */
export function voar(de: Vista, para: Vista, tela: number): { dura: number; em(k: number): Vista } {
  de = { ...de }; para = { ...para } // a vista de partida anda junto com o voo; a conta precisa da original
  const ro = 1.25, w0 = tela / de.z, w1 = tela / para.z, dx = para.x - de.x, dy = para.y - de.y, u1 = Math.hypot(dx, dy)
  if (u1 < 1e-3 * w0) {
    const S = Math.abs(Math.log(w1 / w0)) / ro
    return { dura: Math.min(1.2, .28 + S * .45), em: (k) => ({ x: de.x + dx * k, y: de.y + dy * k, z: tela / (w0 * (w1 / w0) ** k) }) }
  }
  const b = (i: 0 | 1) => { const w = i ? w1 : w0; return (w1 * w1 - w0 * w0 + (i ? -1 : 1) * ro ** 4 * u1 * u1) / (2 * w * ro * ro * u1) }
  const r = (i: 0 | 1) => { const q = b(i); return Math.log(Math.sqrt(q * q + 1) - q) }
  const r0 = r(0), S = (r(1) - r0) / ro
  return {
    dura: Math.min(1.7, .45 + S * .42),
    em(k) {
      const s = k * S, ch = Math.cosh(r0), u = w0 / (ro * ro) * (ch * Math.tanh(ro * s + r0) - Math.sinh(r0)) / u1
      return k >= 1 ? { ...para } : { x: de.x + dx * u, y: de.y + dy * u, z: tela * Math.cosh(ro * s + r0) / (w0 * ch) }
    },
  }
}
export const amacia = (k: number) => k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2
