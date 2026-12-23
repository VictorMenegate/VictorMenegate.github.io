import { projeto } from './projetos.ts'

export type Rota =
  | { tela: 'ceu' | 'indice' | 'sobre' }
  | { tela: 'projeto'; id: string }

/** Cada tela tem o endereço dela: /, /projetos/, /projetos/<id>/ e /sobre/. Null é o que não é tela daqui, como os exemplos. */
export function lerCaminho(caminho: string): Rota | null {
  const [a, id, resto] = caminho.replace(/index\.html$/, '').split('/').filter(Boolean)
  if (!a) return { tela: 'ceu' }
  if (a === 'sobre' && !id) return { tela: 'sobre' }
  if (a !== 'projetos' || resto) return null
  if (!id) return { tela: 'indice' }
  return projeto(id) ? { tela: 'projeto', id } : null
}

export function escreverRota(r: Rota): string {
  if (r.tela === 'projeto') return `/projetos/${r.id}/`
  return r.tela === 'ceu' ? '/' : r.tela === 'indice' ? '/projetos/' : '/sobre/'
}

/** Os endereços de antes tinham #, e ainda há link com eles por aí: #/indice, #/sobre e #/<id>. */
export function deAntes(hash: string): Rota | null {
  const a = /^#\/([\w-]*)/.exec(hash)?.[1]
  if (a === undefined) return null
  if (a === 'indice' || a === 'sobre') return { tela: a }
  return projeto(a) ? { tela: 'projeto', id: a } : { tela: 'ceu' }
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
