// O diff da trilha: só as linhas que mudaram, com contexto, e a palavra trocada marcada dentro da linha.
export type LinhaDoDiff =
  | { tipo: 'igual' | 'entra' | 'sai'; texto: string; trecho?: [number, number] }
  | { tipo: 'pulo'; n: number }

const linhas = (t: string) => (t === '' ? [] : t.replace(/\n$/, '').split('\n'))

export function diff(de: string, para: string, contexto = 2): LinhaDoDiff[] {
  const a = linhas(de), b = linhas(para)
  const tab = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) tab[i]![j] = a[i] === b[j] ? tab[i + 1]![j + 1]! + 1 : Math.max(tab[i + 1]![j]!, tab[i]![j + 1]!)
  const tudo: Exclude<LinhaDoDiff, { tipo: 'pulo' }>[] = []
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { tudo.push({ tipo: 'igual', texto: a[i]! }); i++; j++ }
    else if (i < a.length && (j >= b.length || tab[i + 1]![j]! >= tab[i]![j + 1]!)) tudo.push({ tipo: 'sai', texto: a[i++]! })
    else tudo.push({ tipo: 'entra', texto: b[j++]! })
  }
  // Uma linha trocada por outra parecida: marca só o miolo que mudou.
  tudo.forEach((l, k) => {
    const n = tudo[k + 1]
    if (l.tipo !== 'sai' || n?.tipo !== 'entra' || tudo[k - 1]?.tipo === 'sai' || tudo[k + 2]?.tipo === 'entra') return
    let c = 0, f = 0
    const menor = Math.min(l.texto.length, n.texto.length)
    while (c < menor && l.texto[c] === n.texto[c]) c++
    while (f < menor - c && l.texto.at(-1 - f) === n.texto.at(-1 - f)) f++
    if (l.texto.slice(0, c).trim().length + f < menor * 0.3) return
    l.trecho = [c, l.texto.length - f]
    n.trecho = [c, n.texto.length - f]
  })
  const perto = tudo.map((_, k) => tudo.slice(Math.max(0, k - contexto), k + contexto + 1).some((l) => l.tipo !== 'igual'))
  const saida: LinhaDoDiff[] = []
  for (let k = 0; k < tudo.length; k++) {
    if (perto[k]) { saida.push(tudo[k]!); continue }
    let n = 0
    while (k + n < tudo.length && !perto[k + n]) n++
    saida.push({ tipo: 'pulo', n })
    k += n - 1
  }
  return saida
}

export const contar = (d: LinhaDoDiff[]) => ({ entram: d.filter((l) => l.tipo === 'entra').length, saem: d.filter((l) => l.tipo === 'sai').length })
