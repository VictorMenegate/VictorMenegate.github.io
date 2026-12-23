import { useEffect, useState } from 'react'
import { MessageCircle, CheckCircle2 } from 'lucide-react'
import { useEndereco } from '@/shims/next-navigation'
import Sidebar from '@/components/Sidebar'
import Dashboard from '@/app/dashboard/page'
import Transacoes from '@/app/transacoes/page'
import Recorrentes from '@/app/recorrentes/page'
import Parcelados from '@/app/parcelados/page'
import Orcamentos from '@/app/orcamentos/page'
import Metas from '@/app/metas/page'
import Alertas from '@/app/alertas/page'
import Configuracoes from '@/app/configuracoes/page'
import { formatCurrency } from '@/lib/utils'
import Celular, { type Lancado } from './Celular'

const TELAS: Record<string, () => React.JSX.Element> = {
  '/transacoes': Transacoes, '/recorrentes': Recorrentes, '/parcelados': Parcelados, '/orcamentos': Orcamentos,
  '/metas': Metas, '/alertas': Alertas, '/configuracoes': Configuracoes,
}

export default function App() {
  const endereco = useEndereco()
  const caminho = endereco.split('?')[0]
  const [aberto, setAberto] = useState(() => window.innerWidth >= 1200)
  const [aviso, setAviso] = useState<Lancado | null>(null)
  const Tela = TELAS[caminho]

  useEffect(() => { window.scrollTo(0, 0) }, [endereco])
  // no celular, o aviso espera a conversa fechar
  const mostrar = aviso && !(aberto && window.innerWidth < 1200)
  useEffect(() => {
    if (!mostrar) return
    const t = setTimeout(() => setAviso(null), 7000)
    return () => clearTimeout(t)
  }, [aviso, mostrar])

  return (
    <div className={aberto ? 'com-celular' : undefined}>
      {Tela ? <Tela key={endereco} /> : (
        // o painel usa o layout próprio do app (sem o PageShell)
        <div className="min-h-screen md:bg-[var(--bg-page)]">
          <Sidebar />
          <main className="md:ml-[240px] pb-24 md:pb-0 min-h-screen md:py-3 md:pr-3">
            <div className="min-h-full md:bg-white md:min-h-[calc(100vh-24px)] md:overflow-auto" style={{ borderRadius: 'var(--content-radius, 0)' }}>
              <Dashboard key={endereco} />
              <p className="rodape">Exemplo com dados inventados. Nada sai do seu navegador.</p>
            </div>
          </main>
        </div>
      )}

      {aberto
        ? <Celular aoFechar={() => setAberto(false)} aoSalvar={setAviso}
            aoVerPainel={() => { if (window.innerWidth < 1200) setAberto(false); window.location.hash = '/dashboard' }} />
        : <button className="abrir-celular" aria-label="Falar com o robô" onClick={() => setAberto(true)}><MessageCircle size={20} /> <span className="max-md:hidden">Falar com o robô</span><span className="md:hidden">Robô</span></button>}

      {mostrar && (
        <p className="aviso-novo" role="status">
          <CheckCircle2 size={18} />
          <span><b>{aviso.type === 'income' ? 'Nova entrada' : 'Novo gasto'} pelo robô</b>{aviso.description}: {formatCurrency(Number(aviso.amount))}</span>
        </p>
      )}
    </div>
  )
}
