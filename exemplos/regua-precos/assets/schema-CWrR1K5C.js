import{a as e,i as t}from"./repositorio-dfnB-vcY.js";function n(e){e.exec(`
  CREATE TABLE IF NOT EXISTS canal (id TEXT PRIMARY KEY, nome TEXT NOT NULL UNIQUE, ordem INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS categoria (nome TEXT PRIMARY KEY);
  CREATE TABLE IF NOT EXISTS produto (
    sku TEXT PRIMARY KEY, nome TEXT NOT NULL,
    categoria TEXT NOT NULL REFERENCES categoria(nome),
    custo INTEGER NOT NULL CHECK (custo > 0)
  );
  CREATE TABLE IF NOT EXISTS versao (
    id INTEGER PRIMARY KEY, criada_em TEXT NOT NULL, autor TEXT NOT NULL, motivo TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('regra', 'volta', 'catalogo')),
    volta_a INTEGER REFERENCES versao(id),
    CHECK ((tipo = 'volta') = (volta_a IS NOT NULL))
  );
  CREATE TABLE IF NOT EXISTS regra (
    versao_id INTEGER NOT NULL REFERENCES versao(id), id INTEGER NOT NULL,
    nome TEXT NOT NULL, prioridade INTEGER NOT NULL, ativa INTEGER NOT NULL CHECK (ativa IN (0, 1)),
    canal_id TEXT REFERENCES canal(id), categoria TEXT REFERENCES categoria(nome), sku TEXT REFERENCES produto(sku),
    margem INTEGER CHECK (margem BETWEEN 0 AND 9000), imposto INTEGER CHECK (imposto BETWEEN 0 AND 9000),
    comissao TEXT CHECK (comissao IS NULL OR json_valid(comissao)),
    frete_valor INTEGER CHECK (frete_valor >= 0), frete_a_partir INTEGER CHECK (frete_a_partir >= 0),
    final TEXT CHECK (final IN ('centavo', '00', '90', '99', '9,90')),
    PRIMARY KEY (versao_id, id),
    CHECK (sku IS NULL OR categoria IS NULL),
    CHECK ((frete_valor IS NULL) = (frete_a_partir IS NULL))
  );
  CREATE TABLE IF NOT EXISTS preco (
    versao_id INTEGER NOT NULL REFERENCES versao(id), sku TEXT NOT NULL REFERENCES produto(sku),
    canal_id TEXT NOT NULL REFERENCES canal(id), custo INTEGER NOT NULL,
    preco INTEGER CHECK (preco > 0), lucro INTEGER, margem INTEGER,
    situacao TEXT NOT NULL CHECK (situacao IN ('exata', 'folga', 'sem_solucao', 'incompleta')),
    PRIMARY KEY (versao_id, sku, canal_id),
    CHECK ((preco IS NULL) = (situacao IN ('sem_solucao', 'incompleta')))
  );
  CREATE INDEX IF NOT EXISTS produto_categoria ON produto(categoria);
  `)}var r=[{id:`loja`,nome:`Loja própria`},{id:`mercadao`,nome:`Mercadão`},{id:`vitrine`,nome:`Vitrine`},{id:`praca`,nome:`Praça Nova`}],i=[[`Furação`,`FUR-013`,`Jogo de brocas, 13 peças`,3980],[`Furação`,`FUR-101`,`Furadeira de impacto 650 W`,14890],[`Furação`,`FUR-118`,`Parafusadeira 12 V`,18750],[`Furação`,`FUR-020`,`Broca chata, 6 peças`,2440],[`Furação`,`FUR-031`,`Serra copo bimetal 51 mm`,3190],[`Furação`,`FUR-044`,`Mandril de aperto rápido`,4670],[`Corte`,`COR-010`,`Estilete profissional 18 mm`,1180],[`Corte`,`COR-022`,`Serrote de poda 12”`,2760],[`Corte`,`COR-035`,`Alicate de corte 7”`,3420],[`Corte`,`COR-050`,`Tesoura de aviação`,4390],[`Corte`,`COR-104`,`Serra tico-tico 500 W`,16940],[`Corte`,`COR-120`,`Esmerilhadeira 4 1/2”`,15680],[`Medição`,`MED-005`,`Trena 5 m`,1460],[`Medição`,`MED-008`,`Trena 8 m emborrachada`,2590],[`Medição`,`MED-017`,`Paquímetro digital 150 mm`,5240],[`Medição`,`MED-024`,`Nível de alumínio 60 cm`,3370],[`Medição`,`MED-040`,`Medidor a laser 40 m`,11200],[`Medição`,`MED-061`,`Esquadro combinado 12”`,2980],[`Fixação`,`FIX-002`,`Bucha 8 mm, 100 unidades`,890],[`Fixação`,`FIX-011`,`Parafusos sortidos, 300 peças`,1970],[`Fixação`,`FIX-026`,`Chaves combinadas, 8 peças`,6150],[`Fixação`,`FIX-033`,`Jogo de soquetes, 40 peças`,9480],[`Fixação`,`FIX-047`,`Grampo tipo C 4”`,2230],[`Proteção`,`PRO-001`,`Óculos de proteção`,640],[`Proteção`,`PRO-009`,`Luva nitrílica, 3 pares`,1320],[`Proteção`,`PRO-014`,`Protetor auricular concha`,2850],[`Proteção`,`PRO-022`,`Máscara PFF2, 10 unidades`,2110],[`Proteção`,`PRO-030`,`Bota de segurança`,7890]],a=864e5;function o(n,o=new Date){if(n.get(`SELECT 1 FROM canal LIMIT 1`))return;let s=(e,t,n=0)=>({abaixoDe:e,bps:t,tarifa:n}),c=(e,t,n,r)=>({id:e,nome:t,prioridade:n,ativa:!0,canal:null,categoria:null,sku:null,parametros:{},...r}),l=[c(1,`Geral da empresa`,0,{parametros:{margem:1800,imposto:800,frete:{valor:0,aPartirDe:0},final:`90`}}),c(2,`Taxas da loja própria`,0,{canal:`loja`,parametros:{comissao:[s(null,399,40)],frete:{valor:1500,aPartirDe:19900}}}),c(3,`Taxas do Mercadão`,0,{canal:`mercadao`,parametros:{comissao:[s(7900,1400,650),s(null,1400)],frete:{valor:2190,aPartirDe:7900}}}),c(4,`Taxas da Vitrine`,0,{canal:`vitrine`,parametros:{comissao:[s(1e4,1800,400),s(null,1400,1600)]}}),c(5,`Taxas da Praça Nova`,0,{canal:`praca`,parametros:{comissao:[s(5e3,1800,300),s(null,1200)]}})],u=e=>({categoria:e[0],sku:e[1],nome:e[2],custo:e[3]});n.tx(()=>{r.forEach((e,t)=>n.run(`INSERT INTO canal VALUES (?, ?, ?)`,e.id,e.nome,t));for(let e of new Set(i.map(e=>e[0])))n.run(`INSERT INTO categoria VALUES (?)`,e);for(let e of i.map(u)){let t=e.sku===`FUR-118`?17600:e.custo;n.run(`INSERT INTO produto VALUES (?, ?, ?, ?)`,e.sku,e.nome,e.categoria,t)}let d=(r,i,s,c,l=`regra`)=>{e(n,{regras:c(t(n)),autor:i,motivo:s,tipo:l,agora:new Date(o.getTime()-r*a-r*47%400*6e4)})},f=e=>t=>[...t,e];d(62,`Helena Prado`,`Cadastro das regras de base`,()=>l),d(48,`Helena Prado`,`Medição vende bem com margem maior`,f(c(6,`Medição`,10,{categoria:`Medição`,parametros:{margem:2400}}))),d(35,`Davi Sales`,`Vitrine criou faixa intermediária`,e=>e.map(e=>e.id===4?{...e,parametros:{comissao:[s(8e3,2e3,400),s(2e4,1400,1600),s(null,1400,2600)]}}:e)),d(27,`Helena Prado`,`Proteção puxa a compra no Mercadão`,f(c(7,`Proteção no Mercadão`,20,{canal:`mercadao`,categoria:`Proteção`,parametros:{margem:1200,final:`99`}}))),n.run(`UPDATE produto SET custo = ? WHERE sku = ?`,18750,`FUR-118`),d(16,`Davi Sales`,`Custo de FUR-118: novo lote`,e=>e,`catalogo`),d(9,`Davi Sales`,`Aproximar da concorrência na Vitrine`,f(c(8,`Medição na Vitrine`,5,{canal:`vitrine`,categoria:`Medição`,parametros:{margem:2e3}}))),d(3,`Helena Prado`,`Furadeira em destaque até o fim do mês`,e=>[...e,c(9,`Furadeira em destaque`,30,{sku:`FUR-101`,parametros:{margem:1100,final:`9,90`}}),c(10,`Queima de corte`,40,{categoria:`Corte`,ativa:!1,parametros:{margem:500}})])})}export{n as criarTabelas,o as semear};