// A máquina de estados de src/app/api/whatsapp/webhook/route.ts, rodando no navegador sobre o banco em memória.
// Diferenças: as respostas voltam para a tela em vez de irem para a API de mensagens, a data é a local
// e "1.234,56" é lido como mil duzentos e trinta e quatro (a rota original leria 1,23).
import { format } from 'date-fns'
import { createClient } from './banco'

export interface Opcao { id: string; titulo: string }
export interface Resposta { texto: string; botoes?: Opcao[]; lista?: Opcao[] }

const supabase = createClient()
const PERFIL = 'lia' // o celular desenhado é o dela

export async function receber(texto: string): Promise<Resposta[]> {
  const saida: Resposta[] = []
  const enviar = (t: string, extra: Partial<Resposta> = {}) => { saida.push({ texto: t, ...extra }) }
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', PERFIL).single()
  if (!profile) {
    enviar('🔒 *Ops!* Este celular não está mais ligado a nenhum perfil.\n\nUse *Recomeçar exemplo* para voltar ao começo.')
    return saida
  }

  let { data: session } = await supabase.from('whatsapp_sessions').select('*')
    .eq('profile_id', profile.id).neq('state', 'completed').order('created_at', { ascending: false }).limit(1).single()

  if (!session || expirou(session.last_message_at)) {
    if (session) await encerrar(session.id)
    const lido = lerTransacao(texto.trim())
    if (!lido) {
      enviar([
        `👋 ${profile.name ? `Olá, *${profile.name}*!` : 'Olá!'} Sou o assistente do *Gastos Pessoais* 💙`,
        '', 'Para registrar uma transação, envie:', '👉 *nome valor*', '', '_Por exemplo:_',
        '  • Mercado 120', '  • Almoço 35,50', '  • Ônibus 18', '', '📊 Digite *resumo* para ver como está o mês',
      ].join('\n'))
      return saida
    }
    if (lido.command === 'resumo') { await resumo(); return saida }

    await supabase.from('whatsapp_sessions').insert({ profile_id: profile.id, state: 'awaiting_type', temp_data: { description: lido.description, amount: lido.amount } })
    enviar(`📝 *${lido.description}*\n💵 ${brl(lido.amount)}\n\nIsso foi um gasto ou uma receita? 👇`, {
      botoes: [{ id: 'type_expense', titulo: '📤 Gasto (Saída)' }, { id: 'type_income', titulo: '📥 Receita (Entrada)' }, { id: 'cancel', titulo: '✖️ Cancelar' }],
    })
    return saida
  }

  const input = texto.trim()
  const lower = input.toLowerCase()
  const dados = session.temp_data

  switch (session.state) {
    case 'awaiting_type': {
      if (input.includes('cancel') || input === '3' || lower === 'cancelar') { await cancelar(); break }
      const receita = input.includes('income') || input.includes('entrada') || input === '2'
      await atualizar('awaiting_payment', { ...dados, type: receita ? 'income' : 'expense' })
      enviar('💳 *E como foi o pagamento?* 👇', { botoes: [{ id: 'pm_pix', titulo: '⚡ Pix' }, { id: 'pm_debito', titulo: '💳 Débito' }, { id: 'pm_credito', titulo: '🏦 Crédito' }] })
      break
    }
    case 'awaiting_payment': {
      const tipo = PAGAMENTOS[lower] || 'pix'
      const { data: metodos } = await supabase.from('payment_methods').select('id, type').eq('account_id', profile.account_id).eq('type', tipo).limit(1)
      await atualizar('awaiting_category', { ...dados, payment_method_id: metodos?.[0]?.id || null, payment_type: tipo })
      const cats = await categorias(dados.type)
      enviar('📁 *Pra fechar, qual a categoria?*', { lista: cats.map((c, i) => ({ id: `cat_${i}`, titulo: `${c.icon} ${c.name}`.slice(0, 24) })) })
      break
    }
    case 'awaiting_category': {
      const cats = await categorias(dados.type)
      const idx = input.startsWith('cat_') ? parseInt(input.replace('cat_', '')) : parseInt(input) - 1
      const cat = cats[idx]
      const novos = { ...dados, category_id: cat?.id || null }
      await atualizar('awaiting_confirm', novos)
      enviar([
        '🧾 *Confira os dados:*', '',
        `${novos.type === 'income' ? '📥' : '📤'} *Tipo:* ${novos.type === 'income' ? 'Receita' : 'Gasto'}`,
        `📝 *Descrição:* ${novos.description}`,
        `💵 *Valor:* ${brl(novos.amount)}`,
        `💳 *Pagamento:* ${ROTULOS[novos.payment_type] ?? 'Não informado'}`,
        `📁 *Categoria:* ${cat?.icon ?? '📦'} ${cat?.name ?? 'Outros'}`,
        '', 'Tudo certo? 👇',
      ].join('\n'), { botoes: [{ id: 'confirm_yes', titulo: '✅ Sim, salvar' }, { id: 'confirm_no', titulo: '✖️ Cancelar' }] })
      break
    }
    case 'awaiting_confirm': {
      if (['nao', 'não', 'n', '2', 'confirm_no'].includes(lower)) { await cancelar(); break }
      if (!['sim', 's', '1', 'ok', 'confirm_yes'].includes(lower)) {
        enviar('🤔 Não entendi...\n\nResponda *sim* para salvar ou *não* para cancelar.')
        break
      }
      const agora = new Date()
      await supabase.from('transactions').insert({
        account_id: profile.account_id, profile_id: profile.id, category_id: dados.category_id || null,
        payment_method_id: dados.payment_method_id || null, type: dados.type, description: dados.description, amount: dados.amount,
        date: format(agora, 'yyyy-MM-dd'), month_ref: format(agora, 'yyyy-MM'), source: 'whatsapp',
      })
      await encerrar(session.id)
      enviar(['✅ *Salvo com sucesso!*', '', `${dados.type === 'income' ? '📥' : '📤'} ${dados.description}: *${brl(dados.amount)}*`, '', '_Envie outra transação ou digite *resumo* 📊_'].join('\n'))
      break
    }
    default:
      await encerrar(session.id)
      enviar('🔄 Recomeçamos! Envie uma nova transação quando quiser. 😊')
  }
  return saida

  async function cancelar() {
    await encerrar(session.id)
    enviar('🚫 Tudo bem, cancelei!\n\n_Envie outra transação quando quiser._')
  }
  async function atualizar(state: string, temp_data: any) {
    await supabase.from('whatsapp_sessions').update({ state, temp_data, last_message_at: new Date().toISOString() }).eq('id', session.id)
  }
  async function resumo() {
    const { data: ts } = await supabase.from('transactions').select('type, amount').eq('account_id', profile.account_id).eq('month_ref', format(new Date(), 'yyyy-MM'))
    const soma = (tipo: string) => (ts as any[]).filter(t => t.type === tipo).reduce((s, t) => s + Number(t.amount), 0)
    const entradas = soma('income'), saidas = soma('expense'), saldo = entradas - saidas
    const mes = new Date().toLocaleDateString('pt-BR', { month: 'long' })
    enviar([
      `📊 *Resumo de ${mes.charAt(0).toUpperCase() + mes.slice(1)}*`, '━━━━━━━━━━━━━━━',
      `📥 Entradas: *${brl(entradas)}*`, `📤 Saídas: *${brl(saidas)}*`, '━━━━━━━━━━━━━━━',
      `${saldo >= 0 ? '💚' : '🔴'} Saldo: *${brl(saldo)}*`, '', `🧾 ${ts.length} ${ts.length === 1 ? 'transação registrada' : 'transações registradas'}`,
    ].join('\n'))
  }
}

async function categorias(tipo: string): Promise<any[]> {
  const { data } = await supabase.from('categories').select('id, name, icon').in('type', [tipo === 'income' ? 'income' : 'expense', 'both']).limit(10)
  return data ?? []
}
const encerrar = (id: string) => supabase.from('whatsapp_sessions').update({ state: 'completed', last_message_at: new Date().toISOString() }).eq('id', id)
const expirou = (quando: string) => Date.now() - new Date(quando).getTime() > 10 * 60 * 1000
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const PAGAMENTOS: Record<string, string> = { pm_pix: 'pix', pm_debito: 'debit', pm_credito: 'credit', '1': 'pix', '2': 'debit', '3': 'credit' }
const ROTULOS: Record<string, string> = { pix: '⚡ Pix', debit: '💳 Débito', credit: '🏦 Crédito' }

function lerTransacao(texto: string): { description: string; amount: number; command?: string } | null {
  const lower = texto.toLowerCase()
  if (lower === 'resumo' || lower === 'saldo') return { description: '', amount: 0, command: 'resumo' }
  const m = texto.match(/^(.+?)\s+([\d.,]+)$/)
  if (!m) return null
  const bruto = m[2].includes(',') || /^\d{1,3}(\.\d{3})+$/.test(m[2]) ? m[2].replace(/\./g, '').replace(',', '.') : m[2]
  const description = m[1].trim().replace(/^./, c => c.toUpperCase())
  const amount = parseFloat(bruto)
  if (!description || isNaN(amount) || amount <= 0) return null
  return { description, amount }
}
