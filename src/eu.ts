import { PROJETOS } from './projetos.ts'

/** Quem eu sou, para quem está contratando. Campo sem valor não aparece na página. */
export const EU: {
  nasceu: [ano: number, mes: number, dia: number]; cargo: string; cidade: string; formacao: string; trabalho: string; ingles: string; linkedin: string; github: string
  formatura?: string; email?: string
} = {
  nasceu: [2005, 10, 19],
  cargo: 'Desenvolvedor full stack, React e Node.js',
  trabalho: 'Analista de sistemas, desde 2024',
  formacao: 'Engenharia de Computação, Univesp, desde 2024',
  ingles: 'Avançado',
  cidade: 'Presidente Prudente, SP',
  linkedin: 'https://www.linkedin.com/in/victor-menegate-6488393b8/',
  github: 'https://github.com/VictorMenegate',
}

/** anos completos num dia, no fuso de quem olha: a página nunca fica com a idade velha */
export function idade(hoje: Date, [ano, mes, dia] = EU.nasceu): number {
  const fez = hoje.getMonth() + 1 > mes || (hoje.getMonth() + 1 === mes && hoje.getDate() >= dia)
  return hoje.getFullYear() - ano - (fez ? 0 : 1)
}

/** Só o que algum projeto daqui comprova, do mais pedido para o menos em 78 vagas full stack brasileiras (dezembro de 2025 a dezembro de 2026). */
export const TECNOLOGIAS: [onde: string, quais: string[]][] = [
  ['Front-end', ['React', 'TypeScript', 'JavaScript', 'Next.js', 'HTML', 'CSS', 'Tailwind CSS']],
  ['Back-end', ['Node.js', 'APIs REST', 'Python', 'filas']],
  ['Dados', ['SQL', 'PostgreSQL', 'Redis']],
  ['Entrega', ['testes automatizados', 'Git', 'CI/CD com GitHub Actions', 'Docker', 'Linux']],
  ['IA', ['LLMs em produto', 'agentes']],
  ['Também', ['Rust', 'C++']],
]

/** por onde começar, para quem tem cinco minutos */
export const COMECE: [id: string, porque: string][] = [
  ['oihora', 'Meu produto no ar, com Next.js, PostgreSQL, Redis e um LLM que entende as mensagens.'],
  ['wms-expedicao', 'React e API em Node.js com a regra de um galpão: separar, conferir e embarcar.'],
  ['vitral', 'Agentes de IA lado a lado, num app de computador que uso todo dia.'],
]

export const abertos = () => PROJETOS.filter((p) => p.codigo).length
