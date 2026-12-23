// Pinta na placa de vídeo tudo o que o site carrega pronto (o universo, as superfícies dos planetas, as nuvens, o nome) e grava os pixels crus numa pasta.
// Depois, scripts/arte.py comprime em public/arte. Uso: CHROME=/caminho/do/chrome node scripts/arte.mjs <pasta> [o que pintar]
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core')
const [pasta, ...so] = process.argv.slice(2), porta = 5196, base = `http://localhost:${porta}/`
await mkdir(pasta, { recursive: true })
const vite = spawn('node_modules/.bin/vite', ['--port', String(porta), '--strictPort'], { cwd: join(import.meta.dirname, '..'), stdio: 'ignore' })
const sai = async (c) => { vite.kill(); process.exit(c) }
setTimeout(() => { console.error('tempo esgotado'); sai(2) }, 90000).unref()
const nav = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] }), p = await nav.newPage()
p.on('pageerror', (e) => console.log('ERRO', e.message)); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text().slice(0, 400)))
for (let i = 0; i < 40; i++) { try { await p.goto(base + 'robots.txt'); break } catch { await new Promise((k) => setTimeout(k, 250)) } }
await p.exposeFunction('grava', async (nome, l, a, b64) => { await writeFile(join(pasta, `${nome}.${l}x${a}.rgba`), Buffer.from(b64, 'base64')); console.log(nome, l, a) })
await p.evaluate(async (so) => { const { pintaTudo } = await import('/scripts/arte.ts'); await pintaTudo(window.grava, so) }, so)
await nav.close(); await sai(0)
