// Pergunta de confirmação dentro da página: window.confirm pode ser bloqueado num iframe.
import { createRoot } from 'react-dom/client'

export function confirmar(pergunta: string): Promise<boolean> {
  return new Promise(resolve => {
    const caixa = document.body.appendChild(document.createElement('div'))
    const raiz = createRoot(caixa)
    const responder = (v: boolean) => { raiz.unmount(); caixa.remove(); resolve(v) }
    raiz.render(
      <div className="fixed inset-0 z-[90] flex items-center justify-center p-6 bg-black/30" role="dialog" aria-modal="true" onClick={() => responder(false)}>
        <div className="bg-white rounded-2xl p-5 w-full max-w-sm shadow-xl space-y-4" onClick={e => e.stopPropagation()}>
          <p className="text-sm font-semibold text-fg">{pergunta}</p>
          <div className="flex gap-2">
            <button className="btn-secondary flex-1" onClick={() => responder(false)}>Cancelar</button>
            <button className="btn-primary flex-1" autoFocus onClick={() => responder(true)}>Confirmar</button>
          </div>
        </div>
      </div>,
    )
  })
}
