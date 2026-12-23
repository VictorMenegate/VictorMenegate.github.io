import { botaoSimb, h, simb, simples, texto } from '../dom.ts'
import { icone } from '../icones.ts'
import { abrir, definirTitulo, programas, type Conteudo, type Janela } from '../janelas.ts'
import { faixas, tocar } from '../midia.ts'
import type { Simbolo } from '../simbolos.ts'
import { todas } from '../janelas.ts'
import { barraTitulo } from './moldura.ts'
import papel from '../imagens/papel.webp'

// Gerenciador de arquivos com uma árvore inventada. Texto abre no bloco de notas, música toca na barra.

type Tipo = 'texto' | 'imagem' | 'musica' | 'planilha'
export interface Arquivo { nome: string; tipo: Tipo; tamanho: string; dado?: string; pinta?: string }
export interface Pasta { nome: string; itens: (Pasta | Arquivo)[]; simbolo?: Simbolo }

export const ehPasta = (x: Pasta | Arquivo): x is Pasta => 'itens' in x

export const RAIZ: Pasta = {
  nome: 'Início', simbolo: 'home',
  itens: [
    { nome: 'Área de Trabalho', simbolo: 'desktop_windows', itens: [
      { nome: 'Leia-me.txt', tipo: 'texto', tamanho: '1 KB', dado: 'Esta pasta é de mentira, mas os arquivos abrem.\n\nTexto abre aqui no Bloco de Notas.\nMúsica começa a tocar na barra de cima.\nImagem abre ali mesmo.' },
    ] },
    { nome: 'Documentos', simbolo: 'description', itens: [
      { nome: 'Projeto da estante', itens: [
        { nome: 'Medidas.txt', tipo: 'texto', tamanho: '1 KB', dado: 'Altura 180 cm\nLargura 92 cm\nFundo 30 cm\n\nCinco prateleiras de 18 mm.' },
        { nome: 'Material.csv', tipo: 'planilha', tamanho: '2 KB', dado: 'peça;quantidade\nlateral;2\nprateleira;5\nfundo;1\nparafuso;24' },
      ] },
      { nome: 'Ideias.txt', tipo: 'texto', tamanho: '1 KB', dado: 'Plantar manjericão na varanda\nAprender a fazer pão\nTrocar a lâmpada do corredor' },
      { nome: 'Medidas da barra.txt', tipo: 'texto', tamanho: '1 KB', dado: 'Barra: 40\nVão entre janelas: 4 de cada lado\nMargem da tela: 5\nRaio das janelas: 18\nÁreas: 5' },
      { nome: 'Compras.txt', tipo: 'texto', tamanho: '1 KB', dado: 'café\narroz\ntomate\nqueijo\nlaranja' },
    ] },
    { nome: 'Downloads', simbolo: 'download', itens: [
      { nome: 'Receita de pão.txt', tipo: 'texto', tamanho: '2 KB', dado: '500 g de farinha\n350 ml de água\n10 g de sal\n5 g de fermento\n\nMisturar, descansar 12 horas, dobrar, assar a 230 graus.' },
    ] },
    { nome: 'Imagens', simbolo: 'image', itens: [
      { nome: 'Serra e lago.webp', tipo: 'imagem', tamanho: '57 KB', pinta: `center / cover url("${papel}")` },
      { nome: 'Três cores.png', tipo: 'imagem', tamanho: '12 KB', pinta: 'linear-gradient(100deg, #96cdf8 0 33.3%, #004b70 33.4% 66.6%, #384956 66.7%)' },
      { nome: 'Duna.png', tipo: 'imagem', tamanho: '31 KB', pinta: 'radial-gradient(circle at 70% 30%, #fff3d6 0 9%, transparent 9.5%), radial-gradient(120% 60% at 20% 105%, #b86d3c 0 60%, transparent 60.5%), radial-gradient(130% 70% at 90% 110%, #d99355 0 60%, transparent 60.5%), linear-gradient(#e9b47a, #f7dcb0)' },
    ] },
    { nome: 'Músicas', simbolo: 'music_note', itens: faixas.map((f) => ({ nome: `${f.titulo}.mp3`, tipo: 'musica' as const, tamanho: `${(f.dur * 0.032).toFixed(1).replace('.', ',')} MB` })) },
  ],
}

const SIMBOLO: Record<Tipo, Simbolo> = { texto: 'article', imagem: 'image', musica: 'music_note', planilha: 'description' }

function pastaDesenho(): SVGSVGElement { return icone('arquivos', 44) }

/** Abre um arquivo no programa certo. Devolve falso quando a imagem deve abrir na própria janela. */
export function abrirArquivo(a: Arquivo): boolean {
  if (a.tipo === 'imagem') return false
  if (a.tipo === 'musica') {
    if (!todas().some((j) => j.app === 'navegador')) abrir('navegador')
    tocar(faixas.findIndex((f) => a.nome.startsWith(f.titulo)))
    return true
  }
  abrir('notas', { dado: `${a.nome}\n${a.dado ?? ''}` })
  return true
}

function montar(j: Janela): Conteudo {
  let caminho: Pasta[] = [RAIZ]
  const passado: Pasta[][] = []
  let escolhido: string | null = null
  let filtro = ''

  const grade = h('div', { class: 'arq-grade', role: 'listbox', 'aria-label': 'Arquivos', 'data-rola': '' })
  const trilha = h('nav', { class: 'arq-trilha', 'aria-label': 'Caminho' })
  const lado = h('nav', { class: 'arq-lado', 'aria-label': 'Pastas' })
  const pe = h('footer', { class: 'arq-pe' })
  const nome = h('span', null)
  const ver = h('div', { class: 'arq-ver', hidden: true })
  const procurar = h('input', { type: 'text', placeholder: 'Filtrar', 'aria-label': 'Filtrar nesta pasta', oninput: () => { filtro = procurar.value; mostrar() } })
  const voltar = botaoSimb('arrow_back', 'Voltar', () => { const c = passado.pop(); if (c) { caminho = c; limpar() } }, 18)
  const subir = botaoSimb('arrow_upward', 'Pasta de cima', () => { if (caminho.length > 1) ir(caminho.slice(0, -1)) }, 18)

  const aqui = (): Pasta => caminho.at(-1)!
  function limpar(): void { escolhido = null; filtro = ''; procurar.value = ''; ver.hidden = true; mostrar() }
  function ir(c: Pasta[]): void { passado.push(caminho); caminho = c; limpar() }
  function entrar(x: Pasta | Arquivo): void {
    if (ehPasta(x)) { ir([...caminho, x]); return }
    if (abrirArquivo(x)) return
    ver.replaceChildren(h('div', { class: 'arq-img', role: 'img', 'aria-label': x.nome, style: `background:${x.pinta ?? '#ddd'}` }),
      h('div', { class: 'arq-ver-pe' }, h('span', null, x.nome), h('button', { type: 'button', onclick: () => { ver.hidden = true } }, 'Fechar')))
    ver.hidden = false
  }

  function mostrar(): void {
    const p = aqui()
    texto(nome, p.nome)
    definirTitulo(j, `${p.nome} - Arquivos`)
    voltar.disabled = !passado.length
    subir.disabled = caminho.length < 2
    trilha.replaceChildren(...caminho.map((c, i) => [i ? simb('chevron_right', 15) : null, h('button', { type: 'button', onclick: () => { if (i < caminho.length - 1) ir(caminho.slice(0, i + 1)) } }, c.nome)]).flat().filter((x) => x !== null))
    lado.replaceChildren(...[RAIZ, ...RAIZ.itens.filter(ehPasta)].map((c) => h('button', {
      type: 'button', class: (c === RAIZ ? caminho.length === 1 : caminho[1] === c) ? 'sim' : '', onclick: () => ir(c === RAIZ ? [RAIZ] : [RAIZ, c]),
    }, simb(c.simbolo ?? 'folder', 17), h('span', null, c.nome))))
    const itens = p.itens.filter((x) => simples(x.nome).includes(simples(filtro)))
    grade.replaceChildren(...itens.map((x) => {
      const b = h('button', { type: 'button', class: `arq-item${escolhido === x.nome ? ' sim' : ''}`, role: 'option', 'aria-selected': String(escolhido === x.nome), title: x.nome },
        ehPasta(x) ? pastaDesenho() : x.tipo === 'imagem' ? h('span', { class: 'arq-mini', style: `background:${x.pinta ?? ''}` }) : h('span', { class: `arq-folha t-${x.tipo}` }, simb(SIMBOLO[x.tipo], 20)),
        h('span', { class: 'arq-nome' }, x.nome),
        h('small', null, ehPasta(x) ? `${x.itens.length} ${x.itens.length === 1 ? 'item' : 'itens'}` : x.tamanho))
      // Dois cliques abrem, como no Windows. No toque, um só.
      b.addEventListener('click', (e) => {
        if ((e as PointerEvent).pointerType === 'touch' || (escolhido === x.nome && e.detail === 0)) { entrar(x); return }
        escolhido = x.nome
        for (const o of grade.children) o.classList.toggle('sim', o === b)
        rodape()
      })
      b.addEventListener('dblclick', () => entrar(x))
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); entrar(x) } })
      return b
    }))
    if (!itens.length) grade.append(h('p', { class: 'arq-vazio' }, filtro ? 'Nada com esse nome nesta pasta.' : 'Pasta vazia.'))
    rodape()
  }
  function rodape(): void {
    const x = aqui().itens.find((i) => i.nome === escolhido)
    const n = aqui().itens.length
    texto(pe, x ? `${x.nome}, ${ehPasta(x) ? 'pasta' : x.tamanho}` : `${n} ${n === 1 ? 'item' : 'itens'}`)
  }

  const el = h('div', { class: 'win arq' },
    barraTitulo(j, nome),
    h('div', { class: 'arq-barra' }, voltar, subir, trilha, h('label', { class: 'arq-busca' }, simb('search', 16), procurar)),
    h('div', { class: 'arq-meio' }, lado, grade, ver),
    pe)
  mostrar()
  return { el }
}

programas.arquivos = {
  nome: 'Arquivos', processo: 'arquivos', montar,
  solta: (l, a, c) => c ? { x: l * 0.06, y: a * 0.12, l: l * 0.86, a: a * 0.5 } : { x: l * 0.16, y: a * 0.18, l: Math.min(760, l * 0.56), a: Math.min(470, a * 0.6) },
}
