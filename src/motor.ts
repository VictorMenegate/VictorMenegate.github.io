export type Quadro = {
  /** onde cada planeta está na tela, em px: centro, raio e onde o nome começa */
  lugar(id: string): { x: number; y: number; raio: number; base: number; frente: boolean }
  /** 0 no chão, 1 quando a subida terminou */
  subida: number
  /** um lugar do céu, em px da tela; frente = falso quando está às costas */
  ponto(l: { x: number; y: number }): { x: number; y: number; frente: boolean }
  /** aproximação: 1 na vista de chegada */
  zoom: number
  /** na subida, o nome pintado: a base em px, quanto cresceu desde o começo e a força (0 a 1) do texto embaixo dele; null depois que passou */
  nome: { base: number; escala: number; forca: number } | null
}

export type Motor = {
  /** segundos da entrada */
  duracao: number
  /** sem placa de vídeo: céu parado, sem a subida */
  leve: boolean
  /** começa a subida do chão; volta quando ela começou */
  subir(): Promise<void>
  /** vai direto ao céu */
  chegar(suave: boolean): void
  /** congela a entrada num segundo (gancho de teste) */
  congelar(segundo: number): void
  /** mergulha no planeta até ele cobrir a tela; devolve os segundos do voo */
  ir(id: string, imediato?: boolean): number
  /** volta para onde estava antes de mergulhar */
  soltar(): void
  realce(id: string | null, imediato?: boolean): void
  /** atrás do índice: some com os planetas e olha um pouco para cima */
  calmo(sim: boolean, ja?: boolean): void
  /** o índice rolou tantos px: o céu gira junto, devagar */
  rolar(px: number): void
  /** desenha ou para de desenhar (aba escondida, exemplo aberto por cima) */
  ligar(ligado: boolean): void
  /** leva a vista até o planeta sem entrar, para o foco do teclado não ficar fora da tela */
  mostrar(id: string): void
  /** gancho de teste: põe a vista numa longitude e latitude, em graus */
  olhar(longitude: number, latitude: number, z: number): void
  /** mostra a estrela cadente parada num ponto do caminho (fotos) */
  risca(k: number): void
  mover(dx: number, dy: number): void
  aproximar(fator: number): void
}

export type Ouvintes = {
  quadro(q: Quadro): void
  passar(id: string | null): void
  tocar(id: string | null): void
  /** dedo parado em cima de um planeta */
  segurar(id: string): void
  /** a pessoa girou o céu */
  girou(): void
  chegou(): void
  parado(): void
  perdido(): void
}
