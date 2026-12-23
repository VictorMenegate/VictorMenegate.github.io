import { PROJETOS } from './projetos.ts'

/** Quem eu sou, para quem está contratando. Campo sem valor não aparece na página. */
export const EU: {
  nasceu: [ano: number, mes: number, dia: number]; cidade: string; curso: string
  faculdade?: string; formatura?: string; trabalho?: string; procura?: string; ingles?: string; email?: string; linkedin?: string; github: string
} = {
  nasceu: [2005, 10, 19],
  cidade: 'Presidente Prudente, SP',
  curso: 'Engenharia de Software, em curso',
  linkedin: 'https://www.linkedin.com/in/victor-menegate-6488393b8/',
  github: 'https://github.com/VictorMenegate',
}

/** anos completos num dia, no fuso de quem olha: a página nunca fica com a idade velha */
export function idade(hoje: Date, [ano, mes, dia] = EU.nasceu): number {
  const fez = hoje.getMonth() + 1 > mes || (hoje.getMonth() + 1 === mes && hoje.getDate() >= dia)
  return hoje.getFullYear() - ano - (fez ? 0 : 1)
}

/** o que uso, por onde aparece no sistema */
export const FERRAMENTAS: [onde: string, quais: string][] = [
  ['Tela', 'TypeScript, React, Next.js, Tailwind CSS, WebGL'],
  ['Servidor', 'Node.js, Hono, filas com Redis e BullMQ'],
  ['Banco', 'PostgreSQL, SQLite, Drizzle, Supabase'],
  ['Computador', 'Rust, C++, QML'],
  ['Teste', 'Vitest, Zod, dados inventados em todo projeto'],
]

/** por onde começar, para quem tem cinco minutos */
export const COMECE: [id: string, porque: string][] = [
  ['wms-expedicao', 'A regra de negócio de um galpão: separar, conferir e embarcar com leitor de código de barras.'],
  ['oihora', 'Um produto meu no ar: agenda e atendimento pelo WhatsApp.'],
  ['vitral', 'Um app de computador em Rust, que uso todo dia para trabalhar com agentes de IA.'],
]

export const abertos = () => PROJETOS.filter((p) => p.codigo).length
