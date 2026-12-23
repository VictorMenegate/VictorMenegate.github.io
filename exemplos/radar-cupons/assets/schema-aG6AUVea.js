import{f as e,s as t}from"./cupom-BTgl7SLu.js";import{r as n}from"./coleta-DO-vEo1f.js";var r=`{produto}
[De {de} por {por} ({desconto} a menos)]
Loja: {loja}
[Cupom: {cupons}]
[Vale até {validade}]`,i=[[`Café torra média, 1 kg`,`Café em grãos`,`Café`,[8990,9290,8790],7200],[`Café torra clara, 250 g`,`Café em grãos`,`Café`,[3490,3290,null]],[`Moedor manual inox`,`Moedores`,`Café`,[15990,14990,16490],12e3],[`Moedor elétrico 40 mm`,`Moedores`,`Café`,[48900,51900,47900]],[`Caderno pautado A5`,`Cadernos`,`Papelaria`,[4290,3990,4190]],[`Caderno pontilhado A4`,`Cadernos`,`Papelaria`,[6490,6290,null]],[`Caneta tinteiro, pena F`,`Canetas`,`Papelaria`,[12900,13900,12490],9900],[`Canetas gel, 12 cores`,`Canetas`,`Papelaria`,[3890,3690,3990]],[`Parafusadeira 12 V`,`Furadeiras`,`Ferramentas`,[27900,null,26990],23e3],[`Furadeira de impacto 650 W`,`Furadeiras`,`Ferramentas`,[31900,null,32900]],[`Jogo de chaves, 24 peças`,`Chaves`,`Ferramentas`,[11990,12490,10990]],[`Vaso de cerâmica 22 cm`,`Vasos`,`Plantas`,[7990,8490,7690]],[`Kit de jardinagem, 5 peças`,`Jardim`,`Plantas`,[9990,9490,null],8e3],[`Halteres 5 kg, par`,`Halteres`,`Esporte`,[14990,15490,13990]],[`Tapete de ioga 6 mm`,`Ioga`,`Esporte`,[11900,10990,12490]],[`Garrafa térmica 950 ml`,`Garrafas`,`Esporte`,[13990,12990,13490],void 0,0]],[a,o,s,c,l]=[`feed-mercadao`,`planilha-vitrine`,`boletim-praca`,`mural`,`clube`],u=[{loja:`Mercadão`,codigo:`CAFE15`,valor:1500,minimo:8e3,teto:3e3,categoria:`Café`,acumula:1,fim:9,uso:30,ritmo:1,fontes:[a,l,c],mural:`Cupom CAFE15 no Mercadão: 15% em café, mínimo R$ 60, máximo R$ 30`},{loja:`Mercadão`,codigo:`BEMVINDO30`,tipo:`fixo`,valor:3e3,minimo:15e3,primeira:1,uso:12,ritmo:.1,fontes:[a,c]},{loja:`Mercadão`,codigo:`LEVA20`,tipo:`fixo`,valor:2e3,minimo:2e4,acumula:1,fim:76,uso:45,ritmo:.4,fontes:[a,l]},{loja:`Mercadão`,codigo:`PAPEL12`,valor:1200,categoria:`Papelaria`,acumula:1,entra:-14,fim:120,uso:5,ritmo:.9,fontes:[a]},{loja:`Mercadão`,codigo:`OFICINA18`,valor:1800,teto:5e3,categoria:`Ferramentas`,entra:-5,fim:52,uso:60,ritmo:5.2,fontes:[a,c]},{loja:`Mercadão`,codigo:`FRETELIVRE`,tipo:`frete`,valor:1e4,minimo:7900,acumula:1,fontes:[a]},{loja:`Mercadão`,codigo:`MADRUGA10`,valor:1e3,teto:1500,fim:-6,uso:40,ritmo:1,fontes:[a,c]},{loja:`Mercadão`,codigo:`TREINO25`,valor:2500,teto:4e3,categoria:`Esporte`,entra:-40,uso:35,ritmo:2.1,fim:60,fontes:[a]},{loja:`Vitrine`,codigo:`VITRINE10`,valor:1e3,teto:4e3,acumula:1,fim:240,uso:22,ritmo:.2,fontes:[o,l,c]},{loja:`Vitrine`,codigo:`MAIS15`,tipo:`fixo`,valor:1500,minimo:1e4,acumula:1,fim:30,uso:38,ritmo:.7,fontes:[o]},{loja:`Vitrine`,codigo:`MOVIMENTO20`,valor:2e3,teto:2500,categoria:`Esporte`,entra:-9,fim:100,uso:3,ritmo:1,fontes:[o,c]},{loja:`Vitrine`,codigo:`JARDIM20`,valor:2e3,minimo:9e3,teto:3500,categoria:`Plantas`,entra:-26,fim:5,uso:50,ritmo:1.1,fontes:[o]},{loja:`Vitrine`,codigo:`ESCRITA25`,valor:2500,teto:2e3,categoria:`Papelaria`,entra:-30,sai:-5,uso:20,ritmo:1,fontes:[o,c]},{loja:`Vitrine`,codigo:`GIRASSOL`,tipo:`fixo`,valor:1200,minimo:3e3,categoria:`Papelaria`,entra:-1,fim:44,fontes:[c],mural:`GIRASSOL na Vitrine tá dando R$ 12 de desconto em papelaria a partir de R$ 30`},{loja:`Vitrine`,codigo:`ENTREGA0`,tipo:`frete`,valor:1e4,acumula:1,fim:150,uso:15,ritmo:.4,fontes:[o]},{loja:`Vitrine`,codigo:`PRIMEIRA20`,valor:2e3,teto:5e3,primeira:1,fim:400,fontes:[o]},{loja:`Praça Nova`,codigo:`PRACA8`,valor:800,fim:200,fontes:[s,c]},{loja:`Praça Nova`,codigo:`TINTA25`,tipo:`fixo`,valor:2500,minimo:12e3,categoria:`Papelaria`,entra:-20,fim:28,fontes:[s]},{loja:`Praça Nova`,codigo:`GRAO20`,valor:2e3,teto:6e3,categoria:`Café`,entra:-12,fim:34,fontes:[s,l]},{loja:`Praça Nova`,codigo:`BROCA40`,tipo:`fixo`,valor:4e3,minimo:25e3,categoria:`Ferramentas`,entra:-34,fim:90,fontes:[s,c]},{loja:`Praça Nova`,codigo:`FOLHA15`,valor:1500,minimo:7e3,categoria:`Plantas`,entra:-8,fim:70,fontes:[s,c]},{loja:`Praça Nova`,codigo:`NOITE12`,valor:1200,teto:2e3,fim:-13,fontes:[s]}],d=[-46,-40,-34,-28,-22,-16,-11,-7,-4,-1.6,-.3];async function f(f,p=new Date){if(f.get(`SELECT 1 FROM loja LIMIT 1`))return;let m=n=>e(p,n*t).toISOString(),h=new Date(Math.floor(p.getTime()/t)*t),g=n=>e(h,n*t).toISOString();f.tx(()=>{for(let e of[[`Mercadão`,`mercadao`,2,`percentual_antes`,1990,19900],[`Vitrine`,`vitrine`,3,`fixo_antes`,1490,null],[`Praça Nova`,`praca`,1,`percentual_antes`,1290,25e3]])f.run(`INSERT INTO loja (nome, slug, max_cupons, ordem, frete, frete_gratis_de) VALUES (?,?,?,?,?,?)`,...e);for(let[e,t,n,r,a,o]of i){let{id:i}=f.run(`INSERT INTO produto (nome, familia, categoria, alvo, monitorado) VALUES (?,?,?,?,?)`,e,t,n,a??null,o??1);r.forEach((e,t)=>{e&&f.run(`INSERT INTO preco (produto_id, loja_id, preco) VALUES (?,?,?)`,i,t+1,e)})}for(let e of[[`Feed Mercadão`,a,`json`,1,90,60],[`Planilha Vitrine`,o,`csv`,2,80,120],[`Boletim Praça Nova`,s,`texto`,3,75,180],[`Clube do Cupom`,l,`json`,null,60,60],[`Mural de ofertas`,c,`texto`,null,40,30],[`Adicionado à mão`,`manual`,`manual`,null,100,60]])f.run(`INSERT INTO fonte (nome, slug, formato, loja_id, confianca, intervalo_min) VALUES (?,?,?,?,?,?)`,...e);f.run(`INSERT INTO config (id, silencio_de, silencio_ate, limite_hora, descanso_min, desconto_minimo, queda_minima, repetir_dias, modelo) VALUES (1,?,?,?,?,?,?,?,?)`,1320,480,2,720,1200,500,7,r);for(let e of u)f.run(`INSERT INTO mundo (loja, codigo, tipo, valor, minimo, teto, categoria, primeira, acumula, entra, sai, fim, uso, ritmo, fontes, mural) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,e.loja,e.codigo,e.tipo??`percentual`,e.valor,e.minimo??null,e.teto??null,e.categoria??null,e.primeira??0,e.acumula??0,m(e.entra??-60),e.sai===void 0?null:m(e.sai),e.fim===void 0?null:g(e.fim),e.uso??null,e.ritmo??0,JSON.stringify(e.fontes),e.mural??null)});for(let e of d)e===-16&&f.run(`UPDATE fonte SET simulacao = 'fora' WHERE slug = ?`,l),await n(f,new Date(m(e)),{origem:`agenda`,mundoAnda:!1})}function p(e){e.exec(`
CREATE TABLE IF NOT EXISTS loja (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE,
  max_cupons INTEGER NOT NULL CHECK (max_cupons BETWEEN 1 AND 3),
  ordem TEXT NOT NULL CHECK (ordem IN ('percentual_antes','fixo_antes')),
  frete INTEGER NOT NULL CHECK (frete >= 0), frete_gratis_de INTEGER CHECK (frete_gratis_de > 0));

CREATE TABLE IF NOT EXISTS produto (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, familia TEXT NOT NULL, categoria TEXT NOT NULL,
  monitorado INTEGER NOT NULL DEFAULT 1 CHECK (monitorado IN (0,1)), alvo INTEGER CHECK (alvo > 0));
CREATE TABLE IF NOT EXISTS preco (
  produto_id INTEGER NOT NULL REFERENCES produto(id) ON DELETE CASCADE,
  loja_id INTEGER NOT NULL REFERENCES loja(id), preco INTEGER NOT NULL CHECK (preco > 0),
  PRIMARY KEY (produto_id, loja_id)) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS fonte (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE,
  formato TEXT NOT NULL CHECK (formato IN ('json','csv','texto','manual')),
  loja_id INTEGER REFERENCES loja(id),
  ativa INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0,1)),
  confianca INTEGER NOT NULL CHECK (confianca BETWEEN 0 AND 100),
  intervalo_min INTEGER NOT NULL CHECK (intervalo_min BETWEEN 5 AND 1440),
  ultima_em TEXT, ultimo_total INTEGER NOT NULL DEFAULT 0,
  disj_estado TEXT NOT NULL DEFAULT 'fechado' CHECK (disj_estado IN ('fechado','aberto','meia')),
  disj_falhas INTEGER NOT NULL DEFAULT 0, disj_aberturas INTEGER NOT NULL DEFAULT 0, disj_libera_em TEXT,
  simulacao TEXT NOT NULL DEFAULT 'normal' CHECK (simulacao IN ('normal','fora','vazia','quebrada')));

CREATE TABLE IF NOT EXISTS cupom (
  id INTEGER PRIMARY KEY, loja_id INTEGER NOT NULL REFERENCES loja(id), codigo TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('percentual','fixo','frete')), valor INTEGER NOT NULL CHECK (valor > 0),
  minimo INTEGER NOT NULL CHECK (minimo >= 0), teto INTEGER, categoria TEXT,
  primeira INTEGER NOT NULL CHECK (primeira IN (0,1)), acumula INTEGER NOT NULL CHECK (acumula IN (0,1)),
  inicio TEXT, fim TEXT, uso INTEGER CHECK (uso BETWEEN 0 AND 100),
  primeiro_em TEXT NOT NULL, visto_em TEXT NOT NULL,
  sumiu INTEGER NOT NULL DEFAULT 0 CHECK (sumiu IN (0,1)), bloqueado INTEGER NOT NULL DEFAULT 0 CHECK (bloqueado IN (0,1)),
  estado TEXT NOT NULL DEFAULT 'novo', origem TEXT NOT NULL DEFAULT '{}', divergencias TEXT NOT NULL DEFAULT '[]',
  UNIQUE (loja_id, codigo));

-- O que cada fonte disse fica guardado; o cupom é a fusão disso e pode ser refeito.
CREATE TABLE IF NOT EXISTS avistamento (
  id INTEGER PRIMARY KEY, cupom_id INTEGER NOT NULL REFERENCES cupom(id) ON DELETE CASCADE,
  fonte_id INTEGER NOT NULL REFERENCES fonte(id), dados TEXT NOT NULL, bruto TEXT NOT NULL,
  visto_em TEXT NOT NULL, faltas INTEGER NOT NULL DEFAULT 0, UNIQUE (cupom_id, fonte_id));
CREATE INDEX IF NOT EXISTS avistamento_fonte ON avistamento(fonte_id);

CREATE TABLE IF NOT EXISTS evento (
  id INTEGER PRIMARY KEY, cupom_id INTEGER NOT NULL REFERENCES cupom(id) ON DELETE CASCADE,
  em TEXT NOT NULL, tipo TEXT NOT NULL CHECK (tipo IN ('descoberto','mudou','estado','bloqueio')), texto TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS evento_cupom ON evento(cupom_id, em);

CREATE TABLE IF NOT EXISTS rodada (
  id INTEGER PRIMARY KEY, origem TEXT NOT NULL CHECK (origem IN ('agenda','manual')),
  estado TEXT NOT NULL CHECK (estado IN ('rodando','pronta','interrompida')),
  inicio TEXT NOT NULL, fim TEXT, novos INTEGER NOT NULL DEFAULT 0, mudaram INTEGER NOT NULL DEFAULT 0, expiraram INTEGER NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX IF NOT EXISTS uma_rodada_por_vez ON rodada(estado) WHERE estado = 'rodando';
CREATE TABLE IF NOT EXISTS leitura (
  id INTEGER PRIMARY KEY, rodada_id INTEGER NOT NULL REFERENCES rodada(id) ON DELETE CASCADE,
  fonte_id INTEGER NOT NULL REFERENCES fonte(id), resultado TEXT NOT NULL CHECK (resultado IN ('ok','falha','pulada')),
  lidos INTEGER NOT NULL DEFAULT 0, erro TEXT, recusas TEXT NOT NULL DEFAULT '[]', UNIQUE (rodada_id, fonte_id));
CREATE INDEX IF NOT EXISTS leitura_fonte ON leitura(fonte_id, id);

CREATE TABLE IF NOT EXISTS config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  silencio_de INTEGER NOT NULL CHECK (silencio_de BETWEEN 0 AND 1439), silencio_ate INTEGER NOT NULL CHECK (silencio_ate BETWEEN 0 AND 1439),
  limite_hora INTEGER NOT NULL CHECK (limite_hora BETWEEN 1 AND 60), descanso_min INTEGER NOT NULL CHECK (descanso_min BETWEEN 0 AND 10080),
  desconto_minimo INTEGER NOT NULL CHECK (desconto_minimo BETWEEN 0 AND 10000), queda_minima INTEGER NOT NULL CHECK (queda_minima BETWEEN 1 AND 10000),
  repetir_dias INTEGER NOT NULL CHECK (repetir_dias BETWEEN 1 AND 90), modelo TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS aviso (
  id INTEGER PRIMARY KEY, produto_id INTEGER NOT NULL REFERENCES produto(id), loja_id INTEGER NOT NULL REFERENCES loja(id),
  familia TEXT NOT NULL, cheio INTEGER NOT NULL, preco INTEGER NOT NULL CHECK (preco >= 0), codigos TEXT NOT NULL, texto TEXT NOT NULL,
  estado TEXT NOT NULL CHECK (estado IN ('fila','enviado','descartado')), motivo TEXT NOT NULL,
  fura_descanso INTEGER NOT NULL DEFAULT 0, travas TEXT NOT NULL DEFAULT '[]',
  libera_em TEXT, criado_em TEXT NOT NULL, enviado_em TEXT,
  CHECK ((estado = 'enviado') = (enviado_em IS NOT NULL)));
CREATE UNIQUE INDEX IF NOT EXISTS um_na_fila_por_produto ON aviso(produto_id) WHERE estado = 'fila';
CREATE INDEX IF NOT EXISTS aviso_estado ON aviso(estado, enviado_em);

-- O "mundo lá fora" que as fontes simuladas leem. As regras do app nunca consultam esta tabela.
CREATE TABLE IF NOT EXISTS mundo (
  id INTEGER PRIMARY KEY, loja TEXT NOT NULL, codigo TEXT NOT NULL, tipo TEXT NOT NULL, valor INTEGER NOT NULL,
  minimo INTEGER, teto INTEGER, categoria TEXT, primeira INTEGER NOT NULL DEFAULT 0, acumula INTEGER NOT NULL DEFAULT 0,
  entra TEXT NOT NULL, sai TEXT, fim TEXT, uso REAL, ritmo REAL NOT NULL DEFAULT 0,
  fontes TEXT NOT NULL, mural TEXT, UNIQUE (loja, codigo));
`)}export{p as criarTabelas,f as semear};