import { projeto } from './projetos.ts'

export type Rota =
  | { tela: 'ceu' | 'indice' | 'sobre' }
  | { tela: 'projeto'; id: string }

export function lerRota(hash: string): Rota {
  const [a] = hash.replace(/^#\/?/, '').split('/')
  if (a === 'indice' || a === 'sobre') return { tela: a }
  if (a && projeto(a)) return { tela: 'projeto', id: a }
  return { tela: 'ceu' }
}

export function escreverRota(r: Rota): string {
  if (r.tela === 'ceu') return '#/'
  if (r.tela === 'projeto') return `#/${r.id}`
  return `#/${r.tela}`
}

/** Ganchos de teste: ?projeto=<id> e ?indice viram a rota de abertura. */
export function rotaDaBusca(busca: string): Rota | null {
  const q = new URLSearchParams(busca)
  const pr = q.get('projeto')
  if (pr && projeto(pr)) return { tela: 'projeto', id: pr }
  if (q.has('indice')) return { tela: 'indice' }
  if (q.has('sobre-mim')) return { tela: 'sobre' }
  return null
}
