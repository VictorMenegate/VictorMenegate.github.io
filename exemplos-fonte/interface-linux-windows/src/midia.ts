import { todas } from './janelas.ts'
import { avisar, ouvir } from './nucleo.ts'

// A música é de brincadeira: anda o tempo, sem som. Como no projeto, quem toca é o navegador,
// então fechar a última janela dele deixa a barra em "Sem mídia".

export interface Faixa { titulo: string; artista: string; dur: number; cores: [string, string, string] }

export const faixas: Faixa[] = [
  { titulo: 'Maré baixa', artista: 'Duna Azul', dur: 214, cores: ['#0e3f6e', '#4795c6', '#f3e6c4'] },
  { titulo: 'Janela acesa', artista: 'Duna Azul', dur: 187, cores: ['#2a2350', '#7a5ea8', '#ffcf8a'] },
  { titulo: 'Trem das seis', artista: 'Os Vizinhos', dur: 241, cores: ['#0d3b36', '#3f9c86', '#e8f0b8'] },
  { titulo: 'Café coado', artista: 'Os Vizinhos', dur: 163, cores: ['#3d2118', '#a5603b', '#f7dcb0'] },
]

export const midia = { i: 0, tocando: true, t: 42, existe: false }

export const faixa = (): Faixa => faixas[midia.i] ?? faixas[0]!

export const minutos = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function tocar(i?: number): void {
  if (i !== undefined) { midia.i = (i + faixas.length) % faixas.length; midia.t = 0; midia.tocando = true }
  else midia.tocando = !midia.tocando
  avisar('midia')
}

export function pular(d: 1 | -1): void {
  // Voltar no meio da música recomeça a faixa, como em todo tocador.
  if (d === -1 && midia.t > 4) { midia.t = 0; avisar('midia'); return }
  const estava = midia.tocando
  tocar(midia.i + d)
  midia.tocando = estava
}

export function irPara(fracao: number): void {
  midia.t = Math.min(faixa().dur - 1, Math.max(0, fracao * faixa().dur))
  avisar('midia')
}

ouvir('janelas', () => {
  const ha = todas().some((j) => j.app === 'navegador')
  if (ha === midia.existe) return
  midia.existe = ha
  if (!ha) midia.tocando = false
  avisar('midia')
})

setInterval(() => {
  if (!midia.existe || !midia.tocando || document.hidden) return
  midia.t += 1
  if (midia.t >= faixa().dur) tocar(midia.i + 1)
  else avisar('midia')
}, 1000)

/** Capa desenhada: três cores, um sol e duas dunas. */
export function capa(f: Faixa): string {
  const [a, b, c] = f.cores
  return `radial-gradient(circle at 68% 34%, ${c} 0 13%, transparent 13.6%), radial-gradient(120% 70% at 18% 108%, ${a} 0 62%, transparent 62.6%), radial-gradient(130% 80% at 92% 118%, color-mix(in srgb, ${a} 60%, ${b}) 0 62%, transparent 62.6%), linear-gradient(${b}, color-mix(in srgb, ${b} 45%, ${c}))`
}
