// Copia o build de demonstração de cada app (pnpm build:demo) para public/exemplos/<id>/.
import { cp, rm, access } from 'node:fs/promises'
import { join } from 'node:path'
import { PROJETOS, ehProprio } from '../src/projetos.ts'
const aqui = join(import.meta.dirname, '..'), apps = process.env.APPS ?? join(aqui, '..')
let faltam = 0
for (const p of PROJETOS.filter((p) => !ehProprio(p))) {
  const de = join(apps, p.id, 'dist-demo'), para = join(aqui, 'public/exemplos', p.id)
  try { await access(join(de, 'index.html')) } catch { console.error(`falta ${p.id}: rode pnpm build:demo nele`); faltam++; continue }
  await rm(para, { recursive: true, force: true })
  await cp(de, para, { recursive: true })
}
if (faltam) process.exit(1)
console.log('exemplos copiados')
