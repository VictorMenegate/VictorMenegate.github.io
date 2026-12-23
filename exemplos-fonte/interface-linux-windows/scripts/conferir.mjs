// conferir.mjs: confere as contas, os textos do build e a tela, em computador e celular.
//   node scripts/conferir.mjs            tudo
//   node scripts/conferir.mjs contas     só a divisão das janelas e a calculadora da busca
//   node scripts/conferir.mjs textos     só o que saiu no build: endereço de fora, travessão, caminho da máquina, peso
//   node scripts/conferir.mjs computador, celular ou calmo (menos movimento, no tamanho do quadro do site em notebook)
// PLAYWRIGHT: um package.json de onde dê para achar o playwright-core. CHROME: o caminho do navegador.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { binaria, pilha, vizinho } from '../src/arranjo.ts'
import { calcular, pareceConta } from '../src/contas.ts'

const DIST = fileURLToPath(new URL('../../../public/exemplos/interface-linux-windows/', import.meta.url))
const SUB = '/exemplos/interface-linux-windows'
const qual = process.argv[2] ?? 'tudo'
const passos = []
const ok = (t) => { passos.push(t); console.log('  ok', t) }

// Contas -------------------------------------------------------------------------------------------

/** Nenhuma janela por cima da outra, e nenhum buraco maior que o vão. */
function semSobraNemBuraco(rets, util, vao, onde) {
  rets.forEach((a, i) => rets.forEach((b, k) => {
    if (k <= i) return
    const l = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x)
    const h = Math.min(a.y + a.a, b.y + b.a) - Math.max(a.y, b.y)
    assert.ok(l <= 0.5 || h <= 0.5, `${onde}: a janela ${i + 1} cobre a ${k + 1} (${l.toFixed(1)} x ${h.toFixed(1)})`)
  }))
  const f = vao / 2 + 0.6
  for (let y = util.y + 1; y < util.y + util.a; y += 6) {
    for (let x = util.x + 1; x < util.x + util.l; x += 6) {
      assert.ok(rets.some((r) => x >= r.x - f && x <= r.x + r.l + f && y >= r.y - f && y <= r.y + r.a + f), `${onde}: buraco em ${x}, ${y}`)
    }
  }
}

function contas() {
  for (const util of [{ x: 5, y: 45, l: 1350, a: 710 }, { x: 5, y: 45, l: 1911, a: 990 }, { x: 5, y: 49, l: 380, a: 686 }]) {
    for (let n = 1; n <= 8; n++) {
      const b = binaria(util, n, 8)
      assert.equal(b.length, n)
      semSobraNemBuraco(b, util, 8, `binária ${n}`)
      for (let uso = 0; uso < n; uso++) semSobraNemBuraco(pilha(util, n, 8, uso), util, 8, `pilha ${n}/${uso}`)
    }
  }
  const tres = binaria({ x: 5, y: 45, l: 1350, a: 710 }, 3, 8)
  assert.ok(Math.abs(tres[0].l - tres[1].l) <= 1 && tres[0].a === 710, 'a primeira fica com metade')
  assert.equal(vizinho(tres, 0, 'dir') > 0, true)
  assert.equal(vizinho(tres, 1, 'baixo'), 2)
  assert.equal(vizinho(tres, 2, 'cima'), 1)
  assert.equal(vizinho(tres, 1, 'esq'), 0)
  assert.equal(vizinho(tres, 0, 'esq'), -1)
  for (const [t, v] of [['12*7', 84], ['=2+3*4', 14], ['(2+3)*4', 20], ['2^3^2', 512], ['-3+5', 2], ['10/4', 2.5], ['1,5*2', 3], ['raiz(81)', 9], ['50%*80', 40], ['7×8', 56], ['9÷3', 3], ['2(3+4)', 14], ['12*', null], ['blo', null], ['1/0', null], ['3+(2', null]]) {
    assert.equal(calcular(t), v, `calcular ${t}`)
  }
  assert.equal(pareceConta('12'), false)
  assert.equal(pareceConta('12*7'), true)
  ok('contas: divisão sem sobra nem buraco de 1 a 8 janelas, vizinhos e expressões')
}

// Textos do build ----------------------------------------------------------------------------------

function textos() {
  let peso = 0
  const andar = (p) => readdirSync(p, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? andar(join(p, e.name)) : [join(p, e.name)]))
  for (const f of andar(DIST)) {
    peso += statSync(f).size
    if (!/\.(js|css|html|svg)$/.test(f)) continue
    const t = readFileSync(f, 'utf8')
    const onde = f.slice(DIST.length)
    const nega = (r, o) => { const m = r.exec(t); assert.ok(!m, `${onde}: ${o}: ${m && t.slice(Math.max(0, m.index - 40), m.index + 60)}`) }
    nega(/[\u2013\u2014]/, 'travessão')
    nega(/[\u{1f300}-\u{1faff}\u2600-\u26ff]/u, 'emoji')
    nega(/\/home\/|\/Users\//, 'caminho da máquina')
    nega(/\beita\b/i, 'nome da empresa')
    for (const [u] of t.matchAll(/https?:\/\/[^\s"'`)<]+/g)) assert.ok(/^http:\/\/www\.w3\.org\//.test(u), `${onde}: endereço de fora ${u}`)
    if (f.endsWith('.html')) { nega(/(?:src|href)="\//, 'caminho absoluto'); assert.ok(t.includes('<title>Interface do Linux no Windows</title>')) }
  }
  assert.ok(peso <= 700 * 1024, `saída com ${(peso / 1024).toFixed(0)} KB`)
  ok(`textos: nada de fora no build, ${(peso / 1024).toFixed(0)} KB no total`)
}

// Tela ---------------------------------------------------------------------------------------------

const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' }

async function telas(quais) {
  const servidor = createServer((q, r) => {
    const c = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    if (!c.startsWith(SUB)) { r.writeHead(404).end(); return }
    const rel = normalize(c.slice(SUB.length) || '/').replace(/\/$/, '/index.html')
    try { const b = readFileSync(join(DIST, rel)); r.writeHead(200, { 'content-type': TIPO[extname(rel)] ?? 'application/octet-stream' }).end(b) } catch { r.writeHead(404).end() }
  })
  await new Promise((f) => servidor.listen(0, '127.0.0.1', f))
  const base = `http://127.0.0.1:${servidor.address().port}`
  const { chromium } = createRequire(process.env.PLAYWRIGHT ?? fileURLToPath(new URL('../../../../_molde/package.json', import.meta.url)))('playwright-core')
  const nav = await chromium.launch({ executablePath: process.env.CHROME ?? join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell') })
  try {
    for (const q of quais) {
      const cel = q === 'celular'
      const ctx = await nav.newContext({ viewport: { computador: { width: 1360, height: 800 }, celular: { width: 390, height: 790 }, calmo: { width: 1366, height: 570 } }[q], reducedMotion: q === 'calmo' ? 'reduce' : 'no-preference', hasTouch: cel, isMobile: cel, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
      const p = await ctx.newPage()
      const erros = []
      p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) erros.push(`console ${m.type()}: ${m.text()}`) })
      p.on('pageerror', (e) => erros.push(`erro: ${e.stack ?? e.message}`))
      p.on('request', (r) => { if (!r.url().startsWith(base) && !/^(data|blob):/.test(r.url())) erros.push(`pedido para fora: ${r.url()}`) })
      p.on('response', (r) => { if (r.status() >= 400) erros.push(`${r.status()} em ${r.url()}`) })
      try {
        await p.goto(`${base}${SUB}/`)
        await p.waitForFunction(() => window.__pronto === true)
        await { computador, celular, calmo }[q](p, ctx)
        assert.deepEqual(erros, [], 'console e rede limpos')
        ok(`${q}: console sem erro e nenhum pedido para fora`)
      } catch (e) {
        const foto = join(tmpdir(), `interface-${q}-falhou.png`)
        await p.screenshot({ path: foto }).catch(() => {})
        console.error(`\nFALHOU em ${q}, depois de "${passos.at(-1) ?? 'nada'}". Foto: ${foto}\n${erros.join('\n')}`)
        throw e
      }
      await ctx.close()
    }
  } finally {
    await nav.close()
    servidor.close()
  }
}

/** Espera as animações com fim acabarem. */
const parar = (p) => p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity || a.effect?.target?.closest?.('#ligar')), undefined, { timeout: 6000 })
const ligada = (p) => p.evaluate(() => document.documentElement.classList.contains('ligada'))
const janelas = (p) => p.evaluate(() => [...document.querySelectorAll('#janelas > .janela:not(.fora):not(.saindo)')].map((e) => { const r = e.getBoundingClientRect(); return { app: e.className.match(/app-(\w+)/)[1], id: e.dataset.id, x: r.x, y: r.y, l: r.width, a: r.height, raio: getComputedStyle(e).borderTopLeftRadius } }))
async function arrumadas(p, quantas, onde) {
  await parar(p)
  const js = await janelas(p)
  assert.equal(js.length, quantas, `${onde}: esperava ${quantas} janelas, tem ${js.map((j) => j.app).join(', ') || 'nenhuma'}`)
  if (quantas) semSobraNemBuraco(js, await util(p), 8, onde)
  await semRolagem(p, onde)
  return js
}
const util = (p) => p.evaluate(() => { const b = document.querySelector('#barra').offsetHeight; const k = document.querySelector('#teclas').offsetHeight; return { x: 5, y: b + 5, l: innerWidth - 10, a: innerHeight - b - k - 5 } })
async function semRolagem(p, onde) {
  const s = await p.evaluate(() => ({ l: document.scrollingElement.scrollWidth, x: scrollX, corpo: document.body.scrollWidth, tela: innerWidth }))
  assert.ok(s.l <= s.tela && s.corpo <= s.tela && s.x === 0, `${onde}: rolagem lateral ${JSON.stringify(s)}`)
}
const naArea = (p, n) => p.getAttribute(`.ar:nth-of-type(${n})`, 'aria-label').then((t) => (/vazia/.test(t) ? 0 : Number(/, (\d+)/.exec(t)[1])))
const visivel = (p, s) => p.evaluate((q) => { const e = document.querySelector(q); return !!e && !e.hidden && !e.inert && getComputedStyle(e).visibility !== 'hidden' }, s)
const some = (p, s) => p.waitForFunction((q) => { const e = document.querySelector(q); return !e || e.hidden || e.inert || getComputedStyle(e).visibility === 'hidden' }, s, { timeout: 4000 })

async function comum(p, onde) {
  assert.equal(await ligada(p), false, `${onde}: já devia ser o Windows comum`)
  const e = await p.evaluate(() => ({ tb: document.querySelector('#tb').getBoundingClientRect().bottom, barra: document.querySelector('#barra').getBoundingClientRect().bottom, a: innerHeight }))
  assert.ok(Math.abs(e.tb - e.a) < 1, `${onde}: a barra de tarefas fica embaixo (${e.tb} de ${e.a})`)
  assert.ok(e.barra <= 0, `${onde}: a barra do Linux ainda não aparece`)
  const js = await janelas(p)
  const cobre = js.some((a, i) => js.some((b, k) => k > i && Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 20 && Math.min(a.y + a.a, b.y + b.a) - Math.max(a.y, b.y) > 20))
  assert.ok(js.length >= 2 && cobre, `${onde}: as janelas ficam sobrepostas`)
  await semRolagem(p, onde)
}

async function contaNaCalculadora(p, apertar) {
  for (const t of ['C', '1', '2', '×', '7', '=']) await apertar(`.janela:not(.fora) [data-t="${t}"]`)
  assert.equal(await p.textContent('.janela:not(.fora) .calc-visor'), '84')
}

async function computador(p) {
  await comum(p, 'começo')
  await p.waitForFunction(() => document.documentElement.classList.contains('ligada'), undefined, { timeout: 4000 })
  let js = await arrumadas(p, 3, 'ligou sozinha')
  const barra = await p.evaluate(() => { const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.x, b.y, b.width, b.height] }; return { barra: r('#barra'), rec: r('.b-rec'), areas: r('.b-gar'), rel: r('.b-grel'), tb: getComputedStyle(document.querySelector('#tb')).visibility } })
  assert.deepEqual([barra.barra[1], barra.barra[3]], [0, 40])
  assert.deepEqual([barra.rec[2], barra.areas[2], barra.rel[2], barra.rec[3], barra.rec[1]], [360, 140, 360, 32, 4], 'blocos da barra com a medida do projeto')
  assert.equal(barra.tb, 'hidden')
  assert.deepEqual([js[0].x, js[0].y, js[0].raio], [5, 45, '18px'])
  assert.ok(Math.abs(js[1].x - (js[0].x + js[0].l) - 8) < 0.6, 'vão de 4 de cada lado')
  ok('computador: liga sozinha, barra de 40, margens 5 e 4, raio 18')

  await contaNaCalculadora(p, (s) => p.click(s))
  await p.keyboard.type('c')
  await p.keyboard.press('Escape')
  await p.keyboard.type('1,5+2')
  await p.keyboard.press('Enter')
  assert.equal(await p.textContent('.calc-visor'), '3,5')
  assert.equal(await p.locator('.calc-item').count(), 2, 'o histórico guarda as contas')
  ok('computador: calculadora faz conta no clique e no teclado')

  const escrito = 'Teste da barra: ação, 123.'
  await p.click('.notas-campo')
  await p.keyboard.press('Control+a')
  await p.keyboard.type(escrito)
  assert.equal(await p.inputValue('.notas-campo'), escrito)
  assert.match(await p.textContent('.b-tit'), /^\* Teste da barra.* - Bloco de Notas$/)
  ok('computador: o bloco de notas recebe texto e muda o título na barra')

  // Super abre, a busca acha, Enter abre o programa e tudo se rearruma.
  await p.keyboard.press('Alt')
  await parar(p)
  assert.ok(await visivel(p, '#visao'))
  assert.equal(await p.locator('.mini').count(), 5, 'uma miniatura por janela')
  await p.keyboard.type('term')
  assert.equal(await p.textContent('.v-item.sim .v-nome'), 'Terminal')
  await p.keyboard.press('Enter')
  js = await arrumadas(p, 4, 'abriu o terminal pela busca')
  assert.ok(js.some((j) => j.app === 'terminal'))
  await p.keyboard.type('12*7')
  await p.keyboard.press('Enter')
  assert.equal(await p.textContent('.janela:not(.fora) .term-l.bom'), '84')
  await p.keyboard.press('Alt+q')
  js = await arrumadas(p, 3, 'fechou o terminal')
  await p.click('.app-navegador .wb-x')
  js = await arrumadas(p, 2, 'fechou o navegador')
  assert.equal((await p.textContent('.b-midia-t')).trim(), 'Sem mídia')
  await p.keyboard.press('Alt+w')
  js = await arrumadas(p, 3, 'abriu o navegador de novo')
  ok('computador: abrir pela busca e fechar rearruma sem sobrar nem faltar')

  // A conta na busca.
  await p.keyboard.press('Alt')
  await parar(p)
  await p.keyboard.type('12*7')
  assert.match(await p.textContent('.v-item.sim'), /Resultado matemático84Copiar/)
  await p.keyboard.press('Escape')
  await some(p, '#visao')

  // Arrastar pela barra de título troca de lugar.
  js = await janelas(p)
  const calc = js.find((j) => j.app === 'calculadora')
  const notas = js.find((j) => j.app === 'notas')
  await p.mouse.move(calc.x + 200, calc.y + 14)
  await p.mouse.down()
  await p.mouse.move(notas.x + 80, notas.y + 60, { steps: 6 })
  await p.mouse.move(notas.x + 180, notas.y + 120, { steps: 4 })
  await p.mouse.up()
  js = await arrumadas(p, 3, 'trocou de lugar')
  const agora = js.find((j) => j.app === 'calculadora')
  assert.ok(Math.abs(agora.x - notas.x) < 1 && Math.abs(agora.y - notas.y) < 1, 'a calculadora foi para o lugar das notas')
  ok('computador: "12*7" calcula na busca; arrastar a janela troca de lugar')

  // A miniatura leva a janela de verdade.
  await p.keyboard.press('Alt')
  await parar(p)
  const idNotas = js.find((j) => j.app === 'notas').id
  const de = await p.locator(`[data-mini="${idNotas}"]`).boundingBox()
  const para = await p.locator('.v-cel[data-area="2"]').boundingBox()
  await p.mouse.move(de.x + de.width / 2, de.y + de.height / 2)
  await p.mouse.down()
  await p.mouse.move(para.x + 30, para.y + 40, { steps: 8 })
  await p.mouse.move(para.x + para.width / 2, para.y + para.height / 2, { steps: 4 })
  await p.mouse.up()
  await parar(p)
  assert.equal(await naArea(p, 3), 1)
  const mini = await p.locator(`[data-mini="${idNotas}"]`).boundingBox()
  assert.ok(mini.x >= para.x - 1 && mini.x + mini.width <= para.x + para.width + 1, 'a miniatura ficou na área 3')
  await p.keyboard.press('Escape')
  await some(p, '#visao')
  await arrumadas(p, 2, 'sobraram duas na área 1')
  await p.keyboard.press('Alt+3')
  js = await arrumadas(p, 1, 'a janela arrastada')
  assert.equal(js[0].app, 'notas')
  assert.equal(await p.inputValue('.janela:not(.fora) .notas-campo'), escrito, 'o texto foi junto')
  ok('computador: arrastar a miniatura leva a janela e o texto para a área 3')

  await p.keyboard.press('Alt+2')
  await arrumadas(p, 2, 'área 2')
  await p.click('.ar:nth-of-type(1)')
  await arrumadas(p, 2, 'área 1 pelo clique')
  await p.mouse.move(700, 20)
  const antes = await p.getAttribute('.b-dir .bs[aria-label=Volume]', 'aria-label')
  assert.equal(antes, 'Volume')
  await p.mouse.move(1000, 20)
  await p.mouse.wheel(0, -100)
  await p.waitForFunction(() => !document.querySelector('#aviso').hidden)
  const volume = Number(await p.textContent('#aviso p span:last-child'))
  assert.ok(volume > 46, `rolar para cima aumenta (${volume})`)
  await p.waitForFunction(() => document.querySelector('#aviso').hidden, undefined, { timeout: 3000 })
  ok(`computador: troca de área e volume pela barra (${volume}) com o aviso, que some sozinho`)

  await p.mouse.move(680, 500)
  await p.keyboard.press('Alt+n')
  await parar(p)
  assert.ok(await visivel(p, '#lateral'))
  const lat = await p.locator('#lateral').boundingBox()
  assert.deepEqual([lat.width, lat.x + lat.width, lat.y], [445, 1355, 45])
  assert.equal(await p.textContent('.c-dias .hoje'), String(new Date().getDate()))
  await p.click('.l-alt:has-text("Internet")')
  assert.match(await p.textContent('.l-alt:has-text("Internet")'), /Desligada/)
  await p.locator('.l-controle input[aria-label=Brilho]').fill('60')
  assert.ok(Number(await p.evaluate(() => getComputedStyle(document.querySelector('#veu')).opacity)) > 0.2, 'o brilho escurece a tela')
  await p.locator('.l-controle input[aria-label=Brilho]').fill('100')
  await p.click('[data-aba=fazer]')
  await p.click('.f-mais')
  await p.keyboard.type('Conferir a lateral')
  await p.keyboard.press('Enter')
  assert.match(await p.textContent('.f-lista'), /Conferir a lateral/)
  await p.click('[data-aba=sobre]')
  const sobre = await p.textContent('.l-sobre')
  for (const t of ['illogical-impulse, de end-4 (GPL-3.0)', 'Quickshell', 'komorebi', 'Victor Menegate', 'Recriação para o navegador; o projeto de verdade roda no Windows 11.']) assert.ok(sobre.includes(t), `Sobre: ${t}`)
  await p.keyboard.press('Escape')
  await some(p, '#lateral')
  ok('computador: lateral abre, alterna, ajusta, anota, mostra os créditos e fecha')

  await p.keyboard.press('Alt+Delete')
  await parar(p)
  assert.equal(await p.locator('.s-b').count(), 8)
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowDown')
  assert.equal(await p.textContent('.s-legenda'), 'Desligar')
  await p.keyboard.press('Escape')
  await some(p, '#sessao')
  ok('computador: sessão com oito botões, setas e Esc')

  await p.click('.k-voltar')
  await parar(p)
  await comum(p, 'voltou')
  await p.click('#ligar')
  await arrumadas(p, 2, 'ligou de novo')
  assert.equal(await naArea(p, 3), 1, 'as áreas continuam como estavam')
  ok('computador: volta ao Windows comum e liga de novo')
}

async function celular(p, ctx) {
  const cdp = await ctx.newCDPSession(p)
  const dedo = async (x0, y0, x1, y1, n = 8) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] })
    for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n }] }); await p.waitForTimeout(12) }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const toque = (s) => p.tap(s)
  await comum(p, 'começo')
  await p.waitForFunction(() => document.documentElement.classList.contains('ligada'), undefined, { timeout: 4000 })
  let js = await arrumadas(p, 3, 'ligou sozinha')
  assert.ok(js.every((j) => j.l === 380), 'empilhadas, cada uma com a largura toda')
  assert.equal(await p.evaluate(() => document.querySelector('#barra').offsetHeight), 44)
  ok('celular: liga sozinha, janelas empilhadas na largura toda')

  await contaNaCalculadora(p, toque)
  ok('celular: calculadora faz conta no toque')

  // Tocar numa janela da pilha dá mais altura a ela.
  const antes = js.find((j) => j.app === 'notas').a
  await toque('.notas-campo')
  js = await arrumadas(p, 3, 'notas em uso')
  assert.ok(js.find((j) => j.app === 'notas').a > antes + 40, 'a janela em uso cresce')
  await p.fill('.notas-campo', 'Escrito no celular')
  assert.equal(await p.inputValue('.notas-campo'), 'Escrito no celular')
  await p.evaluate(() => document.activeElement?.blur())
  ok('celular: o texto fica e a janela em uso cresce')

  // Deslizar para o lado troca de área.
  await dedo(330, 600, 60, 605)
  await arrumadas(p, 2, 'deslizou para a área 2')
  await dedo(60, 300, 330, 305)
  await arrumadas(p, 3, 'voltou para a área 1')
  await dedo(200, 500, 215, 505)
  await arrumadas(p, 3, 'deslize curto não troca')
  ok('celular: deslizar para o lado troca de área')

  // Visão geral em grade; a miniatura leva a janela.
  await toque('.k-super')
  await parar(p)
  const cels = await p.evaluate(() => [...document.querySelectorAll('.v-cel')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, l: r.width, a: r.height } }))
  assert.equal(new Set(cels.map((c) => Math.round(c.y))).size, 2, 'as áreas em duas linhas')
  assert.ok(cels.every((c) => c.x >= 0 && c.x + c.l <= 390 && c.l > 90), 'células grandes e dentro da tela')
  const id = js.find((j) => j.app === 'notas').id
  const m = await p.locator(`[data-mini="${id}"]`).boundingBox()
  await dedo(m.x + m.width / 2, m.y + m.height / 2, cels[4].x + cels[4].l / 2, cels[4].y + cels[4].a / 2, 10)
  await parar(p)
  assert.equal(await naArea(p, 5), 1)
  await toque(`[data-mini="${id}"]`)
  js = await arrumadas(p, 1, 'área 5')
  assert.equal(await p.inputValue('.janela:not(.fora) .notas-campo'), 'Escrito no celular')
  ok('celular: arrastar a miniatura com o dedo leva a janela à área 5')

  await toque('.k-super')
  await parar(p)
  await toque('.v-doca [data-app=terminal]')
  await arrumadas(p, 2, 'abriu pela doca')
  await toque('.janela:not(.fora).app-terminal .wb-x')
  await arrumadas(p, 1, 'fechou')
  await toque('.k-super')
  await parar(p)
  await p.fill('.v-campo input', 'calc')
  await toque('.v-item')
  await arrumadas(p, 2, 'abriu pela busca')
  ok('celular: abrir e fechar rearruma')

  await toque('.b-rede')
  await parar(p)
  const lat = await p.locator('#lateral').boundingBox()
  assert.ok(lat.x >= 0 && lat.x + lat.width <= 390 && lat.width > 370, 'a lateral ocupa a largura')
  await semRolagem(p, 'lateral')
  await toque('.l-botoes [aria-label="Sessão"]')
  await parar(p)
  assert.ok(await visivel(p, '#sessao'))
  assert.equal(await visivel(p, '#lateral'), false)
  const b = await p.evaluate(() => [...document.querySelectorAll('.s-b')].map((e) => e.getBoundingClientRect()).every((r) => r.x >= 0 && r.right <= innerWidth && r.width > 60))
  assert.ok(b, 'os oito botões cabem')
  await p.touchscreen.tap(20, 60)
  await some(p, '#sessao')
  ok('celular: lateral e sessão abrem e fecham')

  await toque('.k-voltar')
  await parar(p)
  await p.waitForTimeout(100)
  assert.equal(await ligada(p), false)
  await semRolagem(p, 'Windows comum')
  await toque('#ligar')
  await arrumadas(p, 2, 'ligou de novo')
  ok('celular: volta ao Windows comum e liga de novo')
}

async function calmo(p) {
  await comum(p, 'começo')
  await p.click('#ligar')
  await p.waitForTimeout(120)
  assert.equal(await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && (a.effect?.getComputedTiming().endTime ?? 0) > 100).length), 0, 'nada se move')
  await arrumadas(p, 3, 'ligou na hora')
  await p.keyboard.press('Alt+2')
  await p.waitForTimeout(60)
  await arrumadas(p, 2, 'área 2 na hora')
  await p.keyboard.press('Alt')
  await p.waitForTimeout(60)
  assert.ok(await visivel(p, '#visao'))
  await p.keyboard.press('Escape')
  await some(p, '#visao')
  ok('calmo: com menos movimento tudo muda na hora')

  // No notebook o quadro do site tem perto de 570 de altura: o calendário e os créditos têm de caber.
  await p.keyboard.press('Alt+n')
  await p.waitForTimeout(60)
  const cabe = (s) => p.evaluate((q) => { const e = document.querySelector(q); const r = e.getBoundingClientRect(); const c = e.closest('.l-baixo').getBoundingClientRect(); return r.height > 0 && r.top >= c.top && r.bottom <= c.bottom && c.bottom <= innerHeight }, s)
  assert.ok(await cabe('.c-dias span:last-child'), 'o calendário inteiro aparece')
  await p.click('[data-aba=sobre]')
  assert.ok(await cabe('.l-sobre .creditos p'), 'a linha honesta aparece sem rolar')
  await p.keyboard.press('Escape')
  await some(p, '#lateral')
  ok('calmo: calendário e créditos cabem na lateral de um quadro baixo')

  for (let l = 700; l <= 1420; l += 40) {
    await p.setViewportSize({ width: l, height: 600 })
    await p.waitForTimeout(40)
    const vaos = await p.evaluate(() => {
      const r = [...document.querySelectorAll('.b-tit, .b-grupo, .b-dir > *')].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect())
      return r.slice(1).map((x, i) => x.left - r[i].right).concat([...document.querySelectorAll('.b-grupo')].map((g) => g.clientWidth - g.scrollWidth))
    })
    assert.ok(vaos.every((v) => v >= -0.5), `barra encavalada com ${l} de largura: ${vaos.map((v) => v.toFixed(1)).join(' ')}`)
    await arrumadas(p, 2, `largura ${l}`)
  }
  ok('calmo: de 700 a 1420 de largura nada encavala na barra e as janelas cabem')
}

// Uma checagem presa não pode ficar segurando a máquina.
const relogio = setTimeout(() => { console.error('tempo esgotado depois de:', passos.at(-1)); process.exit(1) }, 85_000)
relogio.unref()
try {
  if (qual === 'tudo' || qual === 'contas') contas()
  if (qual === 'tudo' || qual === 'textos') textos()
  const quais = ['computador', 'celular', 'calmo'].filter((q) => qual === 'tudo' || q === qual)
  if (quais.length) await telas(quais)
  console.log(`\nTudo certo: ${passos.length} conferências.`)
  process.exit(0)
} catch (e) {
  console.error(e)
  process.exit(1)
}
