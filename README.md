# Um céu de projetos

Portfólio de Victor Menegate, desenvolvedor full stack (React, TypeScript, Node.js e SQL): um universo em aquarela pintado em volta de quem olha, com um planeta para cada projeto. A entrada atravessa as nuvens por dentro, olhando para cima, até sair no espaço.

**[victormenegate.github.io](https://victormenegate.github.io)**

![O céu com quatro planetas, cada um com o nome do projeto](docs/ceu.jpg)

## Como se usa

- Arraste para girar o céu. A roda do mouse dá a volta nele, e com Ctrl (ou a pinça) aproxima.
- Passe o mouse num planeta para ver uma prévia; no celular, segure o dedo.
- Clique para entrar: o planeta cobre a tela e abre o exemplo do projeto, que funciona ali mesmo.
- Com pressa? A página [Projetos](https://victormenegate.github.io/projetos/) traz os 31 com foto, texto e tecnologias.
- Cada projeto tem o próprio endereço, como [/projetos/wms-expedicao/](https://victormenegate.github.io/projetos/wms-expedicao/). Colado no LinkedIn ou no WhatsApp, o link mostra a tela dele.
- Teclado: Tab passa pelos planetas, as setas giram o céu, + e - aproximam, Enter entra, Esc volta.

![A página de projetos: as telas de cada um como fotos coladas no céu, com o planeta saindo de trás](docs/indice.jpg)

## Como é feito

TypeScript e WebGL2, sem biblioteca de 3D.

- **Tinta de verdade.** As camadas somam densidade óptica, e a cor final é o papel visto através dela. Claro é papel que sobrou, como na aquarela.
- **Por dentro de uma esfera.** O fundo é um cubo de seis faces com ângulos iguais, visto em projeção estereográfica. Planetas e estrelas têm lugar no espaço, e por isso escorregam uns na frente dos outros quando o céu gira.
- **Travessia.** As nuvens em que se entra são um volume calculado quadro a quadro.
- **Arte pronta.** O universo, as superfícies dos planetas, as nuvens e o nome são pintados por shaders num ateliê à parte (`src/atelie`) e chegam ao site como imagem. Os pincéis pesados levavam segundos para compilar e travavam a primeira visita; agora quem abre a página não compila nenhum deles.
- **Leve.** O céu aparece com 1,2 MB baixados. A versão nítida do universo, a superfície de perto de cada planeta e as fotos da página de projetos só vêm depois, quando fazem falta. A resolução cai em degraus se a placa não acompanha.
- **Um endereço por tela.** A montagem escreve um HTML para cada projeto, com título, texto e imagem próprios. A navegação troca de tela sem recarregar, e quem chega direto num projeto vê o exemplo antes de o céu começar a carregar.
- **Para todo mundo.** Quem pede menos movimento entra direto no céu, sem a subida. Sem WebGL2, a página de projetos abre no lugar do céu.

## Rodar

Precisa de Node 22.18 ou mais novo e pnpm.

```sh
pnpm install
pnpm dev
```

| Comando | O que faz |
| --- | --- |
| `pnpm check` | confere os tipos e roda os testes |
| `pnpm build` | monta o site em `dist/`, que é o que fica na branch `gh-pages` |
| `pnpm exemplos` | copia os exemplos dos outros repositórios, que ficam ao lado deste, depois do `build:demo` de cada um |
| `pnpm imagens <id>/<tela>=<captura.png>` | gera as telas e a foto de um projeto (Python com Pillow) |
| `node scripts/capas.mjs [id]` | faz a imagem que acompanha o link de cada projeto (precisa de `playwright-core` e de um Chrome) |
| `node scripts/arte.mjs <pasta>` e depois `python3 scripts/arte.py <pasta>` | pinta a arte de novo e comprime em `public/arte` (precisa de `playwright-core` e de um Chrome com placa de vídeo) |

Os exemplos do Vitral, do Oihora, da Interface do Linux e do Gastos Pessoais têm a fonte em `exemplos-fonte/`.

## Licença

MIT. O retrato e as telas dos projetos não entram na licença.
