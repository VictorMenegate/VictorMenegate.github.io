import type { Fala } from './conversa.ts'
import type { Negocio } from './negocios.ts'
import { dataLonga, diaDe, horaDoRelogio, maiuscula, minutoDe } from './tempo.ts'
import { $, $$, botao, cria, pausa } from './util.ts'

const papo = $('.papo'), prontas = $('.prontas'), campo = $<HTMLInputElement>('#texto')
let ultimoDia: number | null = null
let enviar: (texto: string) => void = () => {}
/** Passar o mouse numa opção acende o lugar dela na agenda. */
let apontar: (opcao: number | null) => void = () => {}

export function ligarTelefone(aoEnviar: (texto: string) => void, aoApontar: (opcao: number | null) => void) {
  enviar = aoEnviar
  apontar = aoApontar
  $('.escrever').addEventListener('submit', (ev) => {
    ev.preventDefault()
    const texto = campo.value.trim()
    if (!texto) return campo.focus()
    campo.value = ''
    enviar(texto)
  })
}

/** Vai para o fim, a não ser que a última fala seja maior que a tela: aí a pergunta aparece antes das opções. */
function desceTudo() {
  const u = papo.lastElementChild as HTMLElement | null, alta = u && u.offsetHeight > papo.clientHeight - 16
  papo.scrollTo({ top: alta ? u.offsetTop - papo.offsetTop - 8 : papo.scrollHeight, behavior: 'instant' })
}

/** "às 15h" e "R$ 50" não se partem no fim da linha. */
const juntos = (t: string) => t.replace(/(às|das|R\$) (?=\d)/g, '$1\u00a0')
/** Quem escolheu pelo teclado perde o foco quando a lista antiga se desliga: ele vai para a lista nova, ou para o campo. */
let peloTeclado = false

/** A pessoa mandou só o número da opção? Então ele aparece grande, como na página do produto. */
const soNumero = (t: string) => /^\d{1,2}$/.test(t)

export function escrever(fala: Fala, n: Negocio, animar = true) {
  $('.convite', papo)?.remove()
  const dia = diaDe(fala.em)
  if (dia !== ultimoDia) {
    papo.append(cria('p', 'data', maiuscula(dataLonga(dia))))
    ultimoDia = dia
  }
  // Só a última lista vale: as de cima ficam para ler.
  for (const b of $$<HTMLButtonElement>('.opcoes button:not(:disabled)', papo)) b.disabled = true
  if (fala.de === 'voce') $('.balao:last-of-type .opcoes', papo)?.querySelectorAll('button')[Number(fala.texto) - 1]?.classList.add('escolhida')
  const balao = cria('div', `balao ${fala.de}${animar ? ' chega' : ''}${fala.de === 'voce' && soNumero(fala.texto) ? ' numero' : ''}`)
  if (fala.de === 'profissional') balao.append(cria('span', 'assina', n.profissional))
  balao.append(cria('p', '', juntos(fala.texto)))
  if (fala.opcoes) {
    const lista = cria('ol', 'opcoes')
    fala.opcoes.forEach((o, i) => {
      const li = cria('li'), b = botao('', '', () => enviar(String(i + 1)))
      b.addEventListener('click', (ev) => { peloTeclado = ev.detail === 0 })
      b.append(cria('b', '', `${i + 1}.`), cria('span', '', o.rotulo))
      if (o.detalhe) b.append(cria('small', '', o.detalhe))
      b.addEventListener('pointerenter', () => apontar(i + 1))
      b.addEventListener('pointerleave', () => apontar(null))
      b.addEventListener('focus', () => apontar(i + 1))
      b.addEventListener('blur', () => apontar(null))
      li.append(b)
      lista.append(li)
    })
    balao.append(lista)
  }
  balao.append(cria('time', '', horaDoRelogio(minutoDe(fala.em))))
  papo.append(balao)
  desceTudo()
  if (peloTeclado && fala.de !== 'voce') { ($('.opcoes button', balao) ?? campo).focus({ preventScroll: true }); peloTeclado = false }
}

export async function digitando(ms: number) {
  const b = cria('div', 'balao atendimento pontinhos')
  b.setAttribute('aria-hidden', 'true')
  b.append(cria('i'), cria('i'), cria('i'))
  papo.append(b)
  desceTudo()
  await pausa(ms)
  b.remove()
}

/** Troca de conversa: redesenha tudo sem animação. Vazia, mostra o convite com as primeiras frases. */
export function abrirConversa(n: Negocio, falas: Fala[], frases: string[]) {
  papo.replaceChildren()
  ultimoDia = null
  $('.sigla').textContent = n.sigla
  $('.quem').textContent = n.nome
  campo.placeholder = 'Escreva do seu jeito'
  for (const f of falas) escrever(f, n, false)
  if (!falas.length) {
    const c = cria('div', 'convite')
    c.append(cria('p', '', 'Peça um horário como cliente. Toque numa mensagem ou escreva a sua.'))
    for (const f of frases) c.append(botao('rascunho', f, () => enviar(f)))
    papo.append(c)
  }
  desceTudo()
}

/** No celular o relógio fica na outra aba, então o atalho para o lembrete vem junto das frases. */
export function mostrarProntas(frases: string[], visivel: boolean, atalho: { texto: string; toca: () => void } | null) {
  prontas.hidden = !visivel
  prontas.replaceChildren(...(atalho ? [botao('atalho', atalho.texto, atalho.toca)] : []), ...frases.map((f) => botao('', f, () => enviar(f))))
  prontas.scrollLeft = 0
  prontas.classList.toggle('sobra', prontas.scrollWidth > prontas.clientWidth + 1)
}
