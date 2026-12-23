// O celular da pessoa: não é uma tela do app, é onde ela conversa com o robô.
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowUp, Bot, ChevronLeft, X } from 'lucide-react'
import { receber, type Opcao, type Resposta } from './robo'
import { avisarMudanca, banco } from './banco'

interface Balao extends Resposta { de: 'eu' | 'robo'; hora: string }

const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
// a conversa fica fora do componente para sobreviver a fechar o celular
let conversa: Balao[] = []
let digitando = false
let foto = { conversa, digitando }
const ouvintes = new Set<() => void>()
const mudou = () => { foto = { conversa, digitando }; ouvintes.forEach(f => f()) }
const ouvir = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }

export interface Lancado { description: string; amount: number; type: string }

async function mandar(valor: string, rotulo: string, aoSalvar: (t: Lancado) => void) {
  if (digitando) return
  conversa = [...conversa, { de: 'eu', texto: rotulo, hora: hora() }]
  digitando = true
  mudou()
  const antes = banco.transactions.length
  const [respostas] = await Promise.all([receber(valor), new Promise(r => setTimeout(r, 450))])
  conversa = [...conversa, ...respostas.map(r => ({ ...r, de: 'robo' as const, hora: hora() }))]
  digitando = false
  mudou()
  if (banco.transactions.length > antes) {
    avisarMudanca()
    aoSalvar(banco.transactions[banco.transactions.length - 1] as unknown as Lancado)
  }
}

/** *negrito* e _itálico_, como o robô escreve */
function Formatado({ texto }: { texto: string }) {
  return <>{texto.split(/(\*[^*\n]+\*|_[^_\n]+_)/g).map((p, i) =>
    p.length > 2 && p.startsWith('*') && p.endsWith('*') ? <b key={i}>{p.slice(1, -1)}</b>
      : p.length > 2 && p.startsWith('_') && p.endsWith('_') ? <i key={i}><Formatado texto={p.slice(1, -1)} /></i>
        : <Fragment key={i}>{p}</Fragment>)}</>
}

const SUGESTOES = ['almoço 32,50', 'mercado 186,90', 'cinema 48', 'resumo']

export default function Celular({ aoFechar, aoSalvar, aoVerPainel }: { aoFechar: () => void; aoSalvar: (t: Lancado) => void; aoVerPainel: () => void }) {
  const { conversa, digitando } = useSyncExternalStore(ouvir, () => foto)
  const [texto, setTexto] = useState('')
  const fim = useRef<HTMLDivElement>(null)

  useEffect(() => { fim.current?.scrollTo({ top: fim.current.scrollHeight }) }, [conversa, digitando])

  const ultimo = conversa[conversa.length - 1]
  const salvou = ultimo?.de === 'robo' && ultimo.texto.startsWith('✅')
  const escolher = (o: Opcao) => mandar(o.id, o.titulo, aoSalvar)

  return (
    <aside className="celular" aria-label="Celular da Lia, conversando com o robô">
      <p className="celular-legenda">
        <span><b>Celular da Lia</b><small>Fora do app: ela anota o gasto conversando</small></span>
        <button onClick={aoFechar} aria-label="Fechar o celular"><X size={18} /></button>
      </p>
      <div className="aparelho">
        <header>
          <button onClick={aoFechar} aria-label="Voltar ao app" className="voltar"><ChevronLeft size={20} /></button>
          <span className="avatar"><Bot size={20} /></span>
          <span><b>Robô do Gastos</b><small>{digitando ? 'escrevendo...' : 'respostas simuladas'}</small></span>
        </header>

        <div className="mensagens" ref={fim} aria-live="polite">
          <p className="aviso">Exemplo: o robô roda aqui no navegador, nada é enviado.</p>
          {!conversa.length && <div className="balao robo"><Formatado texto={'Mande um gasto como *nome valor* ou toque em uma sugestão abaixo.'} /></div>}
          {conversa.map((b, i) => (
            <div key={i} className={`balao ${b.de}`}>
              <Formatado texto={b.texto} />
              <time>{b.hora}</time>
              {(b.botoes || b.lista) && (
                <div className={b.lista ? 'opcoes lista' : 'opcoes'}>
                  {(b.botoes ?? b.lista)!.map(o => (
                    <button key={o.id} disabled={i !== conversa.length - 1 || digitando} onClick={() => escolher(o)}>{o.titulo}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {digitando && <div className="balao robo pontos" aria-label="escrevendo"><i /><i /><i /></div>}
        </div>

        {salvou && <button className="ver-painel" onClick={aoVerPainel}>Ver no painel</button>}
        {(!ultimo || salvou || !(ultimo.botoes || ultimo.lista)) && (
          <div className="sugestoes">
            {SUGESTOES.map(s => <button key={s} onClick={() => mandar(s, s, aoSalvar)}>{s}</button>)}
          </div>
        )}
        <form onSubmit={e => { e.preventDefault(); if (texto.trim() && !digitando) { mandar(texto.trim(), texto.trim(), aoSalvar); setTexto('') } }}>
          <input value={texto} onChange={e => setTexto(e.target.value)} placeholder="Ex.: padaria 18,90" aria-label="Mensagem" enterKeyHint="send" />
          <button type="submit" aria-label="Enviar"><ArrowUp size={20} /></button>
        </form>
      </div>
    </aside>
  )
}
