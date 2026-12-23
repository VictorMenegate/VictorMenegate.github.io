// Faz a imagem que aparece quando alguém cola o link de um projeto no LinkedIn ou no WhatsApp: public/capas/<id>.jpg, 1200x630.
// O fundo é o céu do próprio site, fotografado sem planetas em três lugares (scripts/ceus). Uso: CHROME=/caminho/do/chrome node scripts/capas.mjs [id ...]
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { emLinha, esc } from '../src/partes.ts'
import { PROJETOS } from '../src/projetos.ts'
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core')
const raiz = join(import.meta.dirname, '..'), so = process.argv.slice(2), fila = PROJETOS.map((p, i) => [p, i]).filter(([p]) => !so.length || so.includes(p.id))
const dado = async (arquivo, tipo) => `data:${tipo};base64,${(await readFile(join(raiz, arquivo))).toString('base64')}`
const letra = (nome) => dado(`node_modules/@fontsource/${nome}.woff2`, 'font/woff2')
const [fell, italica, sans] = await Promise.all([letra('im-fell-double-pica/files/im-fell-double-pica-latin-400-normal'), letra('im-fell-double-pica/files/im-fell-double-pica-latin-400-italic'), letra('alegreya-sans/files/alegreya-sans-latin-500-normal')])
const estilo = `@font-face{font-family:F;src:url(${fell})}@font-face{font-family:F;font-style:italic;src:url(${italica})}@font-face{font-family:S;src:url(${sans})}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;color:#fbfdff}
.ceu{position:absolute;inset:0;background-size:cover;z-index:-1}body::before{content:'';z-index:0;position:absolute;inset:0;background:linear-gradient(90deg,#0b1240b3,#0b124080 34%,#0b124000 60%)}
.fala{position:absolute;left:60px;top:0;bottom:0;width:430px;display:grid;align-content:center;gap:22px}
h1{font:400 92px/.98 F;text-wrap:balance}p{font:500 31px/1.28 S;text-wrap:balance;color:#dbe6fb}
.autor{position:absolute;left:60px;bottom:44px;font:italic 400 34px/1 F;color:#fbfdff}
.foto{position:absolute;right:46px;top:50%;width:640px;padding:12px;background:#fcfdff;box-shadow:0 2px 5px #050a2a66,0 22px 50px #050a2a99}
.foto img{display:block;width:100%}.astro{position:absolute;width:290px;left:446px;top:-4px;filter:drop-shadow(0 6px 22px #050a2a88)}`
await mkdir(join(raiz, 'public/capas'), { recursive: true })
const nav = await chromium.launch({ executablePath: process.env.CHROME, args: ['--disable-gpu'] })
await Promise.all([1, 2, 3, 4].map(async () => {
  const p = await nav.newPage({ viewport: { width: 1200, height: 630 } })
  for (let v; (v = fila.shift());) {
    const [pr, i] = v, [ceu, astro, tela] = await Promise.all([dado(`scripts/ceus/${i % 3}.webp`, 'image/webp'), dado(`public/planetas/${pr.id}.webp`, 'image/webp'), dado(`public/telas/${pr.id}/${pr.telas[0]}.webp`, 'image/webp')])
    await p.setContent(`<style>${estilo}</style><div class="ceu" style="background-image:url(${ceu});transform:scaleX(${i % 2 ? -1 : 1})"></div><img class="astro" src="${astro}"><div class="foto" style="transform:translateY(-50%) rotate(${i % 2 ? -1.1 : 1.1}deg)"><img src="${tela}"></div><div class="fala"><h1>${esc(pr.nome).replace(/ (de|do|da|e|com) /g, ' $1\u00a0')}</h1><p>${esc(emLinha(pr.pilha))}</p></div><div class="autor">Victor Menegate</div>`)
    await p.evaluate(async () => {
      await document.fonts.ready; await Promise.all([...document.images].map((f) => f.decode()))
      const h = document.querySelector('h1'); for (let t = 92; t > 50 && (h.scrollWidth > 430 || h.offsetHeight > t * 3.1); t -= 2) h.style.fontSize = `${t}px`
    })
    await p.screenshot({ path: join(raiz, `public/capas/${pr.id}.jpg`), type: 'jpeg', quality: 82 })
  }
}))
await nav.close(); process.exit(0)
