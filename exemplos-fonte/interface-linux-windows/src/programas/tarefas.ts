import { h, texto } from '../dom.ts'
import { icone } from '../icones.ts'
import { fechar, focar, irParaArea, programas, todas, type Conteudo, type Janela } from '../janelas.ts'
import { estado, ouvir } from '../nucleo.ts'
import { recursos } from '../recursos.ts'
import { barraTitulo } from './moldura.ts'

// Gerenciador de tarefas: lista as janelas de verdade deste exemplo, e "Finalizar" fecha mesmo.

const PESO: Record<string, number> = { navegador: 214, terminal: 38, notas: 22, calculadora: 31, arquivos: 64, ajustes: 88, tarefas: 41 }
const vivos = new Set<() => void>()
ouvir(['janelas', 'recursos', 'area'], () => { for (const f of vivos) f() })

function montar(j: Janela): Conteudo {
  const cpu = h('strong', null)
  const mem = h('strong', null)
  const corpo = h('tbody', null)

  function mostrar(): void {
    texto(cpu, `${recursos.processador}%`)
    texto(mem, `${recursos.memoria}%`)
    const js = todas()
    const soma = js.reduce((s, x) => s + (PESO[x.app] ?? 20), 0) || 1
    corpo.replaceChildren(...js.map((x) => {
      const c = (recursos.processador * (PESO[x.app] ?? 20)) / soma
      const m = (PESO[x.app] ?? 20) + (x.id % 5) * 1.3
      return h('tr', { class: x === j ? 'eu' : '' },
        h('td', null, h('button', { type: 'button', class: 'tar-nome', title: x.titulo, onclick: () => { if (estado.modo === 'ligada' && x.area !== estado.area) irParaArea(x.area); if (!x.minimizada) focar(x) } }, icone(x.app, 17), h('span', null, x.titulo))),
        h('td', { class: 'so-largo' }, estado.modo === 'ligada' ? `área ${x.area + 1}` : ''),
        h('td', { style: `--q:${Math.min(1, c / 30)}` }, `${c.toFixed(1).replace('.', ',')}%`),
        h('td', { style: `--q:${Math.min(1, m / 260)}` }, `${m.toFixed(1).replace('.', ',')} MB`),
        h('td', null, h('button', { type: 'button', class: 'tar-fim', 'aria-label': `Finalizar ${x.titulo}`, onclick: () => fechar(x) }, 'Finalizar')))
    }))
  }
  vivos.add(mostrar)
  // A própria janela só entra na lista depois de criada.
  queueMicrotask(mostrar)
  return {
    el: h('div', { class: 'win tar' }, barraTitulo(j),
      h('div', { class: 'tar-meio', 'data-rola': '' }, h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Nome'), h('th', { class: 'so-largo' }, 'Onde'), h('th', null, cpu, 'CPU'), h('th', null, mem, 'Memória'), h('th', null, h('span', { class: 'sr' }, 'Ação')))),
        corpo))),
    fechar: () => { vivos.delete(mostrar) },
  }
}

programas.tarefas = {
  nome: 'Gerenciador de Tarefas', processo: 'tarefas', montar,
  solta: (l, a, c) => c ? { x: l * 0.04, y: a * 0.14, l: l * 0.92, a: a * 0.5 } : { x: l * 0.22, y: a * 0.2, l: Math.min(680, l * 0.56), a: Math.min(430, a * 0.56) },
}
