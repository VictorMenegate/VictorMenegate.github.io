import '@fontsource-variable/outfit/index.css'
import './estilo.css'
import { avancar, bloquear, cancelarPeloProfissional, comecar, conversar, desbloquear, encaixar, type Estado, type Fala, frasesProntas, proximoMarco, responder, type Resultado } from './conversa.ts'
import { NEGOCIOS, type NegocioId, ORDEM } from './negocios.ts'
import { acenderOpcao, desenharPainel, fecharFicha, ligarPainel, mostrarRelogio, NOME_DO_MARCO } from './painel.ts'
import { abrirConversa, digitando, escrever, ligarTelefone, mostrarProntas } from './telefone.ts'
import { diaDaData, type Dia, diaValido, type Instante } from './tempo.ts'
import { $, $$, botao, cria, pausa, semMovimento } from './util.ts'

/** Cada negócio guarda a própria conversa e a própria agenda enquanto a página está aberta. */
type Cena = { estado: Estado; falas: Fala[] }
const parametros = new URLSearchParams(location.search)

function hojeDeVerdade(): Dia {
  // ?dia=2026-12-23 fixa a data, para as capturas saírem iguais.
  const p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(parametros.get('dia') ?? ''), d = new Date()
  return (p && diaValido(Number(p[1]), Number(p[2]), Number(p[3]))) ?? diaDaData(d.getFullYear(), d.getMonth() + 1, d.getDate())
}
const nova = (id: NegocioId): Cena => ({ estado: comecar(id, hojeDeVerdade()), falas: [] })
const pedido = parametros.get('negocio') as NegocioId | null
let atual: NegocioId = pedido && ORDEM.includes(pedido) ? pedido : 'barbearia'
const cenas = new Map<NegocioId, Cena>()
const cena = () => { let c = cenas.get(atual); if (!c) cenas.set(atual, (c = nova(atual))); return c }

let fila = Promise.resolve(), andando = false
/** Uma coisa por vez no telefone: a resposta de uma mensagem termina antes de a próxima começar. */
const emFila = (faz: () => Promise<void>) => { fila = fila.then(faz, faz) }

function desenhar() {
  const { estado } = cena()
  document.documentElement.style.setProperty('--grifo', NEGOCIOS[atual].cor)
  for (const b of $$<HTMLButtonElement>('.negocios button')) b.setAttribute('aria-pressed', String(b.dataset.id === atual))
  desenharPainel(estado)
  const marco = proximoMarco(estado)
  mostrarProntas(frasesProntas(estado), cena().falas.length > 0, marco && { texto: NOME_DO_MARCO[marco.tipo], toca: () => void correRelogio(marco.em) })
}

/** Guarda o resultado, atualiza a agenda na mesma hora em que a resposta chega, e escreve as falas. */
async function aplica(c: Cena, r: Resultado, jaEscritas = 0) {
  if (r.estado.avisos[0] !== undefined && r.estado.avisos.length + r.estado.perguntas.length !== c.estado.avisos.length + c.estado.perguntas.length) novidade('agenda')
  c.estado = r.estado
  c.falas.push(...r.falas)
  const visivel = () => cena() === c
  if (visivel()) desenhar()
  for (const [i, f] of r.falas.slice(jaEscritas).entries()) {
    if (i && visivel()) await digitando(480)
    if (visivel()) escrever(f, NEGOCIOS[c.estado.negocio])
  }
}

/** No celular só uma aba aparece por vez: a outra conta o que chegou enquanto não era vista. */
function novidade(aba: 'conversa' | 'agenda', zera = false) {
  if (!zera && document.body.dataset.aba === aba) return
  const n = $(`.abas [data-aba=${aba}] .novidade`), quantos = zera ? 0 : Number(n.textContent) + 1
  n.textContent = String(quantos)
  n.hidden = !quantos
}

function enviar(texto: string) {
  const c = cena(), n = NEGOCIOS[atual]
  emFila(async () => {
    if (cena() !== c) return
    escrever({ de: 'voce', texto, em: c.estado.agora + 1 }, n)
    await digitando(620)
    // Calcula só agora: enquanto a resposta "digita", o profissional pode ter mexido na agenda.
    await aplica(c, conversar(c.estado, texto), 1)
  })
}

/** Ação do profissional: a agenda muda na hora, e o que for para o telefone chega em seguida. */
function age(r: Resultado) {
  if (r.recusa) return r.recusa
  const c = cena()
  c.estado = r.estado
  c.falas.push(...r.falas)
  desenhar()
  for (const _ of r.falas) novidade('conversa')
  if (r.falas.length) emFila(async () => {
    for (const f of r.falas) if (cena() === c) { await digitando(520); if (cena() === c) escrever(f, NEGOCIOS[c.estado.negocio]) }
  })
  return undefined
}

/** O relógio corre até a hora pedida, e só então as coisas acontecem. */
async function correRelogio(ate: Instante) {
  if (andando) return
  andando = true
  fecharFicha()
  const c = cena(), de = c.estado.agora, dura = 950
  if (!semMovimento()) await new Promise<void>((ok) => {
    const t0 = performance.now()
    const passo = (t: number) => {
      const x = Math.min(1, Math.max(0, (t - t0) / dura)), suave = x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2
      if (cena() === c) mostrarRelogio(Math.round(de + (ate - de) * suave))
      if (x < 1) requestAnimationFrame(passo); else ok()
    }
    requestAnimationFrame(passo)
  })
  andando = false
  if (cena() !== c) return
  const r = avancar(c.estado, ate)
  // O lembrete chega no telefone, então é para lá que se olha.
  if (r.falas.length) mudarAba('conversa')
  age(r)
}

function trocar(id: NegocioId, recomeca = false) {
  if (recomeca) cenas.delete(id)
  atual = id
  const c = cena()
  abrirConversa(NEGOCIOS[id], c.falas, frasesProntas(c.estado))
  desenhar()
  novidade('conversa', true)
  novidade('agenda', true)
}

function mudarAba(aba: 'conversa' | 'agenda') {
  document.body.dataset.aba = aba
  novidade(aba, true)
  for (const b of $$<HTMLButtonElement>('.abas button')) b.setAttribute('aria-pressed', String(b.dataset.aba === aba))
  if (aba === 'conversa') { const p = $('.papo'); p.scrollTop = p.scrollHeight }
}

for (const id of ORDEM) {
  const b = botao('', NEGOCIOS[id].aba, () => { if (id !== atual) trocar(id) })
  b.dataset.id = id
  b.style.setProperty('--sua-cor', NEGOCIOS[id].cor)
  b.prepend(cria('i'))
  $('.negocios').append(b)
}
ligarTelefone(enviar, acenderOpcao)
ligarPainel({
  encaixar: (p) => age(encaixar(cena().estado, p)),
  bloquear: (p) => age(bloquear(cena().estado, p)),
  desbloquear: (id) => { age(desbloquear(cena().estado, id)) },
  cancelar: (id) => { age(cancelarPeloProfissional(cena().estado, id)) },
  responder: (id, texto) => { age(responder(cena().estado, id, texto)) },
  focar: (dia) => { const c = cena(); c.estado = { ...c.estado, foco: dia }; desenhar() },
})
$('.vespera').addEventListener('click', () => { const m = proximoMarco(cena().estado); if (m) void correRelogio(m.em) })
$('.mais-hora').addEventListener('click', () => void correRelogio(cena().estado.agora + 60))
$('.mais-dia').addEventListener('click', () => void correRelogio(cena().estado.agora + 1440))
$('.recomecar').addEventListener('click', () => trocar(atual, true))
$('.resumo').addEventListener('click', () => mudarAba('agenda'))
for (const b of $$<HTMLButtonElement>('.abas button')) b.addEventListener('click', () => mudarAba(b.dataset.aba as 'conversa' | 'agenda'))

mudarAba('conversa')
trocar(atual)
void document.fonts.ready.then(() => pausa(60)).then(() => { (window as unknown as { __pronto: boolean }).__pronto = true })
