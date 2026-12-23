import { avisar } from './nucleo.ts'

// A lista "A Fazer" da lateral. Fica só na memória da página.

export interface Tarefa { id: number; texto: string; feita: boolean }

let proxima = 5
export const tarefas: Tarefa[] = [
  { id: 1, texto: 'Regar as plantas', feita: false },
  { id: 2, texto: 'Responder o orçamento', feita: false },
  { id: 3, texto: 'Comprar café', feita: false },
  { id: 4, texto: 'Trocar o papel de parede', feita: true },
]

export const pendentes = (): string[] => tarefas.filter((t) => !t.feita).map((t) => t.texto)

export function adicionar(texto: string): void {
  const t = texto.trim()
  if (!t) return
  tarefas.push({ id: proxima++, texto: t.slice(0, 120), feita: false })
  avisar('tarefas')
}
export function marcarFeita(id: number, feita: boolean): void {
  const t = tarefas.find((x) => x.id === id)
  if (t) t.feita = feita
  avisar('tarefas')
}
export function apagar(id: number): void {
  const i = tarefas.findIndex((x) => x.id === id)
  if (i >= 0) tarefas.splice(i, 1)
  avisar('tarefas')
}
