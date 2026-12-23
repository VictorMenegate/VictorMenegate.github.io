// As contas da divisão das janelas. Sem DOM, para dar para conferir sozinho.

export interface Ret { x: number; y: number; l: number; a: number }

/** Divisão binária: a primeira janela fica com metade, as outras repartem o resto, alternando o corte. */
export function binaria(area: Ret, n: number, vao: number, corte: 'coluna' | 'linha' = 'coluna'): Ret[] {
  if (n <= 0) return []
  if (n === 1) return [area]
  const { x, y, l, a } = area
  if (corte === 'coluna') {
    const meia = Math.round((l - vao) / 2)
    return [{ x, y, l: meia, a }, ...binaria({ x: x + meia + vao, y, l: l - meia - vao, a }, n - 1, vao, 'linha')]
  }
  const meia = Math.round((a - vao) / 2)
  return [{ x, y, l, a: meia }, ...binaria({ x, y: y + meia + vao, l, a: a - meia - vao }, n - 1, vao, 'coluna')]
}

/** Em pé, no celular: uma embaixo da outra, com mais altura para a que está em uso. */
export function pilha(area: Ret, n: number, vao: number, emUso: number): Ret[] {
  if (n <= 0) return []
  const util = area.a - vao * (n - 1)
  const igual = util / n
  const minima = Math.min(igual, 118)
  const maior = n === 1 ? util : Math.min(util - minima * (n - 1), Math.max(igual, Math.min(util * 0.56, 430)))
  const resto = n === 1 ? 0 : (util - maior) / (n - 1)
  const saida: Ret[] = []
  let y = area.y
  for (let i = 0; i < n; i++) {
    const fim = i === n - 1 ? area.y + area.a : Math.round(y + (i === emUso ? maior : resto))
    saida.push({ x: area.x, y: Math.round(y), l: area.l, a: Math.round(fim - Math.round(y)) })
    y = fim + vao
  }
  return saida
}

export type Lado = 'esq' | 'dir' | 'cima' | 'baixo'

/** Quem está encostado naquele lado; entre vários, o que divide mais borda. */
export function vizinho(rets: Ret[], de: number, lado: Lado): number {
  const r = rets[de]
  if (!r) return -1
  let melhor = -1
  let nota = Infinity
  rets.forEach((o, i) => {
    if (i === de) return
    const longe = lado === 'esq' ? r.x - (o.x + o.l) : lado === 'dir' ? o.x - (r.x + r.l) : lado === 'cima' ? r.y - (o.y + o.a) : o.y - (r.y + r.a)
    if (longe < -2) return
    const divide = lado === 'esq' || lado === 'dir'
      ? Math.min(r.y + r.a, o.y + o.a) - Math.max(r.y, o.y)
      : Math.min(r.x + r.l, o.x + o.l) - Math.max(r.x, o.x)
    if (divide <= 0) return
    const n = longe * 4 - divide
    if (n < nota) { nota = n; melhor = i }
  })
  return melhor
}
