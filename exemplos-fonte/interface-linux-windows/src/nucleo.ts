// O estado da interface e os avisos de mudança. Quem mostra algo se inscreve em "ouvir".

export type Modo = 'comum' | 'ligada'

export type Assunto =
  | 'modo' | 'janelas' | 'area' | 'volume' | 'brilho' | 'rede' | 'bluetooth' | 'midia' | 'recursos'
  | 'relogio' | 'tarefas' | 'avisos' | 'ajustes' | 'tela' | 'super'

export const AREAS = 5

export const estado = {
  modo: 'comum' as Modo,
  area: 0,
  volume: 46,
  mudo: false,
  brilho: 100,
  rede: true,
  bluetooth: false,
  silencio: false,
  /** Tecla Super segurada: a barra troca os ícones das áreas por números. */
  super: false,
  // As medidas do projeto: metade do vão entre janelas, margem da tela e raio.
  folga: 4,
  margem: 5,
  raio: 18,
  h24: false,
}

export const tela = { l: innerWidth, a: innerHeight, celular: false, toque: false }

const ouvintes = new Map<Assunto, Set<() => void>>()
const pendentes = new Set<Assunto>()
let marcado = false

export function ouvir(assuntos: Assunto | Assunto[], f: () => void): void {
  for (const a of [assuntos].flat()) {
    let s = ouvintes.get(a)
    if (!s) ouvintes.set(a, (s = new Set()))
    s.add(f)
  }
}

/** Junta os avisos do mesmo instante: cada ouvinte roda uma vez, mesmo com vários assuntos. */
export function avisar(...assuntos: Assunto[]): void {
  for (const a of assuntos) pendentes.add(a)
  if (marcado) return
  marcado = true
  queueMicrotask(() => {
    marcado = false
    const rodar = new Set<() => void>()
    for (const a of pendentes) for (const f of ouvintes.get(a) ?? []) rodar.add(f)
    pendentes.clear()
    for (const f of rodar) f()
  })
}
