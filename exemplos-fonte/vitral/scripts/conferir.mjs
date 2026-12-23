// conferir.mjs: duas conferências do exemplo.
//   node scripts/conferir.mjs pastas   grava cada pasta inventada no disco, aplica os pedidos em toda ordem possível e roda os testes de verdade
//   node scripts/conferir.mjs telas    abre o build num navegador sem janela e passa pelos fluxos (precisa de playwright-core e do chrome-headless-shell)
//   node scripts/conferir.mjs          as duas. Depois do nome vem um filtro: “pastas site”, “telas canal fluxo”
// PLAYWRIGHT: um package.json de onde dê para achar o playwright-core. CHROME: o caminho do navegador.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contar, diff } from '../src/diff.ts'
import { PROJETOS } from '../src/projetos.ts'

const DIST = fileURLToPath(new URL('../../../public/exemplos/vitral/', import.meta.url))
const qual = process.argv[2] ?? 'tudo'

// ---------------------------------------------------------------- as pastas

// O pytest pode não estar instalado: isto roda as funções test_ do mesmo jeito.
const PYTEST = `import re
from contextlib import contextmanager
@contextmanager
def raises(tipo, match=None):
    try:
        yield
    except tipo as e:
        assert match is None or re.search(match, str(e)), f"{e!r} não casa com {match!r}"
        return
    raise AssertionError(f"não levantou {tipo.__name__}")
`
const RODA = `import glob, importlib.util, sys
sys.path.insert(0, '.')
n = 0
for f in sorted(glob.glob('testes/test_*.py')):
    m = importlib.util.module_from_spec(s := importlib.util.spec_from_file_location(f[7:-3], f)); s.loader.exec_module(m)
    for k, v in list(vars(m).items()):
        if k.startswith('test_') and callable(v): v(); n += 1
print(n, 'passaram')
`
/** Toda ordem em que os pedidos podem chegar, respeitando o que precisa vir antes. */
const ordens = (l, feitos = []) => {
  const podem = l.filter((r) => !r.depende || feitos.includes(r.depende))
  return podem.length ? podem.flatMap((r) => ordens(l.filter((x) => x !== r), [...feitos, r.id]).map((o) => [r, ...o])) : [[]]
}
function rodarPasta(p, arquivos, raiz) {
  const pasta = mkdtempSync(join(raiz, p.id + '-'))
  for (const [nome, texto] of Object.entries(arquivos)) { mkdirSync(dirname(join(pasta, nome)), { recursive: true }); writeFileSync(join(pasta, nome), texto) }
  const roda = (c, a) => execFileSync(c, a, { cwd: pasta, stdio: 'pipe', encoding: 'utf8' })
  if (p.linguagem === 'python') {
    writeFileSync(join(pasta, 'pytest.py'), PYTEST); writeFileSync(join(pasta, 'roda.py'), RODA)
    const n = Object.entries(arquivos).filter(([a]) => /test_\w+\.py$/.test(a)).reduce((s, [, t]) => s + [...t.matchAll(/^def test_/gm)].length, 0)
    assert.equal(roda('python3', ['-B', 'roda.py']).trim(), `${n} passaram`)
  } else {
    const n = [...arquivos[p.teste.arquivo].matchAll(/^test\(/gm)].length, saida = roda('node', ['--test', '--test-reporter=tap', p.teste.arquivo])
    assert.ok(saida.includes(`# pass ${n}\n`) && saida.includes('# fail 0'), saida)
    for (const a of Object.keys(arquivos)) if (/\.js$/.test(a)) roda('node', ['--check', a])
  }
  rmSync(pasta, { recursive: true })
}
function pastas() {
  const raiz = mkdtempSync(join(tmpdir(), 'pastas-'))
  try {
    for (const p of Object.values(PROJETOS)) {
      if (process.argv[3] && p.id !== process.argv[3]) continue
      const mudam = p.recursos.filter((r) => r.mudancas.length), visto = new Set()
      let combinacoes = 0
      for (const r of p.recursos) if (!r.mudancas.length) assert.ok(r.feito(p.arquivos), `${p.id}/${r.id} devia já estar feito`)
      const provar = (arquivos, o) => {
        combinacoes++
        const chave = JSON.stringify(Object.entries(arquivos).sort()); if (visto.has(chave)) return; visto.add(chave)
        try { rodarPasta(p, arquivos, raiz) } catch (e) { throw new Error(`${p.id}: ${o.join(' > ') || 'como nasce'}\n${e.stdout ?? ''}${e.stderr ?? e.message}`) }
      }
      provar(p.arquivos, [])
      const provadas = new Set()
      for (const ordem of ordens(mudam)) {
        const arquivos = { ...p.arquivos }, ate = []
        for (const r of ordem) {
          assert.ok(!r.feito(arquivos), `${p.id}/${r.id} já dizia feito`)
          for (const a of r.ler) assert.ok(a in arquivos, `${p.id}/${r.id} lê ${a}, que não existe`)
          for (const m of r.mudancas) {
            const antes = arquivos[m.arquivo] ?? ''
            arquivos[m.arquivo] = m.aplicar(antes)
            assert.notEqual(arquivos[m.arquivo], antes, `${p.id}/${r.id} não mudou ${m.arquivo}`)
            assert.equal(m.aplicar(arquivos[m.arquivo]), arquivos[m.arquivo], `${p.id}/${r.id} repetiu a mudança em ${m.arquivo}`)
          }
          assert.ok(r.feito(arquivos), `${p.id}/${r.id} não ficou feito`)
          ate.push(r.id)
          if (!provadas.has(ate.join())) { provadas.add(ate.join()); provar({ ...arquivos }, ate) }
        }
      }
      console.log(`${p.id}: ${combinacoes} estados, ${visto.size} diferentes, testes passando em todos`)
    }
    // Os números da conversa que abre o exemplo.
    const { arquivos, recursos } = PROJETOS.loja, novos = { ...arquivos }, conta = {}
    for (const m of recursos.find((r) => r.id === 'cupom').mudancas) { novos[m.arquivo] = m.aplicar(novos[m.arquivo] ?? ''); const n = contar(diff(arquivos[m.arquivo] ?? '', novos[m.arquivo])); conta[m.arquivo] = `+${n.entram} -${n.saem}` }
    assert.deepEqual(conta, { 'loja/cupons.py': '+26 -0', 'loja/carrinho.py': '+6 -1', 'templates/carrinho.html': '+9 -2', 'testes/test_cupons.py': '+48 -0' })
    console.log('cupom: 4 arquivos, +89 -3')
  } finally { rmSync(raiz, { recursive: true, force: true }) }
}

// ---------------------------------------------------------------- as telas

function textos() {
  const arquivos = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? arquivos(join(d, e.name)) : [join(d, e.name)]))
  const todos = arquivos(DIST), lidos = todos.filter((a) => /\.(js|css|html|svg)$/.test(a)).map((a) => [a, readFileSync(a, 'utf8')])
  for (const [a, t] of lidos) {
    for (const [nome, re] of [['travessão', /[\u2013\u2014]/], ['emoji', /[\u{1f300}-\u{1faff}\u2600-\u26ff]/u], ['caminho local', /\/home\/|\/Users\//], ['nome real', /\beita\b/i]]) { const i = t.search(re); assert.ok(i < 0, `${nome} em ${a}: ${t.slice(Math.max(0, i - 40), i + 40)}`) }
    const fora = [...t.matchAll(/https?:\/\/[^\s"'`)<]+/g)].map((m) => m[0]).filter((u) => !/^http:\/\/www\.w3\.org\/|^https:\/\/github\.com\/VictorMenegate\/vitral/.test(u))
    assert.deepEqual(fora, [], `endereço de fora em ${a}`)
    if (a.endsWith('.html')) assert.ok(!/(src|href)="\//.test(t), 'caminho absoluto no index.html')
  }
  console.log(`build: ${todos.length} arquivos, sem travessão, emoji, caminho local nem endereço de fora`)
}

async function telas() {
  const molde = process.env.PLAYWRIGHT ?? fileURLToPath(new URL('../../../../_molde/package.json', import.meta.url)), cache = join(homedir(), '.cache/ms-playwright')
  const chrome = process.env.CHROME ?? readdirSync(cache).filter((x) => x.startsWith('chromium_headless_shell-')).sort().map((x) => join(cache, x, 'chrome-headless-shell-linux64/chrome-headless-shell')).findLast((x) => existsSync(x))
  const { chromium } = createRequire(molde)('playwright-core')
  const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' }
  // Numa subpasta, como no site: caminho que não for relativo quebra aqui.
  const srv = createServer((q, r) => {
    const p = new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html')
    try { const b = readFileSync(join(DIST, p.replace(/^\/exemplos\/vitral\//, ''))); if (!p.startsWith('/exemplos/vitral/')) throw 0; r.writeHead(200, { 'content-type': TIPOS[extname(p)] ?? 'application/octet-stream' }); r.end(b) } catch { r.writeHead(404); r.end() }
  })
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok))
  const casa = `http://127.0.0.1:${srv.address().port}/`, nav = await chromium.launch({ executablePath: chrome })
  const abrir = async (op, problemas) => {
    const c = await nav.newContext({ viewport: { width: 1280, height: 720 }, ...op }), p = await c.newPage()
    p.setDefaultTimeout(15000)
    p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problemas.push(m.text())); p.on('pageerror', (e) => problemas.push(e.stack))
    p.on('request', (q) => q.url().startsWith(casa) || q.url().startsWith('data:') || problemas.push(`pedido para fora: ${q.url()}`)); p.on('response', (r) => r.status() >= 400 && problemas.push(`${r.status()} ${r.url()}`))
    await p.goto(casa + 'exemplos/vitral/'); await p.waitForFunction(() => window.__pronto === true)
    return p
  }
  const texto = (p, s) => p.locator(s).first().innerText()
  const tem = (p, s, t) => p.waitForFunction(([s, t]) => [...document.querySelectorAll(s)].some((e) => e.textContent.includes(t)), [s, t])
  // Parou de verdade: três leituras seguidas sem trilha viva e sem o botão de parar.
  const parou = (p) => p.waitForFunction(() => { window.__quieto = document.querySelector('.painel .vivo, .envia.para') ? 0 : (window.__quieto ?? 0) + 1; return window.__quieto > 3 && ((window.__quieto = 0), true) }, null, { polling: 100 })
  const mandar = async (p, t, onde = '.painel textarea') => { await p.locator(onde).first().fill(t); await p.locator(onde).first().press('Enter') }
  const conferir = async (nome, op, f) => {
    if (process.argv[3] && !process.argv.slice(3).some((x) => nome.includes(x))) return
    const problemas = [], p = await abrir(op, problemas), de = Date.now()
    try { await f(p) } catch (e) { await p.screenshot({ path: join(tmpdir(), 'conferir-falhou.png') }); throw new Error(`${nome}: ${e.message}\nfoto em ${join(tmpdir(), 'conferir-falhou.png')}`) }
    assert.deepEqual(problemas, [], nome); await p.context().close(); console.log(`${nome}: certo (${((Date.now() - de) / 1000).toFixed(1)} s)`)
  }
  const fluxos = [
    ['mensagem, trilha, permissão e resposta aos poucos', {}, async (p) => {
      await mandar(p, 'Mostre o preço por unidade'); await tem(p, '.b-voce', 'Mostre o preço por unidade'); await parou(p)
      await mandar(p, 'O cupom só vale em compra a partir de R$ 80')
      await p.waitForSelector('.passo'); await p.waitForSelector('.cartao')
      assert.match(await texto(p, '.cartao'), /pytest testes\/test_cupons\.py/); await p.click('[data-sim]')
      const tamanhos = await p.evaluate(() => new Promise((ok) => { const l = [], t = setInterval(() => { const e = [...document.querySelectorAll('.painel .b-texto, .painel .texto')].at(-1); if (e) l.push(e.textContent.length); if (l.length > 2 && !document.querySelector('.vivo')) { clearInterval(t); ok(l) } }, 60) }))
      assert.ok(new Set(tamanhos).size > 5, `a resposta não veio aos poucos: ${tamanhos}`)
    }],
    ['negar, explicar e parar', {}, async (p) => {
      await mandar(p, 'Roda os testes'); await p.waitForSelector('.cartao'); await p.click('[data-nao]'); await parou(p); assert.equal(await p.locator('.cartao').count(), 0); await tem(p, '.painel', 'não rodei')
      await mandar(p, 'Roda os testes'); await p.waitForSelector('.cartao'); await mandar(p, 'agora não, estou no meio de outra coisa'); await parou(p); await tem(p, '.b-voce', 'estou no meio de outra coisa')
      await mandar(p, 'Explica como o projeto funciona'); await p.waitForSelector('.vivo'); await p.keyboard.press('Escape'); await parou(p); await tem(p, '.b-parado', 'Você parou')
    }],
    ['revisar mudanças, desfazer e refazer', {}, async (p) => {
      assert.match((await texto(p, '.mudancas')).replace(/\s+/g, ' '), /4 arquivos \+89 -3/); await p.click('.mudancas')
      await p.locator('.dado-caixa .dado', { hasText: 'carrinho.py' }).click(); await p.waitForSelector('.diff-miolo .d-entra')
      assert.equal(await p.locator('.direita .d-entra').count(), 6); assert.equal(await p.locator('.direita .d-sai').count(), 1)
      await p.locator('.arquivo-barra .b', { hasText: 'Desfazer' }).click(); await tem(p, '.mudancas', '3 arquivos')
      await p.locator('.aviso button', { hasText: 'Refazer' }).click(); await tem(p, '.mudancas', '4 arquivos')
    }],
    ['abas, lado a lado e lista', {}, async (p) => {
      const ativa = () => p.locator('.aba[aria-selected=true]').first().innerText()
      assert.match(await ativa(), /Cupom/); await p.click('.linha[data-chat]:has-text("Frete grátis")'); assert.match(await ativa(), /Frete/)
      await p.locator('.linha[data-chat]', { hasText: 'Página do produto' }).click({ modifiers: ['Control'] }); assert.equal(await p.locator('.painel').count(), 2)
      await p.keyboard.press('Control+w'); await p.waitForFunction(() => document.querySelectorAll('.painel').length === 1)
      await p.locator('.grupo-nome', { hasText: 'Hoje' }).click(); assert.equal(await p.locator('.linha[data-chat]', { hasText: 'Exportar pedidos' }).count(), 0)
      await p.keyboard.press('Control+k'); await p.keyboard.type('acesso'); await tem(p, '.nada', 'Nada com'); await p.locator('.busca input').fill('rastreio'); assert.equal(await p.locator('.linha[data-chat]').count(), 1)
      await p.keyboard.press('Enter'); assert.match(await ativa(), /Aviso quando/)
    }],
    ['novo chat e várias conversas ao mesmo tempo', {}, async (p) => {
      await mandar(p, 'Roda os testes'); await p.waitForSelector('.cartao')
      await p.keyboard.press('Control+n'); await p.waitForSelector('.painel textarea:focus'); assert.equal(await p.locator('.cartao').count(), 0)
      await mandar(p, 'Explica como o projeto funciona'); await p.waitForSelector('.vivo')
      await p.locator('.linha[data-chat]', { hasText: 'Página do produto' }).click(); await mandar(p, 'Explica como o projeto funciona'); await p.waitForSelector('.vivo')
      assert.ok(await p.locator('.linha-hora[data-desde]').count() >= 2, 'duas deviam estar trabalhando'); await tem(p, '.grupo-topo', 'Esperando você')
      await p.keyboard.press('Control+g'); await p.waitForSelector('.cartao'); await p.click('[data-sim]'); await parou(p); await tem(p, '.painel', 'passa')
    }],
    ['canal: sem nome e com @nome', {}, async (p) => {
      await p.click('.tela[data-tela=bots]'); await p.click('[data-item=lancamento]'); const antes = await p.locator('.fala').count()
      const quieto = (n) => p.waitForFunction((n) => { const l = [...document.querySelectorAll('.fala')]; return l.length >= n && l.at(-1).textContent.length > 30 && !document.querySelector('.fala.viva, .fala .pontos') }, n)
      await mandar(p, 'O que falta para sexta?', '.sala textarea'); await quieto(antes + 2); await tem(p, '.fala', 'ligar o cupom')
      await mandar(p, '@Revisão os testes passam?', '.sala textarea'); await quieto(antes + 4); await tem(p, '.fala', 'os 10 testes passam')
    }],
    ['fluxo: roda, espera aprovar e mostra cada resposta', {}, async (p) => {
      await p.click('.tela[data-tela=bots]'); await p.click('[data-item=relatorio]')
      await p.locator('.fluxo button', { hasText: 'Rodar agora' }).click(); await p.waitForSelector('.etapa[data-estado=rodando]')
      await p.locator('.fluxo-botoes button', { hasText: 'Aprovar' }).click(); await p.waitForFunction(() => document.querySelector('.fluxo header p').textContent === 'Terminou')
      assert.deepEqual(await p.locator('.etapa').evaluateAll((l) => l.map((e) => e.dataset.estado)), ['feita', 'feita', 'feita', 'pulada'])
      for (const t of ['Receita de R$ 48.210 (+12%)', 'Pedidos e pagamentos batem', 'O jogo de canecas liderou de novo']) await tem(p, '.etapa', t)
    }],
    ['ideia vira chat', {}, async (p) => {
      await p.click('.tela[data-tela=ideias]'); await p.fill('.anota input', 'lista de presentes'); await p.keyboard.press('Enter'); await tem(p, '.cartao-ideia h4', 'Lista de presentes')
      await p.locator('.cartao-ideia', { hasText: 'Lista de presentes' }).locator('.b.fantasma').click(); await p.waitForSelector('.painel textarea'); assert.match(await p.inputValue('.painel textarea'), /Lista de presentes/)
    }],
    ['celular: gaveta, conversa e nada saindo da tela', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }, async (p) => {
      const cabe = async (onde) => assert.equal(await p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('.fluxo-corpo, .sala, .painel, .quadro')].map((e) => e.scrollWidth))), 390, `${onde} passa da largura`)
      await cabe('a conversa'); assert.equal(await p.evaluate(() => document.body.classList.contains('gaveta')), false)
      for (const item of ['lancamento', 'relatorio']) { await p.locator('[aria-label^="Mostrar a lista"]:visible').first().tap(); await p.waitForSelector('body.gaveta'); if (item === 'lancamento') await p.tap('.tela[data-tela=bots]'); await p.tap(`[data-item=${item}]`); await p.waitForSelector('body:not(.gaveta)'); await cabe(item) }
      await p.locator('[aria-label^="Mostrar a lista"]:visible').first().tap(); await p.tap('.tela[data-tela=conversas]'); await p.locator('.linha[data-chat]', { hasText: 'SEO' }).tap(); await tem(p, '.painel', 'dados estruturados')
      assert.equal(await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getTiming().iterations === Infinity).length), 0, 'animação sem fim com movimento reduzido')
    }],
  ]
  const vigia = setTimeout(() => { console.error('tempo esgotado'); process.exit(2) }, 170_000)
  try {
    for (const x of fluxos) await conferir(...x)
  } finally { clearTimeout(vigia); await nav.close(); srv.close() }
}

try {
  if (qual !== 'telas') pastas()
  if (qual !== 'pastas') { textos(); await telas() }
  console.log('tudo certo')
} catch (e) { console.error(e.message ?? e); process.exitCode = 1 }
