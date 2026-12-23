// conferir.mjs: abre o build num navegador sem janela, sem placa, e passa pelos fluxos em 1360x800 e 390x790 com toque.
//   node scripts/conferir.mjs            as duas medidas
//   node scripts/conferir.mjs pc         só uma (pc ou celular); junte "capturas" para gravar imagens
//   node scripts/conferir.mjs capturas   também grava as imagens (FOTOS=pasta para as telas, CAPTURAS=pasta para as três do site)
// PLAYWRIGHT: um package.json de onde dê para achar o playwright-core. CHROME: o caminho do navegador.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIST = fileURLToPath(new URL('../../../public/exemplos/gastos-pessoais/', import.meta.url))
const fotografar = process.argv.includes('capturas')
const so = process.argv.find(a => a === 'pc' || a === 'celular')
const FOTOS = process.env.FOTOS ?? '/tmp/gastos-telas'
const CAPTURAS = process.env.CAPTURAS ?? '/tmp/gastos-capturas'
const { chromium } = createRequire(process.env.PLAYWRIGHT ?? fileURLToPath(new URL('../../../../_molde/package.json', import.meta.url)))('playwright-core')
const CHROME = process.env.CHROME ?? join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-linux64/chrome-headless-shell')

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' }
const servidor = createServer((req, res) => {
  const caminho = join(DIST, new URL(req.url, 'http://x').pathname.replace(/\/$/, '/index.html'))
  if (!caminho.startsWith(DIST) || !existsSync(caminho)) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] ?? 'application/octet-stream' }).end(readFileSync(caminho))
})
await new Promise(r => servidor.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${servidor.address().port}/`

const navegador = await chromium.launch({ executablePath: CHROME, args: ['--disable-gpu'] })
const limite = setTimeout(() => { console.error('passou do tempo'); process.exit(1) }, 95_000)
const dinheiro = t => Number(t.replace(/[^\d,-]/g, '').replace(',', '.'))

try {
  for (const [nome, w, h] of [['pc', 1360, 800], ['celular', 390, 790]].filter(([n]) => !so || n === so)) {
    const toque = w < 800
    const contexto = await navegador.newContext({ viewport: { width: w, height: h }, hasTouch: toque, isMobile: toque, locale: 'pt-BR' })
    const p = await contexto.newPage()
    p.setDefaultTimeout(8000)
    const erros = [], fora = []
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') erros.push(m.text()) })
    p.on('pageerror', e => erros.push(e.message))
    p.on('request', r => { if (!r.url().startsWith(BASE) && !r.url().startsWith('data:')) fora.push(r.url()) })
    if (fotografar) mkdirSync(FOTOS, { recursive: true })

    const esperar = ms => p.waitForTimeout(ms)
    const pronta = async () => { await p.waitForFunction(() => !document.querySelector('[aria-busy="true"]')); await esperar(500) }
    const ir = async rota => { await p.evaluate(r => { location.hash = r }, rota); await esperar(150); await pronta() }
    const conferirTela = async onde => {
      const r = await p.evaluate(() => {
        const vistos = [...document.querySelectorAll('button, a[href], input, select')].filter(e => e.checkVisibility({ checkOpacity: true }) && e.getBoundingClientRect().width)
        return {
          lateral: document.documentElement.scrollWidth - innerWidth,
          largos: [...document.querySelectorAll('body *')].filter(e => e.checkVisibility() && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.overflow-hidden, .overflow-x-auto')).slice(0, 3).map(e => e.className.toString().slice(0, 60)),
          pequenos: innerWidth < 800 ? vistos.filter(e => e.type !== 'file' && (e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5))
            .map(e => `${e.tagName} "${(e.getAttribute('aria-label') || e.textContent || e.getAttribute('placeholder') || '').trim().slice(0, 25)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`) : [],
          travessao: document.body.innerText.includes('\u2014'),
        }
      })
      assert.ok(r.lateral <= 0, `${nome} ${onde}: rolagem lateral de ${r.lateral}px`)
      assert.deepEqual(r.largos, [], `${nome} ${onde}: passa da largura`)
      assert.deepEqual(r.pequenos, [], `${nome} ${onde}: alvos pequenos`)
      assert.ok(!r.travessao, `${nome} ${onde}: travessão na tela`)
      if (fotografar) await p.screenshot({ path: join(FOTOS, `${nome}-${onde}.png`), fullPage: !['inicio', 'extrato', 'novo-gasto', 'robo-confirmar', 'robo-salvo', 'acoes', 'mais'].includes(onde) })
    }
    const saldo = async () => dinheiro(await p.locator(toque ? '[data-anim="balance-value"]' : 'p.text-\\[52px\\]').innerText())
    const botao = (t, exato = true) => p.getByRole('button', { name: t, exact: exato }).filter({ visible: true }).first()

    await p.goto(BASE)
    await pronta()
    assert.equal(await p.title(), 'Gastos Pessoais')
    await conferirTela('inicio')
    if (fotografar && !toque) { await p.setViewportSize({ width: 1360, height: 860 }); await esperar(300); await p.screenshot({ path: join(CAPTURAS, 'inicio.png') }); await p.setViewportSize({ width: w, height: h }); await esperar(300) }
    for (const rota of ['transacoes', 'recorrentes', 'parcelados', 'orcamentos', 'metas', 'alertas', 'configuracoes']) {
      await ir('/' + rota)
      await conferirTela(rota)
    }

    // aba Conta e, no celular, os dois menus da barra de baixo
    await botao('Conta', false).click()
    await conferirTela('conta')
    if (toque) {
      await ir('/dashboard')
      await botao('Ações rápidas').click()
      await conferirTela('acoes')
      await p.getByRole('link', { name: 'Adicionar gasto' }).click()
      await p.getByRole('heading', { name: 'Nova transação' }).waitFor()
      await botao('Fechar').click()
      await botao('Mais').click()
      await conferirTela('mais')
      await p.getByRole('link', { name: 'Orçamentos' }).filter({ visible: true }).click()
      await p.getByText('5 categorias orçadas').waitFor()
    }

    // criar um gasto pelo formulário e ver o saldo mudar
    await ir('/dashboard')
    const antes = await saldo()
    await ir('/transacoes?action=gasto')
    await p.getByPlaceholder('Ex: Mercado, Salário...').fill('Teste da conferência')
    await p.getByPlaceholder('0,00').fill('100')
    await conferirTela('novo-gasto')
    await botao('Salvar').click()
    await p.getByText('Teste da conferência').waitFor()
    await ir('/dashboard')
    assert.equal(Math.round((antes - await saldo()) * 100), 10000, 'o saldo devia cair 100')

    // apagar e o saldo voltar
    await ir('/transacoes')
    await p.getByPlaceholder('Buscar...').fill('Teste da')
    await botao('Excluir').click()
    await botao('Confirmar').click()
    await p.getByText('Nenhuma transação encontrada').waitFor()
    await ir('/dashboard')
    assert.equal(await saldo(), antes)

    // conversar com o robô até o gasto aparecer no painel
    if (toque || w < 1200) await botao('Falar com o robô').click()
    const celular = p.locator('.celular')
    await celular.getByRole('button', { name: 'almoço 32,50' }).click()
    await celular.getByRole('button', { name: '📤 Gasto (Saída)' }).click()
    await celular.getByRole('button', { name: '⚡ Pix' }).click()
    await celular.getByRole('button', { name: '🍔 Alimentação' }).click()
    await celular.getByRole('button', { name: '✅ Sim, salvar' }).waitFor()
    await conferirTela('robo-confirmar')
    await celular.getByRole('button', { name: '✅ Sim, salvar' }).click()
    await celular.getByText('Salvo com sucesso!').waitFor()
    if (!toque) await p.locator('.aviso-novo').waitFor()
    await esperar(400)
    await conferirTela('robo-salvo')
    if (fotografar && !toque) { await p.setViewportSize({ width: 1360, height: 860 }); await esperar(300); await p.screenshot({ path: join(CAPTURAS, 'robo.png') }); await p.setViewportSize({ width: w, height: h }) }
    if (toque) { await botao('Ver no painel').click(); await p.locator('.aviso-novo').waitFor() }
    await pronta()
    assert.equal(Math.round((antes - await saldo()) * 100), 3250, 'o gasto do robô devia chegar no painel')
    assert.ok(await p.getByText('Almoço', { exact: true }).count() > 0)
    if (!toque) {
      // texto digitado, resumo e cancelamento
      await celular.getByLabel('Mensagem').fill('resumo'); await celular.getByLabel('Enviar').click()
      await celular.getByText(/Resumo de/).waitFor()
      await celular.getByLabel('Mensagem').fill('oi'); await celular.getByLabel('Enviar').click()
      await celular.getByText('Sou o assistente').waitFor()
      await celular.getByLabel('Mensagem').fill('aluguel 1.500'); await celular.getByLabel('Enviar').click()
      await celular.getByText('R$ 1.500,00').waitFor()
      await celular.getByRole('button', { name: '✖️ Cancelar' }).last().click()
      await celular.getByText('cancelei').waitFor()
      await celular.getByLabel('Fechar o celular').click()
    }

    // extrato de exemplo
    await ir('/transacoes?action=extrato')
    await botao('Usar um extrato de exemplo', false).click()
    await p.getByText('6 transações encontradas').waitFor()
    await esperar(600)
    await conferirTela('extrato')
    if (fotografar && !toque) { await p.setViewportSize({ width: 1360, height: 860 }); await p.evaluate(() => scrollTo(0, 176)); await esperar(400); await p.screenshot({ path: join(CAPTURAS, 'extrato.png') }); await p.setViewportSize({ width: w, height: h }) }
    await botao('Salvar 6').click()
    await p.getByText('Transações salvas!').waitFor()
    if (toque) await botao('Fechar').click()
    await ir('/transacoes')
    assert.ok(await p.getByText('Padaria Trigo Claro').count() > 0)

    // contribuir numa meta
    await ir('/metas')
    const cartao = p.locator('.card', { hasText: 'Viagem para o litoral' })
    await cartao.getByRole('button', { name: 'Contribuir' }).click()
    await p.getByPlaceholder('Valor').fill('150')
    await botao('Adicionar').click()
    await p.getByText('R$ 2.500,00').waitFor()

    // trocar a cor do app
    await ir('/configuracoes')
    await botao('Aparência', false).click()
    await botao('Verde', false).click()
    assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()), '#047857')
    await conferirTela('cor')
    await ir('/dashboard')
    await conferirTela('verde')

    // orçamento, recorrência, parcela e alertas
    await ir('/orcamentos')
    await p.getByText(/Excedido em/).first().waitFor()
    await ir('/parcelados')
    await botao('Pagar parcela').click()
    await botao('Confirmar').click()
    await ir('/alertas')
    await p.getByText('Orçamento ultrapassado: Lazer').waitFor()

    assert.deepEqual(erros, [], `${nome}: erros no console`)
    assert.deepEqual(fora, [], `${nome}: requisições para fora`)
    console.log(`${nome} ${w}x${h}: ok em ${Math.round(process.uptime())} s`)
    await contexto.close()
  }
} finally {
  clearTimeout(limite)
  await navegador.close()
  servidor.close()
}
