// O que o agente faz com os arquivos de uma pasta: ler, procurar, mudar e o que cada comando imprime.
import { contar, diff } from './diff.ts'
import { type Pasta } from './estado.ts'
import type { Arquivos, Recurso } from './projetos.ts'

const literal = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** Palavra inteira, sem mexer em nome de arquivo nem no módulo de um import. */
const palavra = (t: string) => new RegExp(`(?<![\\p{L}\\p{N}_]|from )${literal(t)}(?![\\p{L}\\p{N}_]|\\.(?:js|ts|py|css|json|html|md|test)\\b)`, 'gu')
export const temPalavra = (t: string, x: string) => palavra(x).test(t)
const trocarTudo = (t: string, de: string, para: string) => t.replace(palavra(de), () => para)
/** Desfaz as trocas de nome para casar com as âncoras do roteiro. */
const original = (p: Pasta, t: string) => p.trocas.reduceRight((x, [de, para]) => trocarTudo(x, para, de), t)
const trocado = (p: Pasta, t: string) => p.trocas.reduce((x, [de, para]) => trocarTudo(x, de, para), t)

export const feito = (p: Pasta, r: Recurso) => r.feito(Object.fromEntries(Object.entries(p.arquivos).map(([n, t]) => [n, original(p, t)])))
export const falta = (p: Pasta) => p.projeto.recursos.filter((r) => !feito(p, r))

/** O texto novo de cada arquivo que o recurso muda, na ordem. */
export function mudancasDe(p: Pasta, r: Recurso): { arquivo: string; texto: string }[] {
  const saida = new Map<string, string>()
  for (const m of r.mudancas) saida.set(m.arquivo, trocado(p, m.aplicar(original(p, saida.get(m.arquivo) ?? p.arquivos[m.arquivo] ?? ''))))
  return [...saida].map(([arquivo, texto]) => ({ arquivo, texto })).filter(({ arquivo, texto }) => texto !== p.arquivos[arquivo])
}

export function gravar(p: Pasta, arquivo: string, texto: string) {
  anotarPasso(p)
  p.arquivos[arquivo] = texto
}
export const anotarPasso = (p: Pasta) => { p.passos.push({ arquivos: { ...p.arquivos }, trocas: [...p.trocas], lote: p.lote }) }
/** Um arquivo do projeto que a pessoa mandou apagar: sem ele nem os testes rodam. */
export const sumiu = (p: Pasta) => Object.keys(p.projeto.arquivos).find((a) => /\.(js|ts|py|html|css|json)$/.test(a) && !(a in p.arquivos)) ?? semImport(p)
/** Um arquivo que outro importa e que não está mais na pasta. */
function semImport(p: Pasta): string | undefined {
  for (const [a, t] of Object.entries(p.arquivos)) {
    if (a.endsWith('.py')) { for (const m of t.matchAll(/^\s*from ([\w.]+) import/gm)) { const rel = m[1]!.startsWith('.'), n = `${rel ? a.slice(0, a.lastIndexOf('/')) : ''}${m[1]!.replaceAll('.', '/')}.py`; if (n.includes('/') && !(n in p.arquivos)) return n } }
    else if (/\.(js|ts)$/.test(a)) for (const m of t.matchAll(/from '(\.{1,2}\/[^']+)'/g)) { const n = new URL(m[1]!, `x://p/${a}`).pathname.slice(1); if (!(n in p.arquivos)) return n }
  }
  return undefined
}
/** Volta um arquivo, ou todos, ao último commit. Fica anotado: “desfaz” no chat traz as mudanças de volta. */
export function voltar(p: Pasta, arquivos: string[]) {
  p.lote++
  anotarPasso(p)
  for (const a of arquivos) if (a in p.commit) p.arquivos[a] = p.commit[a]!; else delete p.arquivos[a]
}

export type Achado = { arquivo: string; linha: number; texto: string }
export const procurar = (a: Arquivos, termo: string): Achado[] => {
  const t = termo.toLowerCase()
  return Object.entries(a).flatMap(([arquivo, texto]) =>
    texto.split('\n').flatMap((l, i) => (l.toLowerCase().includes(t) ? [{ arquivo, linha: i + 1, texto: l.trim() }] : [])))
}

export const linguagem = (arquivo: string) =>
  ({ js: 'js', mjs: 'js', ts: 'ts', py: 'python', html: 'html', css: 'css', json: 'json', md: 'md' })[arquivo.split('.').pop() ?? ''] ?? 'txt'

export function funcao(p: Pasta, nome: string): { arquivo: string; codigo: string } | null {
  const n = trocado(p, nome)
  for (const [arquivo, texto] of Object.entries(p.arquivos)) {
    if (/test/.test(arquivo)) continue
    const linhas = texto.split('\n')
    const i = linhas.findIndex((l) => new RegExp(`(function|def|const) ${n}\\b`).test(l))
    if (i < 0) continue
    const recuo = linhas[i]!.search(/\S/)
    let f = i
    if (/[{(:]$/.test(linhas[i]!)) {
      while (f + 1 < linhas.length && (linhas[f + 1]!.search(/\S/) > recuo || /^\s*[})]/.test(linhas[f + 1]!))) { f++; if (/^\s*[})]/.test(linhas[f]!) && linhas[f]!.search(/\S/) === recuo) break }
    }
    return { arquivo, codigo: linhas.slice(i, f + 1).map((l) => l.slice(recuo)).join('\n') }
  }
  return null
}

export function testes(p: Pasta): { n: number; saida: string } {
  const texto = p.arquivos[p.projeto.teste?.arquivo ?? ''] ?? ''
  if (p.projeto.linguagem === 'python') {
    const n = [...texto.matchAll(/^def test_\w+/gm)].length
    return { n, saida: `${'.'.repeat(n)}${' '.repeat(Math.max(1, 72 - n))}[100%]\n${n} passed in 0.${33 + n}s` }
  }
  const nomes = [...texto.matchAll(/^test\('(.+?)',/gm)].map((m) => m[1]!)
  return { n: nomes.length, saida: `${nomes.map((n, i) => `ok ${i + 1} - ${n}`).join('\n')}\n# tests ${nomes.length}\n# pass ${nomes.length}\n# fail 0\n# duration_ms ${(48 + nomes.length * 1.7).toFixed(1)}` }
}

export type Mudou = { arquivo: string; entram: number; saem: number; novo: boolean; apagado: boolean }
export function mudou(p: Pasta): Mudou[] {
  const nomes = [...new Set([...Object.keys(p.commit), ...Object.keys(p.arquivos)])].sort()
  return nomes.filter((n) => p.commit[n] !== p.arquivos[n]).map((arquivo) => ({
    arquivo, ...contar(diff(p.commit[arquivo] ?? '', p.arquivos[arquivo] ?? '')), novo: !(arquivo in p.commit), apagado: !(arquivo in p.arquivos),
  }))
}
export function stat(m: Mudou[]): string {
  if (!m.length) return '(sem saída)'
  const largo = Math.max(...m.map((x) => x.arquivo.length))
  const maior = Math.max(...m.map((x) => x.entram + x.saem), 1)
  const barra = (n: number) => Math.max(n ? 1 : 0, Math.round((n / maior) * Math.min(maior, 24)))
  const linhas = m.map((x) => ` ${x.arquivo.padEnd(largo)} | ${String(x.entram + x.saem).padStart(3)} ${'+'.repeat(barra(x.entram))}${'-'.repeat(barra(x.saem))}`)
  const [e, s] = [m.reduce((a, x) => a + x.entram, 0), m.reduce((a, x) => a + x.saem, 0)]
  const partes = [`${m.length} file${m.length > 1 ? 's' : ''} changed`, ...(e ? [`${e} insertion${e > 1 ? 's' : ''}(+)`] : []), ...(s ? [`${s} deletion${s > 1 ? 's' : ''}(-)`] : [])]
  return `${linhas.join('\n')}\n ${partes.join(', ')}`
}

export function trocarNome(p: Pasta, de: string, para: string): { arquivo: string; texto: string }[] {
  return Object.entries(p.arquivos).filter(([, t]) => temPalavra(t, de)).map(([arquivo, t]) => ({ arquivo, texto: trocarTudo(t, de, para) }))
}
/** A troca só pode ser desfeita na conta das âncoras se o nome novo não existia antes. */
export const anotarTroca = (p: Pasta, de: string, para: string, existia: boolean) => { if (!existia) p.trocas.push([de, para]) }
