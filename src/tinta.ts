// Manchas de aquarela em SVG para a interface (botão, amostra de cor, fita). O céu tem motor próprio em WebGL.

function sorteio(semente: number) {
  let a = semente >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const semear = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0

/** Uma pincelada larga: contorno torto, borda onde o pigmento juntou, grão e uma falha clara. */
export function pincelada(cor: string, largura: number, altura: number, semente = 1, forca = 1): string {
  const r = sorteio(semente), m = Math.min(altura * 0.16, 9), n = 4
  const linha = (y: number, d: number, inv: boolean) => Array.from({ length: n + 1 }, (_, i) => {
    const k = inv ? n - i : i
    return [m + (k / n) * (largura - 2 * m) + (r() - 0.5) * m, y + (r() - 0.5) * m * d]
  })
  const pts = [...linha(m, 1, false), [largura - m * 0.4, altura * (0.35 + r() * 0.3)], ...linha(altura - m, 1, true), [m * 0.5, altura * (0.35 + r() * 0.3)]]
  // Curva fechada passando pelo meio de cada par de pontos: a mão não faz quina.
  const meio = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`
  const d = `M${meio(pts.at(-1)!, pts[0])}` + pts.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${meio(p, pts[(i + 1) % pts.length])}`).join('') + 'Z'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">
<defs><filter id="a" x="-5%" y="-15%" width="110%" height="130%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency=".022 .05" numOctaves="4" seed="${semente % 997}" result="o"/>
<feDisplacementMap in="SourceGraphic" in2="o" scale="${(m * 1.6).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="f"/>
<feGaussianBlur in="f" stdDeviation="${(m * 0.55).toFixed(1)}" result="b"/>
<feComposite in="f" in2="b" operator="arithmetic" k2="1" k3="-.92" result="borda"/>
<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${semente % 89}" result="g"/>
<feColorMatrix in="g" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.1 0 0 0 .28" result="ga"/>
<feComposite in="f" in2="ga" operator="in" result="corpo"/>
<feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="2" seed="${semente % 53}" result="l"/>
<feColorMatrix in="l" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 .12" result="la"/>
<feComposite in="corpo" in2="la" operator="in" result="lavado"/>
<feMerge><feMergeNode in="f"/></feMerge>
<feComponentTransfer><feFuncA type="linear" slope="${(0.7 * forca).toFixed(2)}"/></feComponentTransfer>
<feMerge><feMergeNode/><feMergeNode in="lavado"/><feMergeNode in="borda"/></feMerge>
</filter></defs><path d="${d}" fill="${cor}" filter="url(#a)"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\n/g, ''))}")`
}

/** Recorte de papel rasgado à mão. `lados` diz quais bordas rasgam; as outras ficam retas. */
export function rasgo(lados: { cima?: boolean; direita?: boolean; baixo?: boolean; esquerda?: boolean }, semente: number, fundo = 5): string {
  const r = sorteio(semente), n = 70
  let anda = 0.5
  const passo = () => { anda = Math.min(1, Math.max(0, anda + (r() - 0.5) * 0.55)); return (anda * fundo + r() * 0.8).toFixed(1) }
  const p: string[] = []
  const faixa = (f: (t: number) => string) => { for (let i = 0; i <= n; i++) p.push(f(i / n)) }
  // onde dois lados rasgados se encontram, cada um começa depois do rasgo do outro: canto sem lasca solta
  const ao = (t: number, a?: boolean, b?: boolean) => `calc(${(((a ? 1 - t : 0) - (b ? t : 0)) * (fundo + 1)).toFixed(1)}px + ${(t * 100).toFixed(2)}%)`
  const { cima, direita, baixo, esquerda } = lados
  if (cima) faixa((t) => `${ao(t, esquerda, direita)} ${passo()}px`); else p.push('0 0', '100% 0')
  if (direita) faixa((t) => `calc(100% - ${passo()}px) ${ao(t, cima, baixo)}`)
  if (baixo) faixa((t) => `${ao(1 - t, esquerda, direita)} calc(100% - ${passo()}px)`); else p.push('100% 100%', '0 100%')
  if (esquerda) faixa((t) => `${passo()}px ${ao(1 - t, cima, baixo)}`)
  return `polygon(${p.join(',')})`
}
