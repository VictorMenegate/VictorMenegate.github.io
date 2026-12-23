# Um céu de projetos

Meu portfólio: um universo em aquarela em que cada constelação é um projeto. A entrada atravessa as nuvens por dentro, olhando para cima, até sair no espaço.

![O céu com as constelações, cada uma com o nome do projeto](docs/ceu.jpg)

## Como se usa

- Arraste para andar, role para aproximar, clique numa constelação para abrir a ficha.
- Cada ficha diz o que o projeto faz, onde é usado e abre um exemplo que funciona no navegador.
- O índice traz os 29 projetos em texto, para quem prefere ler ou não tem WebGL2.
- Teclado: Tab passa pelas constelações, setas andam pelo céu, Esc volta.

![A ficha de um projeto ao lado da constelação dele](docs/ficha.jpg)

## Como é feito

TypeScript e WebGL2, sem biblioteca de 3D: céu, nuvens e estrelas são calculados na hora de abrir.

- **Tinta de verdade.** As camadas somam densidade óptica, e a cor final é o papel visto através dela. Claro é papel que sobrou, como na aquarela.
- **Travessia.** As nuvens de dentro são um volume calculado quadro a quadro; as da abertura são o mesmo tipo de volume, pintado uma vez.
- **Universo.** Uma função da posição no mundo: a base é pintada uma vez e, quando a vista para, o trecho à mostra é repintado na resolução da tela.
- **Leve.** A resolução cai em degraus se a placa de vídeo não acompanha, e nada é desenhado com a tela parada. Quem pede menos movimento entra direto no céu, e sem placa de vídeo o universo vem já pintado (`public/universo.webp`).

## Rodar

Precisa de Node 22.18 ou mais novo e pnpm.

```sh
pnpm install
pnpm dev
```

`pnpm check` confere os tipos e roda os testes. `pnpm exemplos` copia os exemplos dos outros repositórios, que ficam ao lado deste, depois do `build:demo` de cada um. Os do Vitral e do Oihora têm a fonte em `exemplos-fonte/`.

## Licença

MIT. O retrato e as telas dos projetos não entram na licença.
