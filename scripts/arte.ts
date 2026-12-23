// O ateliê: pinta na placa de vídeo o que o site carrega pronto. Quem chama é scripts/arte.mjs.
import '@fontsource/fondamento/latin-400.css'
import { assaNome, LETRA } from '../src/atelie/nome.ts'
import { assaNuvens } from '../src/atelie/nuvem.ts'
import { miniatura } from '../src/atelie/miniatura.ts'
import { assaRespingos } from '../src/atelie/respingos.ts'
import { Superficies } from '../src/atelie/superficie.ts'
import { Universo } from '../src/atelie/universo.ts'
import { apagar, type GL } from '../src/ceu/gl.ts'
import { assaPapel } from '../src/ceu/papel.ts'
import { PLANETAS, Planetas } from '../src/ceu/planetas.ts'

type Grava = (nome: string, l: number, a: number, b64: string) => Promise<void>
/** lado de cada face do universo: a que chega primeiro e a nítida */
const LEVE = 1024, NITIDA = 2048

export async function pintaTudo(grava: Grava, so: string[]) {
  const quer = (n: string) => !so.length || so.includes(n), gl: GL = document.createElement('canvas').getContext('webgl2')!; gl.getExtension('EXT_color_buffer_float')
  const salva = (nome: string, fb: WebGLFramebuffer | null, l: number, a: number) => {
    const d = new Uint8Array(l * a * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.readPixels(0, 0, l, a, gl.RGBA, gl.UNSIGNED_BYTE, d)
    let s = ''; for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode(...d.subarray(i, i + 0x8000)); return grava(nome, l, a, btoa(s))
  }
  if (quer('universo')) {
    const u = new Universo(gl)
    for (let f = 0; f < 6; f++) for (const [nome, lado] of [['universo', LEVE], ['nitido', NITIDA]] as const) { const t = u.face(f, lado); await salva(`${nome}-${f}`, t.fb, lado, lado); apagar(gl, t) }
  }
  if (quer('planetas') || quer('miniaturas')) {
    const S = new Superficies(gl), P = new Planetas(gl), papel = assaPapel(gl)
    for (const id of Object.keys(PLANETAS)) {
      const t = S.assa(id, 1536, 768); if (quer('planetas')) await salva(`planeta-${id}`, t.fb, t.l, t.a)
      if (quer('miniaturas')) {
        gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.generateMipmap(gl.TEXTURE_2D); P.mapas.set(id, t)
        const m = miniatura(gl, P, id, 560, papel); await salva(`mini-${id}`, m.fb, m.l, m.a); apagar(gl, m); P.mapas.delete(id)
      }
      apagar(gl, t)
    }
  }
  if (quer('respingos')) { const t = assaRespingos(gl); await salva('respingos', t.fb, t.l, t.a) }
  if (quer('nuvens')) { const v = assaNuvens(gl); for (const [i, t] of v.nuvens.entries()) await salva(`nuvem-${i}`, t.fb, t.l, t.a); await salva('dia', v.dia.fb, v.dia.l, v.dia.a) }
  if (quer('nome')) { await document.fonts.load(`400 40px "${LETRA}"`); for (const emPe of [false, true]) { const t = assaNome(gl, emPe); await salva(emPe ? 'nome-em-pe' : 'nome', t.fb, t.l, t.a) } }
}
