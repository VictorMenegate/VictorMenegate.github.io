import { tituloDoUso, usoCompleto } from './partes.ts'
import { ehProprio, projeto, regiaoDe, vizinho, type Projeto } from './projetos.ts'
import { pincelada, semear } from './tinta.ts'

const el = document.getElementById('ficha')!
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const tela = (p: Projeto, t: string) => `./telas/${p.id}/${t}.webp`

export function pintarFicha(id: string) {
  const p = projeto(id)!, antes = vizinho(id, -1), depois = vizinho(id, 1)
  const [largura, altura] = [1360, 860]
  el.innerHTML = `
<div class="ficha-topo"><button type="button" class="volta" data-fechar>Voltar ao céu</button><span class="ficha-vizinhos"><a href="#/${antes.id}" rel="prev" aria-label="Anterior: ${esc(antes.nome)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12.4C14.6 11.6 9.5 12 5 12.2M10.6 6.2C9 8.4 7.2 10.5 5 12.2c2.3 1.3 4.4 3.2 6 5.4"/></svg></a><a href="#/${depois.id}" rel="next" aria-label="Próxima: ${esc(depois.nome)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.4c4.4-.8 9.5-.4 14-.2M13.4 6.2c1.6 2.2 3.4 4.3 5.6 6-2.3 1.3-4.4 3.2-6 5.4"/></svg></a></span></div>
<h2 id="ficha-nome" tabindex="-1">${esc(p.nome)}</h2>
<p class="ficha-faz">${esc(p.faz)}</p>
<a class="ficha-foto" href="#/${id}/exemplo" aria-label="Abrir o exemplo de ${esc(p.nome)}"><img src="${tela(p, p.telas[0])}" width="${largura}" height="${altura}" alt="Tela de ${esc(p.nome)}" decoding="async"></a>
<div class="ficha-ir"><a class="tinta" href="#/${id}/exemplo">Abrir exemplo</a>${p.codigo ? `<a class="risco" href="${p.codigo}" target="_blank" rel="noopener">Código</a>` : ''}${p.site ? `<a class="risco" href="${p.site}" target="_blank" rel="noopener">Site</a>` : ''}</div>
<h3>${tituloDoUso(p)}</h3>
<p class="ficha-uso">${esc(usoCompleto(p))}</p>
<div class="ficha-telas" role="group" aria-label="Telas">${p.telas.map((t, i) => `<button type="button" aria-pressed="${i === 0}" aria-label="Tela ${i + 1}" data-tela="${t}"><img src="${tela(p, t)}" alt="" width="${largura}" height="${altura}" loading="lazy" decoding="async"></button>`).join('')}</div>
${ehProprio(p) ? '' : '<p class="ficha-nota">Esta versão foi reescrita do zero, com código aberto e dados inventados.</p>'}`
  el.style.setProperty('--tinta', pincelada('#1f3f8f', 210, 58, semear(id), 1.15))
  el.style.setProperty('--fita', pincelada(regiaoDe(p).cor, 120, 30, semear(id) + 7, 0.75))
  el.scrollTop = 0
}

el.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.ficha-telas button')
  if (!b) return
  for (const x of el.querySelectorAll('.ficha-telas button')) x.setAttribute('aria-pressed', String(x === b))
  el.querySelector<HTMLImageElement>('.ficha-foto img')!.src = b.querySelector('img')!.src
})
