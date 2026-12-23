// Conta escrita na busca ou no terminal: "12*7", "(3+4)/2", "raiz(81)". Sem eval.

export function calcular(t: string): number | null {
  const s = t.replace(/\s+/g, '').replace(/^=/, '').replace(/[×x]/gi, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.').toLowerCase()
  if (!s || !/[\d]/.test(s) || !/^[\d.+\-*/^%()a-z√]+$/.test(s)) return null
  let i = 0
  const olha = (): string => s[i] ?? ''

  function soma(): number {
    let v = produto()
    while (olha() === '+' || olha() === '-') v = s[i++] === '+' ? v + produto() : v - produto()
    return v
  }
  function produto(): number {
    let v = sinal()
    for (;;) {
      if (olha() === '*') { i++; v *= sinal() }
      else if (olha() === '/') { i++; v /= sinal() }
      else if (olha() === '(') v *= sinal()
      else return v
    }
  }
  function sinal(): number {
    if (olha() === '-') { i++; return -sinal() }
    if (olha() === '+') { i++; return sinal() }
    return potencia()
  }
  function potencia(): number {
    let v = atomo()
    while (olha() === '%') { i++; v /= 100 }
    if (olha() === '^') { i++; return v ** sinal() }
    return v
  }
  function atomo(): number {
    if (olha() === '(') {
      i++
      const v = soma()
      if (olha() !== ')') throw new Error('falta fechar')
      i++
      return v
    }
    const f = /^(raiz|sqrt|√)/.exec(s.slice(i))
    if (f) { i += f[0].length; return Math.sqrt(atomo()) }
    if (s.startsWith('pi', i)) { i += 2; return Math.PI }
    const n = /^\d*\.?\d+|^\d+\.?/.exec(s.slice(i))
    if (!n) throw new Error('número')
    i += n[0].length
    return Number(n[0])
  }
  try {
    const v = soma()
    return i === s.length && Number.isFinite(v) ? v : null
  } catch {
    return null
  }
}

/** Só é conta de verdade se tiver uma operação: "12" sozinho não pede resultado. */
export const pareceConta = (t: string): boolean => /[+\-*/^%×÷−x√]|raiz|sqrt/i.test(t.trim().slice(1)) || /^(raiz|sqrt|√)/i.test(t.trim())
