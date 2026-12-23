// O extrato de exemplo e a "leitura" dele, no formato que a rota analyze-screenshot devolve.
import { format, subDays } from 'date-fns'

export function leituraDeExemplo() {
  const dia = (atras: number) => {
    const hoje = new Date()
    return format(subDays(hoje, Math.min(atras, hoje.getDate() - 1)), 'dd/MM')
  }
  const tx = (atras: number, descricao: string, contraparte: string | null, valor: number, tipo: string, categoria: string) => ({ data: dia(atras), descricao, contraparte, valor, tipo, categoria })
  return {
    tipoTela: 'extrato', saldo: 1874.32, faturaAtual: null, limiteDisponivel: null, dataVencimento: null,
    transacoes: [
      tx(0, 'Débito', 'Padaria Trigo Claro', -23.8, 'debito', 'alimentacao'),
      tx(1, 'Pix enviado', 'Farmácia da Praça', -46.5, 'pix_enviado', 'saude'),
      tx(1, 'Débito', 'Posto da Avenida', -120, 'debito', 'transporte'),
      tx(2, 'Pix recebido', 'Marina (rateio do jantar)', 68, 'pix_recebido', 'outros'),
      tx(3, 'Débito', 'Mercado Bom Cesto', -214.37, 'debito', 'mercado'),
      tx(4, 'Pagamento', 'Cine Estação', -52, 'pagamento', 'lazer'),
    ],
  }
}

/** Desenho de um extrato, só para mostrar o que "foi enviado" */
export function imagemDoExtrato() {
  const linhas = leituraDeExemplo().transacoes.map((t, i) => {
    const y = 92 + i * 30
    return `<text x="20" y="${y}" fill="#64748b">${t.data}</text><text x="70" y="${y}">${t.contraparte?.split(' (')[0]}</text><text x="340" y="${y}" text-anchor="end" fill="${t.valor < 0 ? '#dc2626' : '#16a34a'}">${t.valor.toFixed(2).replace('.', ',')}</text>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="270" viewBox="0 0 360 270" font-family="sans-serif" font-size="12" fill="#1f2937"><rect width="360" height="270" fill="#fff"/><text x="20" y="34" font-size="16" font-weight="700">Extrato de exemplo</text><text x="20" y="54" fill="#64748b">Conta fictícia da Lia</text><path d="M20 68H340" stroke="#e2e8f0"/>${linhas}</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
