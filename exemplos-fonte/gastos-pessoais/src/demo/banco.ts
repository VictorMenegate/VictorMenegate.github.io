// Um Supabase de mentira, em memória: só o pedaço da API que o app usa.
import { format } from 'date-fns'
import { semear } from './dados'

type Linha = Record<string, any>
export const banco: Record<string, Linha[]> = semear()

let contador = 0
export const novoId = () => `n${Date.now().toString(36)}${contador++}`
const mesAtual = () => format(new Date(), 'yyyy-MM')

// ── avisos: telas abertas recarregam quando o robô grava ──
const ouvintes = new Set<() => void>()
export const aoMudar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f) } }
export const avisarMudanca = () => ouvintes.forEach(f => f())

// ── a view v_budget_status ──
function statusDosOrcamentos(): Linha[] {
  return banco.budgets.map(b => {
    const cat = banco.categories.find(c => c.id === b.category_id)
    const mes = b.month_ref ?? mesAtual()
    const gasto = banco.transactions
      .filter(t => t.category_id === b.category_id && t.type === 'expense' && t.month_ref === mes && (!b.profile_id || t.profile_id === b.profile_id))
      .reduce((s, t) => s + Number(t.amount), 0)
    return {
      budget_id: b.id, account_id: b.account_id, category_id: b.category_id, category_name: cat?.name, category_icon: cat?.icon,
      budget_amount: b.amount, alert_threshold: b.alert_threshold, month_ref: mes,
      spent_amount: Math.round(gasto * 100) / 100, spent_percentage: Math.round((gasto / b.amount) * 1000) / 10,
    }
  })
}

// ── a função check_budget_alerts (no app roda no cron; aqui, a cada gravação) ──
export function conferirOrcamentos() {
  for (const s of statusDosOrcamentos()) {
    if (s.month_ref !== mesAtual() || s.spent_percentage < s.alert_threshold * 100) continue
    const tipo = s.spent_percentage >= 100 ? 'budget_exceeded' : 'budget_warning'
    if (banco.alerts.some(a => a.reference_id === s.budget_id && a.type === tipo)) continue
    banco.alerts.push({
      id: novoId(), account_id: s.account_id, profile_id: null, type: tipo,
      title: `${tipo === 'budget_exceeded' ? 'Orçamento ultrapassado' : 'Orçamento quase no limite'}: ${s.category_name}`,
      message: `${s.category_icon} ${s.category_name}: ${String(s.spent_percentage).replace('.', ',')}% do orçamento utilizado`,
      severity: tipo === 'budget_exceeded' ? 'danger' : 'warning', read: false, read_at: null,
      reference_id: s.budget_id, reference_type: 'budget', created_at: new Date().toISOString(),
    })
  }
}

conferirOrcamentos() // o app já começa com os alertas de orçamento do mês

const LIGACOES: Record<string, string> = { categories: 'category_id', profiles: 'profile_id', payment_methods: 'payment_method_id' }
const PADROES: Record<string, Linha> = {
  transactions: { category_id: null, payment_method_id: null, notes: null, tags: [], source: 'manual', is_recurring: false },
  financial_goals: { current_amount: 0, status: 'active', description: null, deadline: null },
  goal_contributions: { notes: null },
  alerts: { read: false },
  budgets: { month_ref: null, profile_id: null },
  whatsapp_sessions: { temp_data: {} },
}

function inserir(tabela: string, valor: Linha): Linha {
  const agora = new Date().toISOString()
  const limpo = Object.fromEntries(Object.entries(valor).filter(([, v]) => v !== undefined))
  const linha: Linha = { ...PADROES[tabela], id: novoId(), created_at: agora, updated_at: agora, ...limpo }
  if (tabela === 'whatsapp_sessions') linha.last_message_at ??= agora
  if (tabela === 'goal_contributions') linha.date ??= format(new Date(), 'yyyy-MM-dd')
  banco[tabela].push(linha)
  // gatilho da meta: soma as contribuições e conclui quando chega no alvo
  if (tabela === 'goal_contributions') {
    const meta = banco.financial_goals.find(g => g.id === linha.goal_id)
    if (meta) {
      meta.current_amount = banco.goal_contributions.filter(c => c.goal_id === meta.id).reduce((s, c) => s + Number(c.amount), 0)
      if (meta.current_amount >= meta.target_amount) meta.status = 'completed'
    }
  }
  return linha
}

class Consulta implements PromiseLike<{ data: any; error: any }> {
  private filtros: ((l: Linha) => boolean)[] = []
  private ordens: { coluna: string; sobe: boolean }[] = []
  private juncoes: [string, string[]][] = []
  private teto = Infinity
  private unico = false
  private acao: 'ler' | 'inserir' | 'atualizar' | 'gravar' | 'apagar' = 'ler'
  private valor: any
  private tabela: string

  constructor(tabela: string) { this.tabela = tabela }

  select(colunas = '*') { for (const m of colunas.matchAll(/(\w+)\(([^)]*)\)/g)) this.juncoes.push([m[1], m[2].split(',').map(c => c.trim())]); return this }
  insert(v: any) { this.acao = 'inserir'; this.valor = v; return this }
  update(v: any) { this.acao = 'atualizar'; this.valor = v; return this }
  upsert(v: any, _opcoes?: any) { this.acao = 'gravar'; this.valor = v; return this }
  delete() { this.acao = 'apagar'; return this }
  eq(c: string, v: any) { this.filtros.push(l => l[c] === v); return this }
  neq(c: string, v: any) { this.filtros.push(l => l[c] !== v); return this }
  in(c: string, v: any[]) { this.filtros.push(l => v.includes(l[c])); return this }
  gte(c: string, v: any) { this.filtros.push(l => l[c] >= v); return this }
  lte(c: string, v: any) { this.filtros.push(l => l[c] <= v); return this }
  not(c: string, _op: 'is', v: null) { this.filtros.push(l => (l[c] ?? null) !== v); return this }
  or(expressao: string) {
    const partes = expressao.split(',').map(p => p.split('.'))
    this.filtros.push(l => partes.some(([c, op, v]) => op === 'is' ? l[c] == null : l[c] === v))
    return this
  }
  order(coluna: string, o?: { ascending?: boolean }) { this.ordens.push({ coluna, sobe: o?.ascending ?? true }); return this }
  limit(n: number) { this.teto = n; return this }
  single() { this.unico = true; return this }

  private executar(): { data: any; error: any } {
    const origem = this.tabela === 'v_budget_status' ? statusDosOrcamentos() : (banco[this.tabela] ??= [])
    const casa = (l: Linha) => this.filtros.every(f => f(l))
    let linhas: Linha[]
    if (this.acao === 'inserir') linhas = [this.valor].flat().map(v => inserir(this.tabela, v))
    else if (this.acao === 'gravar') {
      linhas = [this.valor].flat().map(v => {
        const antiga = v.id && origem.find(l => l.id === v.id)
        return antiga ? Object.assign(antiga, v) : inserir(this.tabela, v)
      })
    } else if (this.acao === 'atualizar') {
      linhas = origem.filter(casa)
      linhas.forEach(l => Object.assign(l, this.valor))
    } else if (this.acao === 'apagar') {
      linhas = origem.filter(casa)
      banco[this.tabela] = origem.filter(l => !linhas.includes(l))
      if (this.tabela === 'profiles') {
        const ids = linhas.map(l => l.id)
        for (const t of ['transactions', 'recurring_transactions', 'installments']) banco[t] = banco[t].filter(l => !ids.includes(l.profile_id))
      }
      if (this.tabela === 'budgets') banco.alerts = banco.alerts.filter(a => !linhas.some(l => l.id === a.reference_id))
    } else {
      linhas = origem.filter(casa)
      linhas.sort((a, b) => {
        for (const { coluna, sobe } of this.ordens) {
          if (a[coluna] === b[coluna]) continue
          return (a[coluna] > b[coluna] ? 1 : -1) * (sobe ? 1 : -1)
        }
        // no mesmo dia, o lançado por último aparece primeiro
        return this.ordens[0]?.coluna === 'date' ? String(b.created_at).localeCompare(String(a.created_at)) : 0
      })
      linhas = linhas.slice(0, this.teto)
    }
    if (this.acao !== 'ler' && ['transactions', 'budgets'].includes(this.tabela)) conferirOrcamentos()

    // cópias, para a tela nunca mexer no banco sem gravar
    const saida = linhas.map(l => {
      const c = structuredClone(l)
      for (const [t, campos] of this.juncoes) {
        const alvo = banco[t].find(x => x.id === l[LIGACOES[t]])
        c[t] = alvo ? Object.fromEntries(campos.map(k => [k, alvo[k]])) : null
      }
      return c
    })
    if (!this.unico) return { data: saida, error: null }
    return saida[0] ? { data: saida[0], error: null } : { data: null, error: { message: 'Nada encontrado' } }
  }

  then<A = { data: any; error: any }, B = never>(ok?: (v: { data: any; error: any }) => A | PromiseLike<A>, falha?: (e: any) => B | PromiseLike<B>) {
    return new Promise<{ data: any; error: any }>(resolve => setTimeout(() => resolve(this.executar()), 25)).then(ok, falha)
  }
}

export function createClient() {
  return {
    from: (tabela: string) => new Consulta(tabela),
    rpc: async (nome: string) => ({ data: nome === 'garantir_conta' ? banco.accounts[0].id : false, error: null }),
    auth: {
      getUser: async () => ({ data: { user: { id: 'usuario-lia' } } }),
      signOut: async () => ({ error: null }),
    },
  }
}
