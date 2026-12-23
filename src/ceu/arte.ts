/** A arte do céu vem pintada em public/arte (scripts/arte.mjs). O começo do index.html já pediu a que a primeira tela usa. */
declare global { interface Window { __arte?: Record<string, Promise<Blob>> } }
const caixa = window.__arte ??= {}, crua: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }

export const busca = (nome: string) => caixa[nome] ??= fetch(`./arte/${nome}.webp`).then((r) => { if (!r.ok) throw new Error(`${nome}: ${r.status}`); return r.blob() })
/** decodifica fora da linha principal; se a busca falhou, tenta mais uma vez */
export const folha = async (nome: string) => createImageBitmap(await busca(nome).catch(() => { delete caixa[nome]; return busca(nome) }), crua)
export const recorta = (de: ImageBitmap, x: number, y: number, l: number, a: number) => createImageBitmap(de, x, y, l, a, crua)

export const NUVENS = 5
export const nomeDaVez = () => innerWidth < innerHeight ? 'nome-em-pe' : 'nome'
/** o que a subida mostra antes das estrelas */
export const daEntrada = () => ['dia', nomeDaVez(), ...Array.from({ length: NUVENS }, (_, i) => `nuvem-${i}`)]
