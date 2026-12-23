import '@fontsource/im-fell-double-pica/latin-400.css'
import '@fontsource/im-fell-double-pica/latin-400-italic.css'
import '@fontsource/alegreya-sans/latin-400.css'
import '@fontsource/alegreya-sans/latin-500.css'
import './estilo.css'
import { abrirExemplo, fecharExemplo } from './exemplo.ts'
import { pintarFicha } from './ficha.ts'
import type { Area, Motor, Quadro } from './motor.ts'
import { CeuCaiu, criarCeu } from './ceu/ceu.ts'
import { PROJETOS, REGIOES, projeto } from './projetos.ts'
import { escreverRota, lerRota, rotaDaBusca, type Rota } from './rota.ts'
import { pincelada, rasgo } from './tinta.ts'

declare global { interface Window { __pronto?: boolean; __duracao?: number } }

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const corpo = document.body
let canvas = $<HTMLCanvasElement>('#ceu')
const busca = new URLSearchParams(location.search)
const parado = matchMedia('(prefers-reduced-motion: reduce)').matches
const estreito = () => innerWidth <= 760
const memoria = { ler: () => { try { return localStorage.getItem('subiu') } catch { return null } }, gravar: () => { try { localStorage.setItem('subiu', '1') } catch { /* navegação privada */ } } }

// Papel e tinta da interface
function recortar() {
  $('#ficha').style.clipPath = estreito() ? rasgo({ cima: true }, 21, 7) : rasgo({ esquerda: true }, 21, 9)
  $('#sobre').style.clipPath = rasgo({ cima: true, direita: true, baixo: true, esquerda: true }, 33, 6)
  $('.exemplo-barra').style.clipPath = rasgo({ baixo: true }, 8, 6)
}
recortar()
addEventListener('resize', recortar)
$('#exemplo').style.setProperty('--mancha', pincelada('#2b55a8', 220, 160, 5, 1))
for (const g of document.querySelectorAll<HTMLElement>('.grupo')) {
  g.style.setProperty('--amostra', pincelada(REGIOES.find((r) => r.id === g.dataset.regiao)!.cor, 92, 30, g.dataset.regiao!.length * 7, 1))
}

// Nomes sobre o céu
const nomes = new Map([...document.querySelectorAll<HTMLAnchorElement>('.nome')].map((n) => [n.dataset.id!, n]))
const caixaRegioes = $('#nomes')
const nomesRegiao = new Map(REGIOES.filter((r) => r.id !== 'proprios').map((r) => {
  const s = document.createElement('span')
  s.className = 'regiao-nome'; s.textContent = r.nome; s.setAttribute('aria-hidden', 'true')
  caixaRegioes.append(s)
  return [r.id, s] as const
}))
/** metade da largura de cada nome, medida quando a letra chega */
const larguras = new Map([...nomes].map(([id]) => [id, 120]))
const medeNomes = () => { for (const [id, n] of nomes) larguras.set(id, n.offsetWidth || 120) }
medeNomes(); document.fonts.ready.then(medeNomes); addEventListener('resize', medeNomes)
let vivo: string | null = null

function porNomes(q: Quadro) {
  const naFicha = rota.tela === 'ficha' || rota.tela === 'exemplo', w = innerWidth, h = innerHeight
  const soma = new Map<string, [number, number, number]>()
  for (const p of PROJETOS) {
    const l = q.lugar(p.id), n = nomes.get(p.id)!
    const dentro = l.x > -120 && l.x < w + 120 && l.base > -40 && l.base < h + 60
    const acesa = !naFicha && q.subida > 0.985 && dentro
    const meio = larguras.get(p.id)! / 2 + 6
    n.classList.toggle('vista', acesa && l.tamanho > 118 && l.x > meio && l.x < w - meio && l.base < h - 26)
    n.classList.toggle('viva', acesa && p.id === vivo)
    if (dentro) n.style.transform = `translate(${l.x.toFixed(1)}px, ${(l.base + 6).toFixed(1)}px) translateX(-50%)`
    const s = soma.get(p.regiao) ?? [0, 0, 0]
    soma.set(p.regiao, [s[0] + l.x, s[1] + l.y, s[2] + 1])
    if (p.id === 'gestao-pedidos') longe = l.tamanho <= 118
  }
  for (const [id, s] of nomesRegiao) {
    const [x, y, n] = soma.get(id)!
    s.classList.toggle('vista', !naFicha && longe && q.subida > 0.985)
    s.style.transform = `translate(${(x / n).toFixed(1)}px, ${(y / n).toFixed(1)}px) translate(-50%, -50%)`
  }
}
let longe = false

// Céu
let motor: Motor | null = null
let rota: Rota = { tela: 'ceu' }
let origem: Rota = { tela: 'ceu' }
const pular = $<HTMLButtonElement>('#pular')

function semCeu() {
  motor = null
  corpo.classList.add('sem-ceu')
  $('#indice').inert = false
  window.__pronto = true
}

function areaDaFicha(): Area {
  if (estreito()) return { x: 0, y: 40, w: innerWidth, h: innerHeight * 0.32 - 30 }
  const f = $('#ficha').offsetWidth
  return { x: 0, y: 70, w: innerWidth - f, h: innerHeight - 130 }
}

/** leva o céu até onde a tela está */
function acertarCeu(imediato: boolean) {
  const fundo = rota.tela === 'exemplo' ? origem : rota
  if (fundo.tela === 'ficha') motor?.ir(fundo.id, areaDaFicha(), imediato || parado); else motor?.soltar()
  motor?.ligar(rota.tela !== 'exemplo' && rota.tela !== 'indice' && !document.hidden)
}

/** A placa de vídeo caiu (driver reiniciado, volta do descanso): monta o céu de novo numa tela limpa, sem mexer no resto da página. */
let quedas = 0
function remontar() {
  motor = null
  if (++quedas > 3) { semCeu(); return }
  const nova = canvas.cloneNode() as HTMLCanvasElement
  nova.style.background = '#131f63'; canvas.replaceWith(nova); canvas = nova
  setTimeout(comecar, 350 * quedas)
}

function aplicar(nova: Rota, imediato = false) {
  const antes = rota
  rota = nova
  if (nova.tela === 'exemplo' && antes.tela !== 'exemplo') origem = antes.tela === 'indice' ? antes : { tela: 'ficha', id: nova.id }
  const fundo = nova.tela === 'exemplo' ? origem : nova
  corpo.dataset.tela = nova.tela
  corpo.dataset.origem = fundo.tela
  if (fundo.tela === 'ficha') {
    pintarFicha(fundo.id)
  }
  acertarCeu(imediato)
  if (nova.tela === 'exemplo') abrirExemplo(nova.id, () => { if (rota.tela === 'exemplo') window.__pronto = true })
  else fecharExemplo()
  for (const [s, ligado] of [['#ficha', nova.tela === 'ficha'], ['#sobre', nova.tela === 'sobre'], ['#indice', nova.tela === 'indice' || corpo.classList.contains('sem-ceu') && nova.tela === 'ceu'], ['#exemplo', nova.tela === 'exemplo'], ['#palco', nova.tela === 'ceu'], ['#topo', nova.tela === 'ceu' || nova.tela === 'ficha']] as const) $(s).inert = !ligado
  document.title = nova.tela === 'ficha' || nova.tela === 'exemplo' ? `${projeto(nova.id)!.nome}, Victor Menegate` : 'Victor Menegate'
  if (imediato) return
  if (nova.tela === 'ficha') $('#ficha-nome').focus({ preventScroll: true })
  else if (nova.tela === 'sobre') $('#sobre-titulo').focus({ preventScroll: true })
  else if (nova.tela === 'indice') $('#indice-titulo').focus({ preventScroll: true })
  else if (nova.tela === 'exemplo') $('#exemplo-nome').focus({ preventScroll: true })
  else if (antes.tela === 'ficha') nomes.get(antes.id)?.focus({ preventScroll: true })
}

const ir = (r: Rota) => { const h = escreverRota(r); if (location.hash !== h) location.hash = h; else aplicar(r) }
const fechar = () => ir(rota.tela === 'exemplo' ? origem : { tela: 'ceu' })

addEventListener('hashchange', () => { if (corpo.classList.contains('subindo')) motor?.chegar(false); aplicar(lerRota(location.hash)) })
addEventListener('click', (e) => {
  const alvo = e.target as HTMLElement
  // com a ficha aberta o palco fica inerte, e o clique no céu chega no corpo da página
  if (alvo.closest('[data-fechar]') || ((rota.tela === 'ficha' || rota.tela === 'sobre') && (alvo === corpo || alvo === document.documentElement))) fechar()
})
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (corpo.classList.contains('subindo')) motor?.chegar(true); else if (rota.tela !== 'ceu') fechar(); return }
  if (rota.tela === 'ficha' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.altKey && !e.ctrlKey && !e.metaKey) {
    $<HTMLAnchorElement>(`.ficha-vizinhos a[rel=${e.key === 'ArrowRight' ? 'next' : 'prev'}]`).click(); return
  }
  if (rota.tela !== 'ceu' || !motor || e.ctrlKey || e.metaKey || e.altKey) return
  const passo = 120, seta: Record<string, [number, number]> = { ArrowLeft: [passo, 0], ArrowRight: [-passo, 0], ArrowUp: [0, passo], ArrowDown: [0, -passo] }
  if (seta[e.key]) { e.preventDefault(); motor.mover(...seta[e.key]) }
  else if (e.key === '+' || e.key === '=') motor.aproximar(1.3)
  else if (e.key === '-') motor.aproximar(1 / 1.3)
})
document.addEventListener('visibilitychange', () => motor?.ligar(!document.hidden && rota.tela !== 'exemplo' && rota.tela !== 'indice'))
addEventListener('resize', () => { if (rota.tela === 'ficha') motor?.ir(rota.id, areaDaFicha(), true) })
for (const [id, n] of nomes) {
  n.addEventListener('focus', () => { if (n.matches(':focus-visible')) { vivo = id; motor?.mostrar(id); motor?.realce(id) } })
  n.addEventListener('blur', () => { if (vivo === id) { vivo = null; motor?.realce(null) } })
  n.addEventListener('pointerenter', () => { vivo = id; motor?.realce(id) })
  n.addEventListener('pointerleave', () => { if (vivo === id) { vivo = null; motor?.realce(null) } })
}
pular.addEventListener('click', () => motor?.chegar(true))
$('#rever').addEventListener('click', () => { corpo.classList.add('subindo'); pular.hidden = false; motor?.subir() })

let montou = false
async function comecar() {
  const t = busca.get('t'), direto = rotaDaBusca(location.search), denovo = montou
  const inicial = direto ?? lerRota(location.hash)
  const semSubida = denovo || t === null && (busca.has('ceu') || busca.has('sobre') || inicial.tela !== 'ceu' || parado || !!memoria.ler())
  try {
    motor = await criarCeu(canvas, {
      quadro(q) { porNomes(q); pular.classList.toggle('escuro', q.subida > 0.45) },
      passar(id) { vivo = id; canvas.classList.toggle('aponta', !!id) },
      tocar(id) { if (id && rota.tela === 'ceu') ir({ tela: 'ficha', id }); else if (!id && rota.tela === 'ficha') fechar() },
      chegou() { corpo.classList.remove('subindo'); pular.hidden = true; memoria.gravar() },
      parado() { if (rota.tela !== 'exemplo') window.__pronto = true },
      perdido: remontar,
    }, { voar: !semSubida, quieto: t !== null || busca.has('ceu') || busca.has('sobre') || !!direto })
  } catch (e) { if (e instanceof CeuCaiu) { remontar(); return } console.warn('Sem WebGL2, fica o índice.', e); semCeu(); aplicar(inicial, true); return }
  window.__duracao = motor.duracao; montou = true
  if (denovo) { corpo.classList.remove('subindo'); pular.hidden = true; motor.chegar(false); acertarCeu(true); return }
  if (motor.leve) $('#rever').hidden = true
  if (t !== null) { corpo.classList.add('subindo'); aplicar({ tela: 'ceu' }, true); motor.congelar(Number(t)); return }
  if (semSubida) motor.chegar(false)
  else { corpo.classList.add('subindo'); pular.hidden = false; motor.subir() }
  aplicar(inicial, true)
  const olha = busca.get('vista')?.split(',').map(Number)
  if (olha?.length === 3) motor.olhar(olha[0], olha[1], olha[2])
  if (busca.has('risca')) setTimeout(() => motor?.risca(Number(busca.get('risca'))), 400)
  const sobre = busca.get('sobre')
  if (sobre && projeto(sobre)) { vivo = sobre; motor.mostrar(sobre); motor.realce(sobre, true) }
}
comecar()
