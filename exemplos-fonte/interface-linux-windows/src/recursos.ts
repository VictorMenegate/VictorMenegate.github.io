import { limitar } from './dom.ts'
import { todas } from './janelas.ts'
import { avisar, estado } from './nucleo.ts'
import { midia } from './midia.ts'

// Memória, vídeo e processador: números de brincadeira que andam de leve e sobem com as janelas abertas.

export const recursos = { memoria: 57, video: 2, processador: 23, tempo: 48, desde: Date.now() - 6_600_000 }

let pico = 0

/** Abrir programa pesa: o processador sobe e desce em alguns instantes. */
export function esforco(q = 34): void { pico = Math.max(pico, q) }

export function medirRecursos(): void {
  const alvoM = 47 + todas().length * 2.1 + (midia.tocando ? 1 : 0)
  recursos.memoria = Math.round(limitar(recursos.memoria + (alvoM - recursos.memoria) * 0.5 + (Math.random() - 0.5) * 2.4, 30, 96))
  const alvoP = 12 + todas().length * 1.2 + (midia.tocando ? 5 : 0) + pico
  recursos.processador = Math.round(limitar(recursos.processador + (alvoP - recursos.processador) * 0.6 + (Math.random() - 0.5) * 9, 3, 99))
  recursos.video = Math.round(limitar((midia.tocando ? 3 : 1) + pico * 0.2 + (Math.random() - 0.5) * 4, 0, 60))
  recursos.tempo = Math.round(44 + recursos.processador * 0.22)
  pico *= 0.35
  avisar('recursos')
}

setInterval(() => { if (!document.hidden && estado.modo === 'ligada') medirRecursos() }, 2500)
