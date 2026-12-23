import type { Regiao } from '../projetos.ts'

/** O mapa do espaço, em unidades de mundo (1 unidade = 1 px com aproximação 1; y cresce para baixo). */
export const MUNDO = { l: 6400, a: 4000 }
/** Quadro de uma constelação, em unidades dela. */
export const QUADRO = 400

/** x, y do centro, e = escala, g = giro em graus (nenhuma constelação nasce no prumo). */
export type Lugar = { x: number; y: number; e: number; g: number }
const L = (x: number, y: number, e: number, g: number): Lugar => ({ x, y, e, g })
export const LUGARES: Record<string, Lugar> = {
  vitral: L(-400, -90, 1.28, -7), oihora: L(360, 90, 1.22, 6),
  'ciclo-lancamentos': L(-1080, -480, 1.25, 4), 'cadastro-produtos': L(-1800, -330, 1.1, -10), 'banco-fotos': L(-1640, -1130, 1.12, 8),
  'gestor-anuncios': L(-2480, -960, 1.12, -6), 'radar-nichos': L(-820, -1250, 1.12, 12),
  'analytics-loja': L(1020, -500, 1.3, -8), 'ads-painel': L(1780, -330, 1.12, 9), 'calendario-marketing': L(1560, -1180, 1.12, -12),
  'gestao-creators': L(2440, -1010, 1.12, 5), 'radar-cupons': L(640, -1270, 1.12, 10),
  'gestao-pedidos': L(-1430, 340, 1.12, -9), 'wms-expedicao': L(-2200, 260, 1.2, 4), 'sincronizador-estoque': L(-1330, 1060, 1.16, -7),
  'compras-estoque': L(-2720, 860, 1.08, 8), 'conciliacao-frete': L(-2010, 940, 1.12, -4), 'motor-brindes': L(-2260, 1540, 1.08, 9),
  'regua-precos': L(1500, 330, 1.12, -8), 'gestor-promocoes': L(2290, 210, 1.15, 5), 'financeiro-pme': L(1960, 920, 1.12, 7), 'leitor-nfe': L(2680, 900, 1.08, -6),
  'central-alertas': L(-640, 600, 1.25, 6), 'fluxo-automacoes': L(800, 640, 1.25, -5), 'crm-atendimento': L(80, 930, 1.1, 8),
  'agenda-contatos': L(-660, 1500, 1.08, -11), 'quadro-tarefas': L(60, 1540, 1.08, 3), 'painel-vendas-tv': L(760, 1500, 1.08, -7), 'agente-aprovacoes': L(1480, 1480, 1.08, 10),
}

/** Onde fica o miolo da nebulosa de cada região, e onde o nome dela aparece de longe. */
export const NEBULOSAS: Record<Regiao['id'], { x: number; y: number }> = {
  proprios: { x: 0, y: -40 }, produto: { x: -1640, y: -760 }, marketing: { x: 1680, y: -780 }, pedidos: { x: -1980, y: 760 }, dinheiro: { x: 2090, y: 560 }, equipe: { x: 120, y: 1260 },
}
/** Paralaxe: quanto o fundo anda quando a constelação anda 1. Perto de 0 é longe; acima de 1 passa na frente. */
export const LONGE = .80
/** e quanto cada camada aproxima: a de longe cresce mais devagar */
export const expoente = (w: number) => 1 - (1 - w) * .75
/** Vista de chegada. */
export const CHEGADA = { x: -20, y: 60, z: 0.44 }
