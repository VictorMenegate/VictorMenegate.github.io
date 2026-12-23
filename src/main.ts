import '@fontsource/im-fell-double-pica/latin-400.css'
import '@fontsource/im-fell-double-pica/latin-400-italic.css'
import '@fontsource/alegreya-sans/latin-400.css'
import '@fontsource/alegreya-sans/latin-500.css'
import './estilo.css'
import { tituloDe } from './cabeca.ts'
import { abrirExemplo, adiantarExemplo, fecharExemplo, pintarFaixa } from './exemplo.ts'
import { idade } from './eu.ts'
import type { Motor, Quadro } from './motor.ts'
import { CeuCaiu, criarCeu } from './ceu/ceu.ts'
import { esconderPrevia, mostrarPrevia, porPrevia, previaDe } from './previa.ts'
import { PROJETOS, REGIOES, projeto } from './projetos.ts'
import { deAntes, escreverRota, lerCaminho, rotaDaBusca, type Rota } from './rota.ts'
import { pincelada, rasgo } from './tinta.ts'

declare global { interface Window { __pronto?: boolean; __duracao?: number; __motor?: Motor } }

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const corpo = document.body
let canvas = $<HTMLCanvasElement>('#ceu')
const busca = new URLSearchParams(location.search)
const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
const lembra = (o: string) => { try { localStorage.setItem(o, '1') } catch { /* navegação privada */ } }, jaFez = (o: string) => { try { return !!localStorage.getItem(o) } catch { return false } }
$('[data-idade]').textContent = String(idade(new Date()))

// Papel e tinta da interface
function recortar() {
  $('#sobre').style.clipPath = rasgo({ cima: true, direita: true, baixo: true, esquerda: true }, 33, 6)
  $('.exemplo-barra').style.clipPath = rasgo({ baixo: true }, 8, 6)
}
recortar()
addEventListener('resize', recortar)
for (const g of document.querySelectorAll<HTMLElement>('.grupo')) {
  g.style.setProperty('--amostra', pincelada(REGIOES.find((r) => r.id === g.dataset.regiao)!.cor, 150, 30, g.dataset.regiao!.length * 7, 1.2))
}

// Nomes sobre o céu
const nomes = new Map([...document.querySelectorAll<HTMLAnchorElement>('.nome')].map((n) => [n.dataset.id!, n]))
const nomesRegiao = [...document.querySelectorAll<HTMLElement>('.regiao-nome')].map((s) => [s, { x: Number(s.dataset.x), y: Number(s.dataset.y) }] as const)
/** largura de cada nome, medida quando a letra chega */
const larguras = new Map([...nomes].map(([id]) => [id, 120]))
const medeNomes = () => { for (const [id, n] of nomes) larguras.set(id, n.offsetWidth || 120) }
document.fonts.ready.then(medeNomes); addEventListener('resize', medeNomes)
let vivo: string | null = null, nomesNaTela = true

const cargo = $('#cargo')
let cargoNaTela = false
/** na subida, o que eu faço fica embaixo do nome pintado, cresce e some junto com ele */
function porCargo({ nome }: Quadro) {
  const forca = nome?.forca ?? 0
  if (forca > .004) { cargo.style.opacity = forca.toFixed(3); cargo.style.transform = `translate(-50%, ${nome!.base.toFixed(1)}px) scale(${nome!.escala.toFixed(4)})`; cargoNaTela = true }
  else if (cargoNaTela) { cargo.style.opacity = '0'; cargoNaTela = false }
}

function porNomes(q: Quadro) {
  if (rota.tela !== 'ceu' || q.subida <= .985) { if (nomesNaTela) for (const s of [...nomes.values(), ...nomesRegiao.map(([s]) => s)]) s.classList.remove('vista', 'viva'); nomesNaTela = false; return }
  const w = innerWidth, h = innerHeight, longe = q.zoom <= .68; nomesNaTela = true
  // com a dica no pé da tela, nenhum nome desce até ela
  const pe = h - (corpo.classList.contains('ensina') ? 106 : w < 760 ? 74 : 26)
  for (const p of PROJETOS) {
    const l = q.lugar(p.id), n = nomes.get(p.id)!, meio = larguras.get(p.id)! / 2 + 6, dentro = l.frente && l.x > -120 && l.x < w + 120 && l.base > -40 && l.base < h + 60
    const vista = dentro && !longe && l.x > meio && l.x < w - meio && l.base > 56 && l.base < pe, viva = dentro && p.id === vivo
    n.classList.toggle('vista', vista); n.classList.toggle('viva', viva)
    if (vista || viva) n.style.transform = `translate(${l.x.toFixed(1)}px, ${(l.base + 4).toFixed(1)}px) translateX(-50%)`
    if (p.id === previaDe()) porPrevia(l)
  }
  for (const [s, meio] of nomesRegiao) {
    const l = longe ? q.ponto(meio) : null, cabe = !!l?.frente && l.x > -200 && l.x < w + 200
    s.classList.toggle('vista', cabe)
    if (cabe) s.style.transform = `translate(${l!.x.toFixed(1)}px, ${l!.y.toFixed(1)}px) translate(-50%, -50%)`
  }
}

// Céu
let motor: Motor | null = null
let rota: Rota = { tela: 'ceu' }
/** de onde se entrou no projeto, para saber para onde voltar */
let origem: 'ceu' | 'indice' = 'ceu'
let chegada = 0
const pular = $<HTMLButtonElement>('#pular')

/** Os projetos e o Sobre entram na página aos pedaços, nas folgas, depois que o céu parou: até lá nada deles disputa a rede e o processador com ele. Quem abriu direto num deles já o tem na tela. */
const guardados = [...document.querySelectorAll<HTMLElement>('.guarda-indice .grupo, .guarda-sobre #sobre > *')]
for (const g of guardados) g.hidden = true
document.documentElement.classList.remove('guarda-indice', 'guarda-sobre')
const naFolga = (f: () => void) => { if ('requestIdleCallback' in window) requestIdleCallback(f); else setTimeout(f, 150) }
/** `ja`: alguém abriu a página antes, e ela entra inteira de uma vez */
function trazPaginas(ja?: 'indice' | 'sobre') {
  if (!guardados.length) return
  if (!ja) { naFolga(() => { const g = guardados.shift(); if (g) g.hidden = false; trazPaginas() }); return }
  const pagina = $('#' + ja), dela = guardados.filter((g) => pagina.contains(g))
  for (const g of dela) { g.hidden = false; guardados.splice(guardados.indexOf(g), 1) }
  if (dela.length) void pagina.offsetHeight
}

function semCeu() {
  motor = null; trazPaginas('indice'); trazPaginas(); document.documentElement.classList.remove('sobe')
  corpo.classList.add('sem-ceu')
  $('#indice').inert = false
  window.__pronto = true
}

/** põe um planeta em destaque: acende, mostra o nome e a prévia */
function destacar(id: string | null, comPrevia = true) {
  vivo = id
  if (id) void adiantarExemplo(id)
  if (id && comPrevia) mostrarPrevia(id); else if (!id) esconderPrevia()
}

const ligarCeu = (sim: boolean) => motor?.ligar(sim && !document.hidden)
/** o céu só trabalha quando aparece: com o exemplo aberto por cima, para */
const ceuAparece = () => rota.tela !== 'projeto' || origem === 'ceu' && !corpo.classList.contains('chegou')
/** atrás do índice ele é só fundo */
const ceuCalmo = () => rota.tela === 'indice' || rota.tela === 'projeto' && origem === 'indice'

/** avisa quem espera o exemplo carregar */
let exemploNaTela = () => {}
/** entra no planeta: o céu mergulha até ele cobrir a tela, e o exemplo se abre do meio dele */
function entrar(id: string, direto: boolean) {
  void adiantarExemplo(id)
  const seg = origem === 'ceu' ? motor?.ir(id, direto) ?? 0 : 0, vez = ++chegada
  if (origem === 'ceu') ligarCeu(true)
  const abre = () => {
    if (vez !== chegada || rota.tela !== 'projeto') return
    // o app do exemplo divide a página com o céu: enquanto ele monta, o céu já cheio do planeta fica parado
    corpo.classList.add('chegou'); ligarCeu(false)
    abrirExemplo(id, () => { if (vez === chegada) { window.__pronto = true; exemploNaTela() } })
    $('#exemplo-nome').focus({ preventScroll: true })
  }
  if (direto || !motor) abre(); else setTimeout(abre, Math.max(0, seg * 1000 - 40))
}

/** A placa de vídeo caiu (driver reiniciado, volta do descanso): monta o céu de novo numa tela limpa, sem mexer no resto da página. */
let quedas = 0
function remontar() {
  motor = null
  if (++quedas > 3) { semCeu(); return }
  const nova = canvas.cloneNode() as HTMLCanvasElement
  nova.className = ''; canvas.replaceWith(nova); canvas = nova
  setTimeout(comecar, 350 * quedas)
}

function aplicar(nova: Rota, imediato = false) {
  const antes = rota
  rota = nova
  if (nova.tela === 'sobre' || nova.tela === 'indice') trazPaginas(nova.tela)
  corpo.dataset.tela = nova.tela
  destacar(null)
  if (nova.tela === 'projeto') {
    if (antes.tela !== 'projeto') origem = antes.tela === 'indice' || corpo.classList.contains('sem-ceu') ? 'indice' : 'ceu'
    corpo.dataset.origem = origem
    pintarFaixa(nova.id, origem === 'indice' ? 'Voltar aos projetos' : 'Voltar ao céu')
    if (antes.tela === 'projeto') { fecharExemplo(); corpo.classList.remove('chegou') }
    entrar(nova.id, imediato || parado || origem === 'indice')
  } else {
    chegada++; corpo.classList.remove('chegou'); fecharExemplo(); exemploNaTela()
    ligarCeu(true); motor?.soltar()
  }
  motor?.calmo(ceuCalmo(), imediato)
  for (const [s, ligado] of [['#sobre', nova.tela === 'sobre'], ['#indice', nova.tela === 'indice' || corpo.classList.contains('sem-ceu') && nova.tela === 'ceu'], ['#exemplo', nova.tela === 'projeto'], ['#palco', nova.tela === 'ceu'], ['#topo', nova.tela === 'ceu']] as const) $(s).inert = !ligado
  document.title = tituloDe(nova)
  if (imediato) return
  if (nova.tela === 'sobre') $('#sobre-titulo').focus({ preventScroll: true })
  else if (nova.tela === 'indice') $('#indice-titulo').focus({ preventScroll: true })
  else if (nova.tela === 'ceu' && antes.tela === 'projeto') nomes.get(antes.id)?.focus({ preventScroll: true })
}

/** a tela do endereço de agora. Link de antes, com #, e endereço que não existe viram o certo */
function daqui(): Rota {
  const velha = deAntes(location.hash), r = velha ?? lerCaminho(location.pathname) ?? { tela: 'ceu' }, certo = escreverRota(r)
  if (velha || location.pathname !== certo) history.replaceState(null, '', certo + location.search)
  return r
}
const mudar = (r: Rota) => { if (corpo.classList.contains('subindo')) { chegou(); motor?.chegar(false) } aplicar(r) }
const ir = (r: Rota) => { const onde = escreverRota(r); if (location.pathname !== onde) history.pushState(null, '', onde); mudar(r) }
const fechar = () => ir({ tela: rota.tela === 'projeto' ? origem : 'ceu' })

addEventListener('popstate', () => mudar(daqui()))
addEventListener('hashchange', () => { if (deAntes(location.hash)) mudar(daqui()) })
addEventListener('click', (e) => {
  const alvo = e.target as HTMLElement, link = alvo.closest('a')
  // os links daqui trocam de tela sem recarregar; com Ctrl, abrem em outra aba como qualquer link
  if (link && !link.target && link.origin === location.origin && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) {
    const r = lerCaminho(link.pathname)
    if (r) { e.preventDefault(); ir(r); return }
  }
  // com o Sobre aberto o palco fica inerte, e o clique no céu chega no corpo da página
  if (alvo.closest('[data-fechar]') || (rota.tela === 'sobre' && (alvo === corpo || alvo === document.documentElement))) fechar()
})
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (corpo.classList.contains('subindo')) motor?.chegar(true); else if (rota.tela !== 'ceu') fechar(); else destacar(null); return }
  if (rota.tela !== 'ceu' || !motor || e.ctrlKey || e.metaKey || e.altKey) return
  const passo = 120, seta: Record<string, [number, number]> = { ArrowLeft: [passo, 0], ArrowRight: [-passo, 0], ArrowUp: [0, passo], ArrowDown: [0, -passo] }
  if (seta[e.key]) { e.preventDefault(); motor.mover(...seta[e.key]) }
  else if (e.key === '+' || e.key === '=') motor.aproximar(1.3)
  else if (e.key === '-') motor.aproximar(1 / 1.3)
})
document.addEventListener('visibilitychange', () => ligarCeu(ceuAparece()))
addEventListener('resize', () => { if (rota.tela === 'projeto' && origem === 'ceu') motor?.ir(rota.id, true) })
const indice = $('#indice')
indice.addEventListener('scroll', () => motor?.rolar(indice.scrollTop), { passive: true })
for (const [id, n] of nomes) {
  n.addEventListener('focus', () => { if (n.matches(':focus-visible')) { destacar(id); motor?.mostrar(id); motor?.realce(id) } })
  n.addEventListener('blur', () => { if (vivo === id) { destacar(null); motor?.realce(null) } })
  n.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { destacar(id); motor?.realce(id) } })
  n.addEventListener('pointerleave', (e) => { if (vivo === id && e.pointerType === 'mouse') { destacar(null); motor?.realce(null) } })
}
/** a subida acabou, ou a pessoa já foi para outra página */
function chegou() { corpo.classList.remove('subindo'); pular.hidden = true; lembra('subiu'); if (!jaFez('girou')) corpo.classList.add('ensina') }
const sobe = () => { corpo.classList.add('subindo'); pular.hidden = false }
pular.addEventListener('click', () => motor?.chegar(true))
$('#rever').addEventListener('click', async () => { destacar(null); await motor?.subir(); if (!motor?.leve) sobe() })

let montou = false
async function comecar() {
  const t = busca.get('t'), direto = rotaDaBusca(location.search), denovo = montou
  const subida = !denovo && document.documentElement.classList.contains('sobe')
  // a página aparece e já funciona enquanto o céu chega
  if (!denovo) {
    if (subida) sobe()
    aplicar(direto ?? daqui(), true)
    // quem abriu direto num projeto quer ver o projeto: o céu, que fica atrás, só começa depois dele
    if (rota.tela === 'projeto') await new Promise<void>((ok) => { exemploNaTela = ok; setTimeout(ok, 4000) })
    await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)))
  }
  try {
    motor = await criarCeu(canvas, {
      quadro(q) { porCargo(q); porNomes(q); pular.classList.toggle('escuro', q.subida > 0.45); canvas.classList.add('pintou') },
      passar(id) { destacar(id); canvas.classList.toggle('aponta', !!id) },
      tocar(id) { if (rota.tela !== 'ceu') return; if (id) ir({ tela: 'projeto', id }); else destacar(null) },
      segurar(id) { destacar(id, false); mostrarPrevia(id, true); navigator.vibrate?.(12) },
      girou() { corpo.classList.remove('ensina'); lembra('girou') },
      chegou,
      parado() { if (rota.tela !== 'projeto') { window.__pronto = true; trazPaginas() } },
      perdido: remontar,
    }, { voar: subida, quieto: t !== null || busca.has('ceu') || busca.has('sobre') || !!direto })
  } catch (e) { if (e instanceof CeuCaiu) { remontar(); return } console.warn('Sem o céu, fica o índice.', e); semCeu(); aplicar(rota, true); return }
  window.__duracao = motor.duracao; montou = true
  if (motor.leve) $('#rever').hidden = true
  if (busca.has('ceu')) window.__motor = motor
  if (t !== null) { motor.congelar(Number(t)); return }
  if (subida && rota.tela === 'ceu') void motor.subir()
  else { chegou(); motor.chegar(false) }
  // quem chegou antes do céu já pode estar no índice ou dentro de um projeto
  motor.calmo(ceuCalmo(), true); if (rota.tela === 'projeto' && origem === 'ceu') motor.ir(rota.id, true); ligarCeu(ceuAparece())
  if (denovo) return
  const olha = busca.get('vista')?.split(',').map(Number)
  if (olha?.length === 3) motor.olhar(olha[0], olha[1], olha[2])
  if (busca.has('risca')) setTimeout(() => motor?.risca(Number(busca.get('risca'))), 400)
  const sobre = busca.get('sobre')
  if (sobre && projeto(sobre)) { motor.mostrar(sobre); destacar(sobre); motor.realce(sobre, true) }
}
comecar()
