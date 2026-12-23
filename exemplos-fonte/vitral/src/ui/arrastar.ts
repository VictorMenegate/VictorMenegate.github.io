// Arrastar um chat da lista ou uma aba: no meio de um painel vira aba, na borda abre ao lado.
import { celular, h } from '../dom.ts'
import { app, chatDe } from '../estado.ts'
import { abrirAoLado, cabeOutro, moverParaPainel } from './acoes.ts'

export function arrastar(e: HTMLElement, id: string) {
  e.addEventListener('pointerdown', (ini) => {
    if (ini.button !== 0 || ini.pointerType === 'touch' || celular()) return
    let previa: HTMLElement | null = null, zona: HTMLElement | null = null, alvo: { painel: number; lado: 'esquerda' | 'meio' | 'direita' } | null = null
    const mover = (ev: PointerEvent) => {
      if (!previa) {
        if (Math.hypot(ev.clientX - ini.clientX, ev.clientY - ini.clientY) < 6) return
        const c = chatDe(id)!
        previa = h('div', { class: 'arrasto' }, c.titulo); zona = h('div', { class: 'soltura' }); document.body.append(previa, zona); document.body.classList.add('arrastando')
      }
      previa.style.transform = `translate(${Math.min(ev.clientX + 12, innerWidth - previa.offsetWidth - 10)}px,${ev.clientY + 10}px)`
      const p = document.elementsFromPoint(ev.clientX, ev.clientY).find((x) => x.classList.contains('painel')) as HTMLElement | undefined
      if (!p) { alvo = null; zona!.classList.remove('visivel'); return }
      const r = p.getBoundingClientRect(), f = (ev.clientX - r.left) / r.width
      const origem = app.paineis.find((x) => x.abas.includes(id)), jaSozinho = origem?.abas.length === 1
      const lado = (cabeOutro() || jaSozinho) && f < 0.28 ? 'esquerda' : (cabeOutro() || jaSozinho) && f > 0.72 ? 'direita' : 'meio'
      alvo = { painel: Number(p.dataset.painel), lado }
      const w = lado === 'meio' ? r.width : r.width / 2
      Object.assign(zona!.style, { left: `${lado === 'direita' ? r.right - w : r.left}px`, top: `${r.top}px`, width: `${w}px`, height: `${r.height}px` })
      zona!.dataset.rotulo = lado === 'meio' ? 'Abrir numa aba' : `Abrir à ${lado}`
      zona!.classList.add('visivel')
    }
    const fim = (ev: Event) => {
      removeEventListener('pointermove', mover); removeEventListener('pointerup', fim); removeEventListener('pointercancel', fim); removeEventListener('keydown', esc, true)
      if (!previa) return
      previa.remove(); zona?.remove(); document.body.classList.remove('arrastando')
      // O clique que vem depois do arrasto não vale.
      addEventListener('click', (x) => { x.stopPropagation(); x.preventDefault() }, { capture: true, once: true }); setTimeout(() => dispatchEvent(new Event('fim-do-arrasto')), 0)
      const p = alvo && app.paineis.find((x) => x.id === alvo!.painel)
      if (ev.type !== 'pointerup' || !p || !alvo) return
      if (alvo.lado === 'meio') moverParaPainel(id, p); else abrirAoLado(id, p, alvo.lado)
    }
    const esc = (k: KeyboardEvent) => { if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); fim(k) } }
    addEventListener('pointermove', mover); addEventListener('pointerup', fim); addEventListener('pointercancel', fim); addEventListener('keydown', esc, true)
  })
}
