// Ponto de encontro das ações que atravessam a interface. Quem sabe fazer preenche; quem precisa chama.
// Evita que um programa tenha de importar a barra, a lateral e assim por diante.

import type { Simbolo } from './simbolos.ts'

const nada = (): void => {}

export const acoes = {
  volume: nada as (v: number) => void,
  brilho: nada as (v: number) => void,
  visao: nada as () => void,
  lateral: nada as () => void,
  sessao: nada as () => void,
  ligar: nada as () => void,
  desligar: nada as () => void,
  bloquear: nada as () => void,
  atalhos: nada as () => void,
  notificar: nada as (n: { titulo: string; texto?: string; cor?: string; simbolo?: Simbolo }) => void,
}
