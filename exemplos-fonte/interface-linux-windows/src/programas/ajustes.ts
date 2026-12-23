import { h, simb, texto } from '../dom.ts'
import { arrumar, programas, type Conteudo, type Janela } from '../janelas.ts'
import { avisar, estado } from '../nucleo.ts'
import type { Simbolo } from '../simbolos.ts'
import { barraTitulo } from './moldura.ts'

// As configurações são da própria interface, então a janela tem a cara dela, escura. Mexer aqui muda na hora.

type Pagina = 'janelas' | 'barra' | 'sobre'
const PADRAO = { folga: 4, margem: 5, raio: 18 } as const

/** Aplica as medidas que o CSS usa. */
export function aplicarAjustes(): void {
  const s = document.documentElement.style
  s.setProperty('--raio-janela', `${estado.raio}px`)
}

function montar(j: Janela, dado?: string): Conteudo {
  let pagina: Pagina = (dado as Pagina | undefined) ?? 'janelas'
  const corpo = h('div', { class: 'aj-corpo', 'data-rola': '' })
  const trilho = h('nav', { class: 'aj-trilho', 'aria-label': 'Seções' })

  function deslizante(s: Simbolo, nome: string, chave: keyof typeof PADRAO, max: number): HTMLElement {
    const valor = h('output', null, String(estado[chave]))
    const campo = h('input', { type: 'range', min: '0', max: String(max), step: '1', value: String(estado[chave]), 'aria-label': nome, 'data-chave': chave })
    const pinta = () => campo.style.setProperty('--p', `${(Number(campo.value) / max) * 100}%`)
    campo.addEventListener('input', () => {
      estado[chave] = Number(campo.value)
      texto(valor, campo.value)
      pinta()
      aplicarAjustes()
      arrumar({ duracao: 160 })
      avisar('ajustes')
    })
    pinta()
    return h('label', { class: 'aj-linha' }, simb(s, 20), h('span', null, nome), campo, valor)
  }
  function grupo(nome: string, opcoes: [string, Simbolo, boolean, () => void][]): HTMLElement {
    return h('div', { class: 'aj-grupo' }, h('p', null, nome), h('div', { class: 'aj-botoes' }, opcoes.map(([t, s, sim, f]) =>
      h('button', { type: 'button', class: sim ? 'sim' : '', 'aria-pressed': String(sim), onclick: () => { f(); avisar('ajustes', 'relogio'); mostrar() } }, simb(s, 17), t))))
  }
  const titulo = (s: Simbolo, t: string) => h('h2', null, simb(s, 21), t)

  function mostrar(): void {
    trilho.replaceChildren(...([['janelas', 'Janelas', 'space_dashboard'], ['barra', 'Barra', 'toolbar'], ['sobre', 'Sobre', 'info']] as [Pagina, string, Simbolo][]).map(([p, n, s]) =>
      h('button', { type: 'button', class: p === pagina ? 'sim' : '', onclick: () => { pagina = p; mostrar() } }, simb(s, 21, p === pagina), h('span', null, n))))
    corpo.replaceChildren(...(pagina === 'janelas' ? [
      titulo('space_dashboard', 'Divisão das janelas'),
      deslizante('space_dashboard', 'Vão entre janelas', 'folga', 16),
      deslizante('tune', 'Margem da tela', 'margem', 24),
      deslizante('rounded_corner', 'Arredondamento', 'raio', 32),
      h('div', { class: 'aj-nota' }, simb('info', 20), h('p', null, 'No projeto: vão 4, margem 5 e raio 18, lidos da configuração do Hyprland.'),
        h('button', { type: 'button', onclick: () => { Object.assign(estado, PADRAO); aplicarAjustes(); arrumar(); mostrar() } }, 'Voltar ao padrão')),
    ] : pagina === 'barra' ? [
      titulo('schedule', 'Relógio'),
      grupo('Formato da hora', [['12 horas', 'schedule', !estado.h24, () => { estado.h24 = false }], ['24 horas', 'timer', estado.h24, () => { estado.h24 = true }]]),
      titulo('toolbar', 'Barra e tela'),
      grupo('Volume', [['Com som', 'volume_up', !estado.mudo, () => { estado.mudo = false; avisar('volume') }], ['Mudo', 'volume_off', estado.mudo, () => { estado.mudo = true; avisar('volume') }]]),
      grupo('Avisos', [['Mostrar', 'notifications', !estado.silencio, () => { estado.silencio = false; avisar('avisos') }], ['Não perturbe', 'notifications_paused', estado.silencio, () => { estado.silencio = true; avisar('avisos') }]]),
    ] : [
      titulo('info', 'Sobre'),
      creditos(),
    ]))
  }

  const el = h('div', { class: 'win aj' }, barraTitulo(j, 'Configurações da interface'), h('div', { class: 'aj-meio' }, trilho, corpo))
  mostrar()
  return { el }
}

/** Os créditos, iguais aqui e na lateral. */
export function creditos(): HTMLElement {
  const l = (k: string, v: string) => [h('dt', null, k), h('dd', null, v)]
  return h('div', { class: 'creditos' },
    h('dl', null,
      l('Shell', 'illogical-impulse, de end-4 (GPL-3.0)'), l('Motor', 'Quickshell'), l('Janelas', 'komorebi'),
      l('Porte para Windows', 'Victor Menegate')),
    h('p', null, 'Recriação para o navegador; o projeto de verdade roda no Windows 11.'),
    h('p', { class: 'fraco' }, 'Papel de parede e ícones de programa desenhados para este exemplo. ',
      h('a', { href: './licencas.txt', target: '_blank', rel: 'noopener' }, 'Licenças das fontes')))
}

programas.ajustes = {
  nome: 'Configurações', processo: 'quickshell', montar,
  solta: (l, a, c) => c ? { x: l * 0.05, y: a * 0.1, l: l * 0.9, a: a * 0.56 } : { x: l * 0.2, y: a * 0.12, l: Math.min(780, l * 0.6), a: Math.min(520, a * 0.66) },
}
