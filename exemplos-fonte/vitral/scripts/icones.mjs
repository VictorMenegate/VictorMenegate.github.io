// icones.mjs <pasta com os svg do Lucide>: escreve src/icones.ts só com os ícones que o exemplo usa.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const pasta = process.argv[2]
const nomes = `messages-square folder folder-open search archive archive-restore bell plus x ellipsis arrow-up arrow-down
chevron-down chevron-up chevron-right chevron-left copy check check-check terminal book-open file-pen file-pen-line file-plus file-diff file-text file-code folder-search text-search
map wand-sparkles shield-off triangle-alert columns-2 pencil external-link rotate-ccw keyboard trash list-tree list-todo send
square-slash undo-2 play at-sign folder-plus menu git-branch lightbulb bot workflow zap clock circle circle-check circle-check-big circle-play compass settings mic hand
square minus pin pin-off panel-right-close circle-user-round message-circle rotate-ccw-clock`.split(/\s+/)
const miolo = (n) => readFileSync(join(pasta, n + '.svg'), 'utf8').replace(/^[\s\S]*?<svg[\s\S]*?>|<\/svg>\s*$/g, '').replace(/\s*\n\s*/g, '').replace(/ \/>/g, '/>').trim()
writeFileSync(new URL('../src/icones.ts', import.meta.url), `// Gerado por scripts/icones.mjs. Ícones do Lucide (https://lucide.dev), licença ISC.
export const ICONES = {
${nomes.map((n) => `  '${n}': '${miolo(n)}',`).join('\n')}
} as const
export type Icone = keyof typeof ICONES
`)
