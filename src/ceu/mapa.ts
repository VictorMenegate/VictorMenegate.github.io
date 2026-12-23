import type { V3 } from './camera.ts'

/**
 * O céu é a parede de dentro de uma esfera, e a vista gira no meio dela. x = longitude, y = latitude (cresce para baixo), em unidades de mundo:
 * 1 unidade = 1 px com aproximação 1. RAIO é o raio da esfera dos planetas; dar a volta inteira custa VOLTA.
 */
export const RAIO = 2100
export const VOLTA = 2 * Math.PI * RAIO
export const GRAU = RAIO * Math.PI / 180
/** até onde se olha para cima e para baixo */
export const TETO = 62 * GRAU
export type Lugar = { x: number; y: number }
const L = (longitude: number, latitude: number): Lugar => ({ x: longitude * GRAU, y: -latitude * GRAU })
/** Os projetos próprios de frente para a chegada; os outros em volta, cada região no seu setor, 30 graus ou mais entre vizinhos. */
export const LUGARES: Record<string, Lugar> = {
  vitral: L(-14, 13), oihora: L(12, -12), 'interface-linux-windows': L(35, 11), 'gastos-pessoais': L(-36, -10),
  'regua-precos': L(79, -13), 'gestor-promocoes': L(45, -29), 'financeiro-pme': L(76, 22), 'leitor-nfe': L(13, -47),
  'ads-painel': L(80, -48), 'analytics-loja': L(115, 13), 'calendario-marketing': L(134, -52), 'gestao-creators': L(110, 47), 'radar-cupons': L(56, 51),
  'crm-atendimento': L(-167, -13), 'agenda-contatos': L(118, -21), 'quadro-tarefas': L(-166, -47), 'painel-vendas-tv': L(151, 16), 'central-alertas': L(157, -19), 'fluxo-automacoes': L(164, 49), 'agente-aprovacoes': L(-170, 22),
  'cadastro-produtos': L(-133, -27), 'banco-fotos': L(-101, 29), 'ciclo-lancamentos': L(-135, 12), 'gestor-anuncios': L(-137, 46), 'radar-nichos': L(-103, -48),
  'gestao-pedidos': L(-66, 47), 'wms-expedicao': L(-13, 48), 'sincronizador-estoque': L(-67, 14), 'compras-estoque': L(-72, -24), 'conciliacao-frete': L(-101, -7), 'motor-brindes': L(-39, -46),
}

/** a direção de um lugar visto do meio da esfera: x para a direita, y para cima, z para a frente */
export const direcao = ({ x, y }: Lugar): V3 => { const lo = x / RAIO, la = -y / RAIO, c = Math.cos(la); return [c * Math.sin(lo), Math.sin(la), c * Math.cos(lo)] }
export const lugarDe = (d: V3): Lugar => ({ x: Math.atan2(d[0], d[2]) * RAIO, y: -Math.asin(Math.max(-1, Math.min(1, d[1] / Math.hypot(...d)))) * RAIO })
/** a mesma longitude, contada do lado mais perto de x0 */
export const pertoDe = (x: number, x0: number) => x - VOLTA * Math.round((x - x0) / VOLTA)
/** ângulo entre dois lugares, em unidades de mundo */
export const separa = (a: Lugar, b: Lugar) => { const p = direcao(a), q = direcao(b); return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) * RAIO }

/** Onde o nome de cada região aparece de longe: o ponto mais folgado perto do meio dela, contando que o nome é largo. */
export function meioDaRegiao(ids: string[], raio: (id: string) => number): Lugar {
  const m = ids.map((i) => direcao(LUGARES[i])).reduce((s, d) => [s[0] + d[0], s[1] + d[1], s[2] + d[2]] as const, [0, 0, 0] as const), c = lugarDe(m); let melhor = c, nota = -Infinity
  for (let dx = -20; dx <= 20; dx += 2) for (let dy = -24; dy <= 24; dy += 2) {
    const y = Math.max(-34 * GRAU, Math.min(34 * GRAU, c.y + dy * GRAU)), p = { x: c.x + dx * GRAU / Math.cos(y / RAIO), y }
    const folga = Math.min(...Object.entries(LUGARES).map(([i, l]) => Math.hypot(Math.max(0, Math.abs(pertoDe(l.x, p.x) - p.x) * Math.cos(y / RAIO) - 380), l.y - y) - raio(i)))
    const n = Math.min(folga, 240) - Math.hypot(dx, dy) * 4.4; if (n > nota) { nota = n; melhor = p }
  }
  return melhor
}
/** Vista de chegada. */
export const CHEGADA = { x: 0, y: 0, z: .44 }
