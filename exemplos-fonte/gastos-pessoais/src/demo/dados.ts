// Dados inventados de um casal, Lia e Caio: seis meses até hoje, sorteio com semente fixa.
import { format, subMonths, addDays } from 'date-fns'

type Linha = Record<string, any>

export function semear(hoje = new Date()): Record<string, Linha[]> {
  let semente = 20260401
  const sorte = () => (semente = (semente * 48271) % 2147483647) / 2147483647
  const entre = (a: number, b: number) => Math.round((a + sorte() * (b - a)) * 100) / 100
  const um = <T,>(l: T[]) => l[Math.floor(sorte() * l.length)]
  const conta = 'conta-casa'
  const criado = subMonths(hoje, 7).toISOString()
  const data = (d: Date) => format(d, 'yyyy-MM-dd')

  const profiles = [
    { id: 'lia', user_id: 'usuario-lia', name: 'Lia', color: '#9333ea', role: 'owner', salary_schedule: [{ label: 'Salário da Lia', amount: 5200, day: 5 }] },
    { id: 'caio', user_id: 'usuario-caio', name: 'Caio', color: '#0891b2', role: 'member', salary_schedule: [{ label: 'Salário do Caio', amount: 4650, day: 7 }] },
  ].map((p, i) => ({ ...p, account_id: conta, avatar_url: null, whatsapp_phone: null, created_at: addDays(subMonths(hoje, 7), i).toISOString(), updated_at: criado }))

  const cat = (id: string, name: string, icon: string, color: string, type = 'expense') => ({ id, account_id: null, profile_id: null, name, icon, color, type, created_at: criado })
  const categories = [
    cat('alimentacao', 'Alimentação', '🍔', '#f59e0b'), cat('transporte', 'Transporte', '🚗', '#3b82f6'),
    cat('moradia', 'Moradia', '🏠', '#8b5cf6'), cat('saude', 'Saúde', '🏥', '#ef4444'),
    cat('lazer', 'Lazer', '🎮', '#ec4899'), cat('mercado', 'Mercado', '🛒', '#10b981'),
    cat('educacao', 'Educação', '📚', '#6366f1'), cat('roupas', 'Roupas', '👕', '#f97316'),
    cat('streaming', 'Streaming', '📺', '#14b8a6'), cat('outros', 'Outros', '💸', '#6b7280'),
    cat('salario', 'Salário', '💰', '#22c55e', 'income'), cat('freelance', 'Freelance', '💻', '#3b82f6', 'income'),
    cat('investimentos', 'Investimentos', '📈', '#8b5cf6', 'income'), cat('presente', 'Presente', '🎁', '#ec4899', 'income'),
  ]

  const pm = (id: string, name: string, type: string, icon: string, padrao = false) => ({ id, account_id: conta, name, type, icon, color: '#6366f1', is_default: padrao, active: true, created_at: criado })
  const payment_methods = [
    pm('credito', 'Cartão de Crédito', 'credit', '💳', true), pm('debito', 'Cartão de Débito', 'debit', '💳'),
    pm('pix', 'Pix', 'pix', '⚡'), pm('dinheiro', 'Dinheiro', 'cash', '💵'), pm('transferencia', 'Transferência', 'transfer', '🏦'),
  ]

  // ── lançamentos ──
  const transactions: Linha[] = []
  let n = 0
  function lancar(mes: Date, dia: number, type: string, description: string, amount: number, category_id: string, profile_id: string, payment_method_id: string, source = 'manual') {
    const atual = mes.getMonth() === hoje.getMonth() && mes.getFullYear() === hoje.getFullYear()
    const d = new Date(mes.getFullYear(), mes.getMonth(), Math.min(dia, atual ? hoje.getDate() : 28), 12)
    transactions.push({
      id: `t${++n}`, account_id: conta, profile_id, category_id, payment_method_id, type, description, amount,
      date: data(d), month_ref: format(d, 'yyyy-MM'), is_recurring: source === 'recurring', recurring_id: null, installment_id: null,
      tags: [], notes: null, source, created_at: d.toISOString(), updated_at: d.toISOString(),
    })
  }

  // [categoria, quantas por mês, mínimo, máximo, nomes]
  const variaveis: [string, number, number, number, string[]][] = [
    ['mercado', 6, 95, 260, ['Mercado do bairro', 'Feira de sábado', 'Hortifruti', 'Açougue da esquina', 'Compra do mês']],
    ['alimentacao', 11, 22, 98, ['Almoço', 'Padaria', 'Pizza de sexta', 'Lanche', 'Café da tarde', 'Jantar fora', 'Marmita']],
    ['transporte', 6, 18, 120, ['Combustível', 'Corrida por aplicativo', 'Estacionamento', 'Ônibus']],
    ['lazer', 4, 35, 140, ['Cinema', 'Passeio no parque', 'Show na praça', 'Jogo de tabuleiro', 'Sorveteria']],
    ['saude', 2, 30, 130, ['Farmácia', 'Consulta', 'Exames']],
    ['educacao', 1, 45, 110, ['Curso de idiomas', 'Livros']],
    ['roupas', 1, 60, 190, ['Camisetas', 'Tênis de corrida', 'Casaco']],
    ['outros', 2, 20, 90, ['Presente de aniversário', 'Ração do gato', 'Utilidades da casa']],
  ]

  for (let i = 5; i >= 0; i--) {
    const mes = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1)
    lancar(mes, 5, 'income', 'Salário da Lia', 5200, 'salario', 'lia', 'transferencia', 'recurring')
    lancar(mes, 7, 'income', 'Salário do Caio', 4650, 'salario', 'caio', 'transferencia', 'recurring')
    if (i % 2 === 0) lancar(mes, 15, 'income', um(['Projeto de ilustração', 'Aula particular', 'Site para um cliente']), entre(450, 1100), 'freelance', um(['lia', 'caio']), 'pix')
    lancar(mes, 8, 'expense', 'Aluguel', 1850, 'moradia', 'lia', 'transferencia', 'recurring')
    lancar(mes, 10, 'expense', 'Condomínio', 320, 'moradia', 'caio', 'pix', 'recurring')
    lancar(mes, 12, 'expense', 'Conta de luz', entre(160, 230), 'moradia', 'caio', 'debito')
    lancar(mes, 14, 'expense', 'Internet de casa', 109.9, 'moradia', 'lia', 'credito', 'recurring')
    lancar(mes, 3, 'expense', 'Assinatura de filmes', 39.9, 'streaming', 'caio', 'credito', 'recurring')
    lancar(mes, 4, 'expense', 'Assinatura de músicas', 27.9, 'streaming', 'lia', 'credito', 'recurring')
    const ultimo = i === 0 ? hoje.getDate() : 28
    for (const [c, quantas, min, max, nomes] of variaveis)
      for (let k = 0; k < quantas; k++)
        lancar(mes, 1 + Math.floor(sorte() * ultimo), 'expense', um(nomes), entre(min, max), c, um(['lia', 'caio']), um(['credito', 'debito', 'pix', 'pix', 'dinheiro']), sorte() < 0.18 ? 'whatsapp' : 'manual')
  }

  const rec = (id: string, type: string, description: string, amount: number, day_of_month: number, category_id: string, profile_id: string, frequency = 'monthly') => ({
    id, account_id: conta, profile_id, category_id, payment_method_id: 'pix', type, description, amount, frequency, day_of_month, day_of_week: null,
    start_date: data(subMonths(hoje, 7)), end_date: null, active: true, auto_confirm: true, notes: null, created_at: criado, updated_at: criado,
  })
  const recurring_transactions = [
    rec('r1', 'income', 'Salário da Lia', 5200, 5, 'salario', 'lia'), rec('r2', 'income', 'Salário do Caio', 4650, 7, 'salario', 'caio'),
    rec('r3', 'expense', 'Assinatura de filmes', 39.9, 3, 'streaming', 'caio'), rec('r4', 'expense', 'Assinatura de músicas', 27.9, 4, 'streaming', 'lia'),
    rec('r5', 'expense', 'Aluguel', 1850, 8, 'moradia', 'lia'), rec('r6', 'expense', 'Condomínio', 320, 10, 'moradia', 'caio'),
    rec('r7', 'expense', 'Internet de casa', 109.9, 14, 'moradia', 'lia'),
  ]

  const parc = (id: string, description: string, installment_value: number, total: number, pagas: number, due_day: number, category_id: string, profile_id: string) => ({
    id, account_id: conta, profile_id, category_id, payment_method_id: 'credito', description,
    total_amount: Math.round(installment_value * total * 100) / 100, installment_value, total_installments: total, paid_installments: pagas,
    start_date: data(subMonths(hoje, pagas)), due_day, active: true, notes: null, created_at: criado, updated_at: criado,
  })
  // a parcela do sofá vence daqui a pouco, para o alerta fazer sentido em qualquer dia
  const vence = hoje.getDate() <= 25 ? hoje.getDate() + 3 : 3
  const installments = [
    parc('p1', 'Notebook do Caio', 349, 12, 8, 10, 'educacao', 'caio'),
    parc('p2', 'Geladeira nova', 289.9, 10, 4, 15, 'moradia', 'lia'),
    parc('p3', 'Sofá da sala', 179.5, 8, 2, vence, 'moradia', 'lia'),
  ]

  // ── orçamentos calculados sobre o gasto do mês: um estourado, um quase, três folgados ──
  const mesRef = format(hoje, 'yyyy-MM')
  const gasto = (c: string) => transactions.filter(t => t.month_ref === mesRef && t.category_id === c).reduce((s, t) => s + t.amount, 0)
  const budgets = ([['lazer', 1.13], ['alimentacao', 0.91], ['mercado', 0.72], ['transporte', 0.58], ['saude', 0.43]] as const).map(([c, uso], i) => ({
    id: `o${i + 1}`, account_id: conta, category_id: c, profile_id: null, amount: Math.round(gasto(c) / uso / 10) * 10, month_ref: null,
    alert_threshold: 0.8, created_at: addDays(subMonths(hoje, 6), i).toISOString(), updated_at: criado,
  }))

  const financial_goals: Linha[] = []
  const goal_contributions: Linha[] = []
  function meta(id: string, name: string, description: string, icon: string, color: string, alvo: number, partes: number[], prazo: number) {
    const atual = partes.reduce((s, v) => s + v, 0)
    financial_goals.push({
      id, account_id: conta, profile_id: null, name, description, target_amount: alvo, current_amount: atual, deadline: data(addDays(hoje, prazo)),
      icon, color, status: atual >= alvo ? 'completed' : 'active', created_at: addDays(subMonths(hoje, 6), financial_goals.length).toISOString(), updated_at: criado,
    })
    partes.forEach((v, i) => goal_contributions.push({ id: `${id}-${i}`, goal_id: id, profile_id: i % 2 ? 'caio' : 'lia', amount: v, date: data(subMonths(hoje, partes.length - i - 1)), notes: null, created_at: criado }))
  }
  meta('m1', 'Reserva de emergência', 'Seis meses de contas guardados', '🏠', '#16a34a', 15000, [1500, 1400, 1600, 1200, 1500, 1300], 240)
  meta('m2', 'Viagem para o litoral', 'Uma semana nas férias', '🏖️', '#0891b2', 4500, [600, 500, 650, 600], 120)
  meta('m3', 'Duas bicicletas', 'Para os passeios de domingo', '💪', '#ea580c', 2400, [300, 450, 450], 90)
  meta('m4', 'Máquina de lavar', 'Comprada à vista', '🎯', '#9333ea', 2100, [700, 700, 700], -20)

  const alerta = (id: string, type: string, severity: string, title: string, message: string, horas: number, read = false) => ({
    id, account_id: conta, profile_id: null, type, severity, title, message, read, read_at: null, reference_id: null, reference_type: null,
    created_at: new Date(hoje.getTime() - horas * 3600_000).toISOString(),
  })
  const alerts = [
    alerta('a1', 'bill_due', 'info', 'Parcela a caminho: Sofá da sala', `R$ 179,50 vence no dia ${vence}`, 30),
    alerta('a2', 'goal_milestone', 'success', 'Meta passou da metade: Reserva de emergência', '🏠 R$ 8.500,00 de R$ 15.000,00 guardados', 72),
    alerta('a3', 'income_received', 'success', 'Salário do Caio registrado', 'Entrada de R$ 4.650,00', Math.max(1, hoje.getDate() - 7) * 24, true),
  ]

  const accounts = [{ id: conta, name: 'Casa da Lia e do Caio', invite_code: 'LIAECAIO', created_at: criado, updated_at: criado }]
  return { accounts, profiles, categories, payment_methods, transactions, recurring_transactions, installments, budgets, financial_goals, goal_contributions, alerts, whatsapp_sessions: [], push_tokens: [] }
}
