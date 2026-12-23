import { sorteio, type GL, type Tex } from '../ceu/gl.ts'
import { TINTA } from '../ceu/ruido.ts'
import { Aguada } from './aguada.ts'

export const LETRA = 'Fondamento'
/** o nome, letra por letra, cada uma com um tico de giro, carregada de duas cores */
export function assaNome(gl: GL, emPe: boolean): Tex {
  const L = emPe ? 1000 : 1920, A = emPe ? 620 : 460, linhas = emPe ? ['Victor', 'Menegate'] : ['Victor Menegate'], cores = [TINTA.laranja, TINTA.magenta, TINTA.amarelo, TINTA.laranja, TINTA.magenta, TINTA.ftalo], r = sorteio(5)
  const med = document.createElement('canvas').getContext('2d')!, cabe = (c: number) => { med.font = `${c}px "${LETRA}"`; return Math.max(...linhas.map((s) => med.measureText(s).width)) }, corpo = Math.floor((emPe ? 262 : 290) * Math.min(1, (L - 110) / cabe(emPe ? 262 : 290))), fonte = `${corpo}px "${LETRA}"`; med.font = fonte
  const pecas: Parameters<Aguada['pinta']>[3] = []
  linhas.forEach((s, k) => {
    let x = (L - med.measureText(s).width) / 2; const base = emPe ? 235 + k * 270 : 300
    ;[...s].forEach((ch, i) => {
      const w = med.measureText(s.slice(0, i + 1)).width - med.measureText(s.slice(0, i)).width, gx = (r() - .5) * .035, dy = (r() - .5) * 9, x0 = x
      if (ch !== ' ') pecas.push({ cor: cores[pecas.length % cores.length], cor2: cores[(pecas.length + 1) % cores.length], raios: [1.7, 4.4, 13], desenha: (c) => { c.font = fonte; c.textBaseline = 'alphabetic'; c.translate(x0 + w / 2, base + dy); c.rotate(gx); c.fillText(ch, -w / 2, 0); c.lineWidth = corpo * .034; c.strokeText(ch, -w / 2, 0) } })
      x += w
    })
  })
  return new Aguada(gl).pinta(L, A, A, pecas, .35)
}
