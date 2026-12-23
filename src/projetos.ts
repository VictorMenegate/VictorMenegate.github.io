export type Regiao = { id: string; nome: string; cor: string }

// A ordem é a da leitura na página de projetos. A cor é a do pigmento da nebulosa.
export const REGIOES: Regiao[] = [
  { id: 'proprios', nome: 'Por conta própria', cor: '#c99a2e' },
  { id: 'pedidos', nome: 'Pedidos e galpão', cor: '#b9772c' },
  { id: 'produto', nome: 'Produto', cor: '#2f7f74' },
  { id: 'dinheiro', nome: 'Preço e dinheiro', cor: '#7f8a2f' },
  { id: 'marketing', nome: 'Marketing', cor: '#c9546a' },
  { id: 'equipe', nome: 'Equipe', cor: '#6d58a8' },
]

export type Projeto = {
  id: string
  nome: string
  regiao: string
  faz: string
  uso: string
  /** do que é feito, começando pelo que as vagas mais pedem */
  pilha: string[]
  /** arquivos em public/telas/<id>/, sem extensão; a primeira é a de abertura */
  telas: string[]
  codigo?: string
  site?: string
}

const CASA = 'https://github.com/VictorMenegate/'
/** abre o texto de uso dos apps que já rodaram em empresa; os que não entraram na rotina dizem para quem foram feitos */
export const USO_COMUM = 'Já usado numa empresa com mais de 80 funcionários.'
export const usado = (p: Projeto) => !p.uso.startsWith('Feito para')

/** a base dos 27 que vieram da plataforma da empresa: todos têm também testes, Docker e integração contínua, que só checa: quem publica versão sozinho é o Vitral */
export const BASE = ['React', 'TypeScript', 'Node.js', 'SQL']

const app = (regiao: string, id: string, nome: string, faz: string, uso: string, telas: string[]): Projeto =>
  ({ id, nome, regiao, faz, uso, pilha: BASE, telas: ['inicio', ...telas], codigo: CASA + id })

export const PROJETOS: Projeto[] = [
  {
    id: 'oihora', nome: 'Oihora', regiao: 'proprios', site: 'https://oihora.com.br', telas: ['inicio', 'exemplo'],
    faz: 'Agenda e atendimento pelo WhatsApp para quem trabalha com hora marcada.',
    uso: 'No ar em oihora.com.br desde dezembro de 2026.',
    pilha: ['Next.js', 'TypeScript', 'Node.js', 'PostgreSQL', 'Redis', 'LLM'],
  },
  {
    id: 'vitral', nome: 'Vitral', regiao: 'proprios', codigo: CASA + 'vitral', telas: ['inicio', 'canal', 'fluxo'],
    faz: 'Vários chats de programação com IA lado a lado, num app de computador feito em Rust.',
    uso: 'Uso todo dia para trabalhar com vários agentes de código ao mesmo tempo.',
    pilha: ['Agentes de IA', 'Rust', 'CI/CD'],
  },
  {
    id: 'gastos-pessoais', nome: 'Gastos Pessoais', regiao: 'proprios', telas: ['inicio', 'robo', 'extrato'],
    faz: 'As contas da casa num lugar só: orçamento, metas, leitura de extrato e um robô no WhatsApp.',
    uso: 'Uso em casa para acompanhar as contas do mês.',
    pilha: ['Next.js', 'React', 'TypeScript', 'PostgreSQL', 'LLM'],
  },
  {
    id: 'interface-linux-windows', nome: 'Interface do Linux', regiao: 'proprios', codigo: CASA + 'interface-linux-windows', telas: ['inicio', 'visao-geral', 'lateral'],
    faz: 'A barra, as janelas lado a lado e a visão geral que uso no Linux, por cima do Windows.',
    uso: 'Feita para o meu computador de casa. Por enquanto roda num Windows 11 de teste.',
    pilha: ['C++', 'QML', 'Python', 'PowerShell'],
  },
  app('pedidos', 'gestao-pedidos', 'Gestão de Pedidos', 'Pedidos de vários canais num formato só, com a margem real de cada um.', 'A equipe consulta os pedidos de todos os canais e confere a margem de cada um.', ['margem', 'canais']),
  app('pedidos', 'wms-expedicao', 'WMS Expedição', 'Separação, conferência e embarque com leitor de código de barras.', 'O galpão separa, confere e despacha os pedidos por aqui.', ['conferencia', 'embarque']),
  app('pedidos', 'sincronizador-estoque', 'Sincronizador de Estoque', 'Calcula o estoque certo de cada canal, publica a diferença e segura o que parece erro.', 'Roda sozinho o dia todo e atualiza o estoque em cada canal de venda.', ['canais', 'divergencias']),
  app('pedidos', 'compras-estoque', 'Compras e Estoque', 'O que comprar hoje, quanto e de quem, com a conta explicada.', 'Feito para a equipe de compras de uma empresa com mais de 80 funcionários decidir o que repor.', ['ordem', 'estoque']),
  app('pedidos', 'conciliacao-frete', 'Conciliação de Frete', 'Confere a fatura da transportadora contra o contrato e aponta o que contestar.', 'A equipe compara o frete cobrado com o cotado, por canal e por transportadora.', ['analise', 'contestacao']),
  app('pedidos', 'motor-brindes', 'Motor de Brindes', 'Regras de brinde por campanha, com simulador de carrinho.', 'Guarda as regras do brinde de cada campanha e diz o que vai em cada pedido.', ['campanha', 'brindes']),
  app('produto', 'cadastro-produtos', 'Cadastro de Produtos', 'Produtos, variações e kits em que cada campo tem um dono.', 'Preço, custo, medidas e dados fiscais dos produtos são mantidos aqui.', ['kit', 'sincronizacao']),
  app('produto', 'banco-fotos', 'Banco de Fotos', 'O que falta fotografar, o que espera aprovação e o que está repetido.', 'Guarda as fotos dos produtos, e daqui elas vão para a loja.', ['grade', 'pendencias']),
  app('produto', 'ciclo-lancamentos', 'Ciclo de Lançamentos', 'Do rascunho à venda, com os prazos contados para trás a partir do lançamento.', 'Cada setor vê o que falta para lançar um produto e é avisado quando chega a sua vez.', ['ficha', 'calendario']),
  app('produto', 'gestor-anuncios', 'Gestor de Anúncios', 'Anúncios de vários canais num lugar só, com nota de qualidade e edição em massa.', 'Feito para o time de vendas online de uma empresa com mais de 80 funcionários ajustar os anúncios de todos os canais num lugar só.', ['anuncio', 'massa']),
  app('produto', 'radar-nichos', 'Radar de Nichos', 'Pontua categorias de mercado para achar onde vale competir.', 'A gestão compara categorias de mercado para ver em quais vale entrar.', ['categoria', 'comparar']),
  app('dinheiro', 'regua-precos', 'Régua de Preços', 'Acha o menor preço que entrega a margem pedida e mostra de onde veio cada centavo.', 'As regras de preço de cada canal, conferidas pelo comercial, ficam aqui.', ['impacto', 'catalogo']),
  app('dinheiro', 'gestor-promocoes', 'Gestor de Promoções', 'Mostra onde duas ofertas se cruzam e barra a que fura a margem.', 'Feito para o comercial de uma empresa com mais de 80 funcionários ver a margem de cada item antes de entrar numa promoção.', ['simular', 'promocao']),
  app('dinheiro', 'financeiro-pme', 'Financeiro PME', 'Contas a pagar e receber, caixa projetado e conciliação bancária.', 'Feito para o financeiro de uma empresa com mais de 80 funcionários acompanhar contas, caixa e conciliação.', ['caixa', 'conciliacao']),
  app('dinheiro', 'leitor-nfe', 'Leitor de NF-e', 'Lê a nota fiscal, confere as contas e aponta os números que faltam.', 'Arquiva as notas fiscais sozinho; a equipe busca e baixa por aqui.', ['nota', 'numeracao']),
  app('marketing', 'ads-painel', 'Painel de Ads', 'Campanhas pagas decididas pelo lucro que sobra depois da mídia.', 'Todo dia cedo a equipe recebe o resultado dos anúncios do dia anterior, canal por canal.', ['campanha', 'ritmo']),
  app('marketing', 'analytics-loja', 'Analytics de Loja', 'Funil, recompra e atribuição calculados a partir do evento bruto.', 'As mudanças feitas na loja virtual são anotadas aqui e aparecem no gráfico de vendas.', ['recompra', 'atribuicao']),
  app('marketing', 'calendario-marketing', 'Calendário de Marketing', 'Campanhas da semana medidas contra o que a equipe dá conta.', 'Feito para o marketing de uma empresa com mais de 80 funcionários planejar as campanhas da semana.', ['semana', 'equipe']),
  app('marketing', 'gestao-creators', 'Gestão de Creators', 'Parcerias com creators, do primeiro contato ao pagamento.', 'O marketing cuida das parcerias, dos cupons e dos envios; o financeiro registra as comissões.', ['ficha', 'campanhas']),
  app('marketing', 'radar-cupons', 'Radar de Cupons', 'Junta cupons de várias fontes e calcula a melhor combinação.', 'Roda sozinho todo dia e avisa a equipe quando há cupom que vale a pena.', ['cupom', 'melhor-preco']),
  app('equipe', 'crm-atendimento', 'CRM de Atendimento', 'Caixa única de conversas, com prazo contado em horas de expediente.', 'O atendimento responde clientes de vários canais, com fila, prazo e responsável.', ['funil', 'cliente']),
  app('equipe', 'agenda-contatos', 'Cadastro de Contatos', 'Clientes e fornecedores com validação fiscal e mesclagem que se desfaz.', 'Feito para uma empresa com mais de 80 funcionários manter clientes e fornecedores num cadastro só.', ['duplicados', 'mesclar']),
  app('equipe', 'quadro-tarefas', 'Quadro de Tarefas', 'Tarefas em quadro, lista e calendário, com fórmulas próprias de cada lista.', 'As equipes abrem, distribuem e acompanham as tarefas do dia por aqui.', ['lista', 'calendario']),
  app('equipe', 'painel-vendas-tv', 'Painel de Vendas TV', 'Quanto vendeu, quanto falta e quantos minutos o dia está adiantado.', 'Fica ligado na TV do escritório com as vendas do dia e quanto falta para a meta.', ['inicio-tv', 'mes']),
  app('equipe', 'central-alertas', 'Central de Alertas', 'Detectores que vigiam a operação e só chamam quando há algo novo a dizer.', 'Vigia a operação sozinho e avisa a equipe quando um pedido atrasa ou algo para de funcionar.', ['incidente', 'detectores']),
  app('equipe', 'fluxo-automacoes', 'Fluxo de Automações', 'Desenhe o fluxo, ligue o gatilho e veja por onde cada item passou.', 'Automações como essas rodam o dia todo, ligando um sistema ao outro.', ['execucao', 'fluxos']),
  app('equipe', 'agente-aprovacoes', 'Agente com Aprovações', 'Um agente que propõe mudanças na loja e pergunta antes das importantes.', 'Um agente sugere mudanças nos anúncios e uma pessoa aprova ou recusa.', ['regua', 'execucoes']),
]

export const projeto = (id: string) => PROJETOS.find((p) => p.id === id)
export const regiaoDe = (p: Projeto) => REGIOES.find((r) => r.id === p.regiao)!
export const daRegiao = (id: string) => PROJETOS.filter((p) => p.regiao === id)
export const ehProprio = (p: Projeto) => p.regiao === 'proprios'
