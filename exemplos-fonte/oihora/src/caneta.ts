/** O traço da caneta marca-texto, desenhado do tamanho exato do bloco. Bloco alto leva mais de uma passada, como na mão. */
function acasoDe(texto: string) {
  let s = 2166136261
  for (const c of texto) s = Math.imul(s ^ c.charCodeAt(0), 16777619)
  return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296 }
}
const f = (n: number) => n.toFixed(1)

export function traco(l: number, a: number, semente: string, ponta = 27): string {
  if (l < 8 || a < 3) return ''
  const r = acasoDe(semente), passadas = Math.max(1, Math.round(a / ponta)), passo = a / passadas
  let svg = ''
  for (let k = 0; k < passadas; k++) {
    const cima = Math.max(0, k * passo - (k ? 2.2 : 0)), baixo = Math.min(a, (k + 1) * passo + (k < passadas - 1 ? 1 : 0))
    const caida = (r() - 0.5) * 2.2, esq = r() * 2.5, dir = l - r() * 5
    // A ponta chanfrada solta a tinta em fiapos onde o traço termina.
    const fios = Math.max(3, Math.round((baixo - cima) / 5)), alturaDoFio = (baixo - cima) / fios
    let d = `M${f(esq + 2)} ${f(cima + Math.max(0, -caida))}Q${f(l / 2)} ${f(cima + (r() - 0.3) * 1.4)} ${f(dir)} ${f(cima + Math.max(0, caida))}`
    for (let i = 0; i < fios; i++) {
      const y = cima + i * alturaDoFio, recuo = r() * r() * 9
      d += `L${f(dir - recuo)} ${f(y + alturaDoFio * 0.35)}L${f(dir - r() * 2.5)} ${f(Math.min(baixo, y + alturaDoFio))}`
    }
    d += `Q${f(l / 2)} ${f(baixo + (r() - 0.7) * 1.4)} ${f(esq + r() * 2)} ${f(baixo - r())}Q${f(esq - 1.5)} ${f((cima + baixo) / 2)} ${f(esq + 2)} ${f(cima + Math.max(0, -caida))}Z`
    let riscas = ''
    for (let i = 0; i < 3; i++) {
      const y = cima + 2 + r() * (baixo - cima - 4), x = r() * l * 0.4
      riscas += `M${f(x)} ${f(y)}L${f(Math.min(l - 12, x + l * (0.3 + r() * 0.5)))} ${f(y + caida * 0.4)}`
    }
    svg += `<g class="passada" style="--k:${k}"><path d="${d}"/><path class="risca" d="${riscas}"/></g>`
  }
  return `<svg class="traco" width="${f(l)}" height="${f(a)}" viewBox="0 0 ${f(l)} ${f(a)}" aria-hidden="true">${svg}</svg>`
}

/** Um círculo de caneta em volta de uma palavra: não fecha certinho. */
export const circulo = '<svg class="circulo" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M58 4C28 1 4 9 4 21c0 11 22 16 47 15 27-1 45-8 45-18C96 7 72 2 40 5"/></svg>'
