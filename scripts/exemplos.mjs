// Copia o build de demonstração de cada app (pnpm build:demo) para public/exemplos/<id>/ e deixa todos mais leves para abrir:
// o banco SQLite em WebAssembly, igual em todos, fica uma vez só em exemplos/comum; o HTML já pede o que o app vai usar; e saem as fontes .woff que têm .woff2.
import { access, copyFile, cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { PROJETOS, ehProprio } from '../src/projetos.ts'

const aqui = join(import.meta.dirname, '..'), apps = process.env.APPS ?? join(aqui, '..'), exemplos = join(aqui, 'public/exemplos'), comum = join(exemplos, 'comum')
await mkdir(comum, { recursive: true })
const somas = new Map()

async function alivia(id) {
  const pasta = join(exemplos, id, 'assets'), nomes = await readdir(pasta), wasm = nomes.filter((n) => n.endsWith('.wasm')), js = nomes.filter((n) => n.endsWith('.js'))
  for (const n of wasm) {
    const soma = createHash('sha256').update(await readFile(join(pasta, n))).digest('hex')
    if ((somas.get(n) ?? soma) !== soma) throw new Error(`${id}: ${n} é diferente do dos outros`)
    if (!somas.has(n)) { somas.set(n, soma); await copyFile(join(pasta, n), join(comum, n)) }
    let achou = false
    for (const f of js) { const t = await readFile(join(pasta, f), 'utf8'), novo = t.replaceAll(new RegExp('(["\'`])' + n.replaceAll('.', '\\.') + '\\1', 'g'), `$1../../comum/${n}$1`); if (novo !== t) { achou = true; await writeFile(join(pasta, f), novo) } }
    if (!achou) throw new Error(`${id}: ninguém usa ${n}`)
    await rm(join(pasta, n))
  }
  for (const n of nomes.filter((n) => n.endsWith('.css'))) { const t = await readFile(join(pasta, n), 'utf8'); await writeFile(join(pasta, n), t.replaceAll(/,\s*url\([^)]*\.woff\)\s*format\(["']?woff["']?\)/g, '')) }
  const css = (await Promise.all(nomes.filter((n) => n.endsWith('.css')).map((n) => readFile(join(pasta, n), 'utf8')))).join('')
  for (const n of nomes.filter((n) => n.endsWith('.woff'))) if (!css.includes(n)) await rm(join(pasta, n))
  // sem isto o navegador só descobre o app, o banco e o wasm um depois do outro
  const html = join(exemplos, id, 'index.html'), t = await readFile(html, 'utf8'), logo = js.filter((n) => /^(app|db-navegador|schema)-/.test(n) && !t.includes(n))
  await writeFile(html, t.replace('</head>', [...logo.map((n) => `<link rel="modulepreload" crossorigin href="./assets/${n}">`), ...wasm.map((n) => `<link rel="preload" as="fetch" type="application/wasm" crossorigin href="../comum/${n}">`)].join('') + '</head>'))
}

let faltam = 0
for (const p of PROJETOS.filter((p) => !ehProprio(p))) {
  const de = join(apps, p.id, 'dist-demo'), para = join(exemplos, p.id)
  try { await access(join(de, 'index.html')) } catch { console.error(`falta ${p.id}: rode pnpm build:demo nele`); faltam++; continue }
  await rm(para, { recursive: true, force: true })
  await cp(de, para, { recursive: true }); await alivia(p.id)
}
if (faltam) process.exit(1)
console.log('exemplos copiados')
