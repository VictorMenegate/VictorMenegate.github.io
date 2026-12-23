/** Área livre da tela, em px de CSS, onde a constelação aberta deve caber. */
export type Area = { x: number; y: number; w: number; h: number }

export type Quadro = {
  /** posição na tela do centro e da base de cada constelação, e o tamanho dela em px */
  lugar(id: string): { x: number; y: number; base: number; tamanho: number }
  /** 0 no chão, 1 quando a subida terminou */
  subida: number
  zoom: number
}

export type Motor = {
  /** segundos da entrada */
  duracao: number
  /** sem placa de vídeo: céu parado, sem a subida */
  leve: boolean
  /** começa a subida do chão */
  subir(): Promise<void>
  /** vai direto ao céu */
  chegar(suave: boolean): void
  /** congela a entrada num segundo (gancho de teste) */
  congelar(segundo: number): void
  ir(id: string, area: Area, imediato?: boolean): void
  soltar(): void
  realce(id: string | null, imediato?: boolean): void
  /** desenha ou para de desenhar (aba escondida, exemplo aberto por cima) */
  ligar(ligado: boolean): void
  /** leva a vista até a constelação sem abrir, para o foco do teclado não ficar fora da tela */
  mostrar(id: string): void
  /** gancho de teste: põe a vista num ponto do mundo */
  olhar(x: number, y: number, z: number): void
  /** mostra a estrela cadente parada num ponto do caminho (fotos) */
  risca(k: number): void
  mover(dx: number, dy: number): void
  aproximar(fator: number): void
}

export type Ouvintes = {
  quadro(q: Quadro): void
  passar(id: string | null): void
  tocar(id: string | null): void
  chegou(): void
  parado(): void
  perdido(): void
}
