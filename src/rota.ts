import { projeto } from './projetos.ts'

export type Rota =
  | { tela: 'ceu' | 'indice' | 'sobre' }
  | { tela: 'ficha' | 'exemplo'; id: string }

export function lerRota(hash: string): Rota {
  const [a, b] = hash.replace(/^#\/?/, '').split('/')
  if (a === 'indice' || a === 'sobre') return { tela: a }
  if (a && projeto(a)) return { tela: b === 'exemplo' ? 'exemplo' : 'ficha', id: a }
  return { tela: 'ceu' }
}

export function escreverRota(r: Rota): string {
  if (r.tela === 'ceu') return '#/'
  if (r.tela === 'ficha') return `#/${r.id}`
  if (r.tela === 'exemplo') return `#/${r.id}/exemplo`
  return `#/${r.tela}`
}

/** Ganchos de teste: ?projeto=<id>, ?exemplo=<id> e ?indice viram a rota de abertura. */
export function rotaDaBusca(busca: string): Rota | null {
  const q = new URLSearchParams(busca)
  const ex = q.get('exemplo'), pr = q.get('projeto')
  if (ex && projeto(ex)) return { tela: 'exemplo', id: ex }
  if (pr && projeto(pr)) return { tela: 'ficha', id: pr }
  if (q.has('indice')) return { tela: 'indice' }
  if (q.has('sobre-mim')) return { tela: 'sobre' }
  return null
}
