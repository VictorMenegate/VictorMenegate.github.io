import{g as e,h as t,p as n}from"./recebimento-D9vZFMHG.js";import{C as r,E as i,S as a,T as o,b as s,d as c,h as l,i as u,n as d,o as f,r as p,u as m,w as h,y as g}from"./contagem-CUeRfvNs.js";var _=[[`Torrefação Serra Alta`,`11.222.333/0001-81`,`pedidos@serra-alta.example.com`,7,14,8e4],[`Papéis Aurora`,`11.222.333/0002-62`,`vendas@aurora.example.com`,12,30,6e4],[`Importadora Lume`,`11.222.333/0003-43`,`comercial@lume.example.com`,24,30,25e4],[`Cerâmica Ribeira`,`11.222.333/0004-24`,`atelie@ribeira.example.com`,16,30,9e4],[`Distribuidora Nova Praça`,`11.222.333/0005-05`,`pedidos@nova-praca.example.com`,4,14,3e4]],v=[[`CAF-001`,`Café Serra Alta em grãos 1 kg`,`pct`,`Cafés`,`A-01`,5.2,5890,1,6,12,[5]],[`CAF-002`,`Café Serra Alta em grãos 250 g`,`pct`,`Cafés`,`A-01`,8.4,1690,1,12,24,[5]],[`CAF-003`,`Café Chapada moído 500 g`,`pct`,`Cafés`,`A-02`,4.1,2780,1,10,20,[5]],[`CAF-004`,`Café descafeinado 250 g`,`pct`,`Cafés`,`A-02`,1.1,2190,1,6,6,[5]],[`CAF-005`,`Cápsulas intensas, 10 un.`,`cx`,`Cafés`,`A-03`,6.3,1350,5,20,20,[1]],[`CHA-001`,`Chá de hibisco 100 g`,`pct`,`Chás`,`A-04`,1.4,1120,5,6,12,[1]],[`CHA-002`,`Chá preto 100 g`,`pct`,`Chás`,`A-04`,.8,1240,5,6,12,[]],[`FIL-001`,`Filtro de papel nº 103, 30 un.`,`cx`,`Preparo`,`B-01`,9.6,520,2,48,96,[5]],[`FIL-002`,`Filtro cônico V60, 100 un.`,`cx`,`Preparo`,`B-01`,3.2,2150,2,12,24,[3,5]],[`FIL-003`,`Filtro de pano reutilizável`,`un`,`Preparo`,`B-02`,.6,890,2,10,10,[]],[`COP-001`,`Copo térmico de papel 240 ml, 50 un.`,`pct`,`Descartáveis`,`B-03`,4.8,1580,2,20,40,[5]],[`COP-002`,`Tampa para copo 240 ml, 50 un.`,`pct`,`Descartáveis`,`B-03`,4.5,690,2,20,40,[5]],[`MOE-001`,`Moedor manual de aço`,`un`,`Equipamentos`,`C-01`,.9,11900,3,4,4,[]],[`MOE-002`,`Moedor elétrico compacto`,`un`,`Equipamentos`,`C-01`,.5,23800,3,2,2,[]],[`PRE-001`,`Prensa francesa 600 ml`,`un`,`Equipamentos`,`C-02`,1.6,6450,3,6,6,[5]],[`CHL-001`,`Chaleira bico de ganso 1 l`,`un`,`Equipamentos`,`C-02`,.7,14300,3,4,4,[5]],[`BAL-001`,`Balança com cronômetro`,`un`,`Equipamentos`,`C-03`,.8,8700,3,5,5,[]],[`JAR-001`,`Jarra de vidro 600 ml`,`un`,`Preparo`,`C-03`,1.2,4280,3,6,6,[4]],[`SUP-001`,`Suporte cônico de cerâmica`,`un`,`Preparo`,`D-01`,1.3,5600,4,4,8,[3]],[`XIC-001`,`Xícara de espresso 70 ml, par`,`par`,`Louças`,`D-01`,1.9,3850,4,6,12,[]],[`XIC-002`,`Xícara de cappuccino 180 ml`,`un`,`Louças`,`D-02`,2.4,2690,4,12,12,[]],[`CAN-001`,`Caneca esmaltada 350 ml`,`un`,`Louças`,`D-02`,1.5,2340,4,12,12,[5]],[`LIM-001`,`Limpador de máquina 500 g`,`un`,`Limpeza`,`E-01`,.9,3170,5,6,6,[]],[`ESC-001`,`Escova para moedor`,`un`,`Limpeza`,`E-01`,.35,1280,5,10,10,[3]]],y=[`Helena Prado`,`Ivo Campos`,`Marta Nogueira`];function b(e){let t=e;return()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/2**32}}var x=150;function S(S,C=new Date){if(S.get(`SELECT 1 FROM fornecedor LIMIT 1`))return;let w=b(10),T=e=>{let t=Math.exp(-e),n=0;for(let e=w();e>t;e*=w())n++;return n},E=n(C),D=e(E,-150),O=(e,n)=>({db:S,agora:new Date(t(e,n))});S.tx(()=>{_.forEach(([e,t,n,r,i,a],o)=>S.run(`INSERT INTO fornecedor (nome, cnpj, email, telefone, prazo_dias, ciclo_dias, pedido_minimo) VALUES (?,?,?,?,?,?,?)`,e,t,n,`(11) 90000-001${o+1}`,r,i,a)),v.forEach(([n,r,o,s,c,l,u,d,f,p,m],h)=>{let g=h+1;S.run(`INSERT INTO item (sku, nome, unidade, categoria, local, criado_em) VALUES (?,?,?,?,?,?)`,n,r,o,s,c,t(D,`08:00`));for(let n of[d,...m]){S.run(`INSERT INTO item_fornecedor (item_id, fornecedor_id, multiplo, minimo, preferido) VALUES (?,?,?,?,?)`,g,n,n===d?f:Math.ceil(f/2),p,Number(n===d));let r=n===d?u:Math.round(u*(1.03+w()*.12));if(a(S,g,n,r,t(D,`08:00`),`cadastro`),n!==d)for(let[i,o]of[[95,1.02],[38,1.05]])a(S,g,n,Math.round(r*o),t(e(E,-i),`09:00`),`cotacao`)}let v=Math.ceil(l*(_[d-1][3]+22)/f)*f;i(O(D,`08:30`),{itemId:g,tipo:`inicial`,data:t(D,`08:30`),qtd:v,custo:v*u,documento:`Implantação`,autor:y[0]})});let n=e=>S.get(`SELECT p.saldo_qtd AS n FROM movimento m JOIN posicao p ON p.movimento_id = m.id WHERE m.item_id = ? ORDER BY m.data DESC, m.id DESC LIMIT 1`,e).n,b=[],C=v.map(()=>0),k=4100,A=0,j=(n,i)=>{let a=S.all(`SELECT l.id, l.item_id, l.preco, l.pendente, v.multiplo FROM ordem_linha l JOIN ordem o ON o.id = l.ordem_id
         JOIN item_fornecedor v ON v.item_id = l.item_id AND v.fornecedor_id = o.fornecedor_id WHERE l.ordem_id = ? AND l.pendente > 0`,i.ordemId);if(!a.length)return;A++;let o=i.vez===1&&A%6==0,c={nota:String(++k),recebidoEm:t(n,`10:15`),conferente:y[1],frete:2500+Math.round(w()*40)*100,linhas:a.map((e,t)=>{let n=o&&t===0?Math.floor(e.pendente/e.multiplo/2)*e.multiplo:e.pendente,r=w()<.09?1.03:1;return{ordemItemId:e.id,qtdNota:n,qtdContada:n,qtdAvariada:0,precoNota:Math.round(e.preco*r),aceitarSobra:!1}})},l=c.linhas.find(e=>e.qtdNota>6);l&&A%5==2&&(l.qtdAvariada=2),l&&A%7==3&&(l.qtdContada-=3);let{id:u}=s(O(n,`10:15`),i.ordemId,c);for(let e of a)C[e.item_id-1]-=S.get(`SELECT qtd_entrada AS n FROM recebimento_item WHERE recebimento_id = ? AND ordem_item_id = ?`,u,e.id).n;if(n<e(E,-20))for(let e of S.all(`SELECT id, tipo FROM divergencia WHERE recebimento_id = ? AND resolucao IS NULL`,u))r(O(n,`16:00`),e.id,e.tipo===`preco`?`aceita`:`credito`);o&&b.push({...i,vez:2,chega:e(n,5)})};for(let r=1;r<x;r++){let a=e(D,r);for(let e of b.filter(e=>e.chega===a))j(a,e);if(r<141){let t=r%7,i=v.flatMap((e,i)=>{let[,,,,,a,,o,s,c]=e;if(o-1!==t)return[];let[,,,l,u]=_[o-1],d=n(i+1)+C[i];if(i===8&&r>60&&r<96||i===20&&r>95&&r<128||d>a*(l*1.25+7))return[];let f=Math.max(c,Math.ceil((a*(l*1.25+7+u)-d)/s)*s);return[{itemId:i+1,fornecedorId:o,qtd:Math.ceil(f/s)*s}]});if(i.length){let[n]=m(O(a,`11:00`),i);l(O(a,`11:20`),n);for(let e of i)C[e.itemId-1]+=e.qtd;let r=_[t][3];b.push({ordemId:n,vez:1,chega:e(a,Math.max(1,Math.round(r*(.85+w()*.4))))})}}if(v.forEach(([,,,,,e],o)=>{let s=o+1,c=[.5,.9,.95,1,1.1,1.3,1.25][r%7]*(.92+.16*r/x),l=Math.min(n(s),T(e*c));l&&i(O(a,`19:00`),{itemId:s,tipo:`venda`,data:t(a,`19:00`),qtd:-l,documento:`Vendas ${a.slice(8)}/${a.slice(5,7)}`,autor:`Caixa`})}),r===70||r===117){let e=v.flatMap((e,t)=>(r===70?e[4].startsWith(`A`):e[4].startsWith(`D`)||e[4].startsWith(`E`))?[t+1]:[]),t=O(a,`20:00`),i=d(t,r===70?`Corredor A`:`Corredores D e E`,y[2],e);e.forEach((e,r)=>u(t,i,e,Math.max(0,n(e)-(r===1?2:r===4?-1:0)))),p(O(a,`20:40`),i)}}let M=e(E,-1),N=O(M,`19:30`),P=i(N,{itemId:1,tipo:`venda`,data:t(M,`15:10`),qtd:-1,documento:`Balcão`,autor:y[0]});o(N,P.id,y[0]),i(N,{itemId:3,tipo:`consumo`,data:t(M,`16:00`),qtd:-1,documento:`Degustação`,autor:y[0]}),n(20)>1&&i(N,{itemId:20,tipo:`perda`,data:t(M,`16:20`),qtd:-1,documento:`Quebra na loja`,autor:y[1]});let F=c(N,y[0],`Reforço para o começo do mês`,[{itemId:9,qtd:66},{itemId:11,qtd:160},{itemId:12,qtd:160},{itemId:15,qtd:12},{itemId:16,qtd:8}]),I=f(N,F,[2,3,5]),L=(e,t,n,r)=>h(N,I,e,{prazo:n,frete:r,precos:t.map(([t,n])=>({itemId:t,preco:Math.round(g(S,t,e)*n)}))});L(2,[[9,.98],[11,.97],[12,1]],11,8900),L(3,[[9,.98],[15,1],[16,.97]],22,24e3),L(5,[[9,1.01],[11,.95],[12,.88],[15,.99],[16,1.02]],4,4500),c(N,y[2],`Vitrine de chás`,[{itemId:6,qtd:24},{itemId:22,qtd:24}]);let R=d(O(M,`20:00`),`Corredor B`,y[2],[8,9,10,11,12]);u(O(M,`20:05`),R,8,n(8)),u(O(M,`20:09`),R,9,Math.max(0,n(9)-1)),u(O(M,`20:12`),R,10,n(10)+2)})}function C(e){e.exec(`
CREATE TABLE IF NOT EXISTS parametro (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  janela_dias INTEGER NOT NULL DEFAULT 90 CHECK (janela_dias BETWEEN 14 AND 365),
  corte_a INTEGER NOT NULL DEFAULT 80, corte_b INTEGER NOT NULL DEFAULT 95,
  nivel_a REAL NOT NULL DEFAULT 97, nivel_b REAL NOT NULL DEFAULT 94, nivel_c REAL NOT NULL DEFAULT 88,
  fechado_ate TEXT,
  CHECK (corte_a > 0 AND corte_a < corte_b AND corte_b <= 100)
);
INSERT OR IGNORE INTO parametro (id) VALUES (1);

CREATE TABLE IF NOT EXISTS fornecedor (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, cnpj TEXT NOT NULL UNIQUE, email TEXT NOT NULL, telefone TEXT NOT NULL,
  prazo_dias INTEGER NOT NULL CHECK (prazo_dias > 0),
  ciclo_dias INTEGER NOT NULL CHECK (ciclo_dias > 0),
  pedido_minimo INTEGER NOT NULL DEFAULT 0 CHECK (pedido_minimo >= 0)
);
CREATE TABLE IF NOT EXISTS item (
  id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE, nome TEXT NOT NULL, unidade TEXT NOT NULL, categoria TEXT NOT NULL,
  local TEXT NOT NULL DEFAULT '', ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1)), criado_em TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS item_fornecedor (
  item_id INTEGER NOT NULL REFERENCES item (id), fornecedor_id INTEGER NOT NULL REFERENCES fornecedor (id),
  multiplo INTEGER NOT NULL DEFAULT 1 CHECK (multiplo > 0), minimo INTEGER NOT NULL DEFAULT 1 CHECK (minimo > 0),
  preferido INTEGER NOT NULL DEFAULT 0 CHECK (preferido IN (0, 1)),
  PRIMARY KEY (item_id, fornecedor_id)
) WITHOUT ROWID;
CREATE UNIQUE INDEX IF NOT EXISTS um_preferido ON item_fornecedor (item_id) WHERE preferido = 1;
CREATE TABLE IF NOT EXISTS preco_historico (
  id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES item (id), fornecedor_id INTEGER NOT NULL REFERENCES fornecedor (id),
  preco INTEGER NOT NULL CHECK (preco > 0), data TEXT NOT NULL, origem TEXT NOT NULL CHECK (origem IN ('cadastro', 'cotacao', 'nota'))
);
CREATE INDEX IF NOT EXISTS preco_por_item ON preco_historico (item_id, fornecedor_id, data);

-- O livro: linha gravada não muda nem some. Correção é outra linha.
CREATE TABLE IF NOT EXISTS movimento (
  id INTEGER PRIMARY KEY AUTOINCREMENT, item_id INTEGER NOT NULL REFERENCES item (id), data TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('inicial', 'compra', 'entrada', 'venda', 'consumo', 'perda', 'contagem', 'estorno')),
  qtd INTEGER, contado INTEGER CHECK (contado >= 0), custo INTEGER CHECK (custo >= 0),
  estorno_de INTEGER UNIQUE REFERENCES movimento (id),
  documento TEXT NOT NULL DEFAULT '', autor TEXT NOT NULL, criado_em TEXT NOT NULL,
  CHECK ((tipo = 'contagem') = (contado IS NOT NULL)), CHECK ((contado IS NULL) = (qtd IS NOT NULL)),
  CHECK ((tipo = 'estorno') = (estorno_de IS NOT NULL)),
  CHECK (qtd IS NULL OR (tipo IN ('venda', 'consumo', 'perda') AND qtd < 0) OR (tipo IN ('inicial', 'compra', 'entrada') AND qtd > 0) OR (tipo = 'estorno' AND qtd <> 0))
);
CREATE INDEX IF NOT EXISTS movimento_por_data ON movimento (item_id, data);
CREATE TRIGGER IF NOT EXISTS livro_sem_alteracao BEFORE UPDATE ON movimento BEGIN SELECT RAISE(ABORT, 'O livro não aceita alteração'); END;
CREATE TRIGGER IF NOT EXISTS livro_sem_exclusao BEFORE DELETE ON movimento BEGIN SELECT RAISE(ABORT, 'O livro não aceita exclusão'); END;
-- O que se calcula a partir do livro. Pode ser refeito inteiro a qualquer hora.
CREATE TABLE IF NOT EXISTS posicao (
  movimento_id INTEGER PRIMARY KEY REFERENCES movimento (id), qtd INTEGER NOT NULL, valor INTEGER NOT NULL,
  saldo_qtd INTEGER NOT NULL CHECK (saldo_qtd >= 0), saldo_valor INTEGER NOT NULL, medio REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS solicitacao (
  id INTEGER PRIMARY KEY, solicitante TEXT NOT NULL, observacao TEXT NOT NULL DEFAULT '', criada_em TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'cotando', 'atendida', 'cancelada'))
);
CREATE TABLE IF NOT EXISTS solicitacao_item (
  solicitacao_id INTEGER NOT NULL REFERENCES solicitacao (id), item_id INTEGER NOT NULL REFERENCES item (id),
  qtd INTEGER NOT NULL CHECK (qtd > 0), PRIMARY KEY (solicitacao_id, item_id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS cotacao (
  id INTEGER PRIMARY KEY, solicitacao_id INTEGER NOT NULL REFERENCES solicitacao (id), criada_em TEXT NOT NULL, fechada_em TEXT,
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'fechada', 'cancelada'))
);
CREATE UNIQUE INDEX IF NOT EXISTS uma_cotacao_aberta ON cotacao (solicitacao_id) WHERE status = 'aberta';
CREATE TABLE IF NOT EXISTS cotacao_fornecedor (
  cotacao_id INTEGER NOT NULL REFERENCES cotacao (id), fornecedor_id INTEGER NOT NULL REFERENCES fornecedor (id),
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'respondida', 'recusada')),
  prazo_dias INTEGER, frete INTEGER NOT NULL DEFAULT 0 CHECK (frete >= 0), PRIMARY KEY (cotacao_id, fornecedor_id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS cotacao_preco (
  cotacao_id INTEGER NOT NULL, fornecedor_id INTEGER NOT NULL, item_id INTEGER NOT NULL REFERENCES item (id),
  preco INTEGER NOT NULL CHECK (preco > 0), escolhido INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (cotacao_id, fornecedor_id, item_id), FOREIGN KEY (cotacao_id, fornecedor_id) REFERENCES cotacao_fornecedor (cotacao_id, fornecedor_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS ordem (
  id INTEGER PRIMARY KEY, fornecedor_id INTEGER NOT NULL REFERENCES fornecedor (id), cotacao_id INTEGER REFERENCES cotacao (id),
  criada_em TEXT NOT NULL, enviada_em TEXT, prevista TEXT, prazo_dias INTEGER, frete INTEGER NOT NULL DEFAULT 0 CHECK (frete >= 0),
  status TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'enviada', 'parcial', 'recebida', 'encerrada', 'cancelada')),
  CHECK (status IN ('rascunho', 'cancelada') OR (enviada_em IS NOT NULL AND prevista IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS ordem_por_status ON ordem (status, fornecedor_id);
CREATE TABLE IF NOT EXISTS ordem_item (
  id INTEGER PRIMARY KEY, ordem_id INTEGER NOT NULL REFERENCES ordem (id), item_id INTEGER NOT NULL REFERENCES item (id),
  qtd INTEGER NOT NULL CHECK (qtd > 0), preco INTEGER NOT NULL CHECK (preco > 0), UNIQUE (ordem_id, item_id)
);
CREATE INDEX IF NOT EXISTS ordem_item_por_item ON ordem_item (item_id);
CREATE TABLE IF NOT EXISTS recebimento (
  id INTEGER PRIMARY KEY, ordem_id INTEGER NOT NULL REFERENCES ordem (id), nota TEXT NOT NULL, frete INTEGER NOT NULL DEFAULT 0,
  recebido_em TEXT NOT NULL, conferente TEXT NOT NULL, estornado_em TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS nota_uma_vez ON recebimento (ordem_id, nota) WHERE estornado_em IS NULL;
CREATE TABLE IF NOT EXISTS recebimento_item (
  recebimento_id INTEGER NOT NULL REFERENCES recebimento (id), ordem_item_id INTEGER NOT NULL REFERENCES ordem_item (id),
  qtd_nota INTEGER NOT NULL, qtd_contada INTEGER NOT NULL, qtd_avariada INTEGER NOT NULL, preco_nota INTEGER NOT NULL,
  qtd_entrada INTEGER NOT NULL, movimento_id INTEGER REFERENCES movimento (id), PRIMARY KEY (recebimento_id, ordem_item_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS recebido_por_linha ON recebimento_item (ordem_item_id);
CREATE TABLE IF NOT EXISTS divergencia (
  id INTEGER PRIMARY KEY, recebimento_id INTEGER NOT NULL REFERENCES recebimento (id), ordem_item_id INTEGER NOT NULL REFERENCES ordem_item (id),
  tipo TEXT NOT NULL CHECK (tipo IN ('falta', 'avaria', 'sobra', 'preco')), qtd INTEGER NOT NULL, valor INTEGER NOT NULL,
  resolucao TEXT CHECK (resolucao IN ('credito', 'reposicao', 'aceita', 'devolvida')), resolvida_em TEXT
);
CREATE INDEX IF NOT EXISTS divergencia_por_linha ON divergencia (ordem_item_id);
-- Recebido e pendente saem dos recebimentos válidos; estornar um deles não exige desfazer contador nenhum.
CREATE VIEW IF NOT EXISTS ordem_linha AS
SELECT x.*, MAX(0, x.qtd - x.recebida - x.baixada) AS pendente FROM (
  SELECT oi.*,
    COALESCE((SELECT SUM(ri.qtd_entrada) FROM recebimento_item ri JOIN recebimento r ON r.id = ri.recebimento_id
      WHERE ri.ordem_item_id = oi.id AND r.estornado_em IS NULL), 0) AS recebida,
    COALESCE((SELECT SUM(d.qtd) FROM divergencia d JOIN recebimento r ON r.id = d.recebimento_id
      WHERE d.ordem_item_id = oi.id AND r.estornado_em IS NULL AND d.resolucao = 'credito' AND d.tipo IN ('falta', 'avaria')), 0) AS baixada
  FROM ordem_item oi) x;

CREATE TABLE IF NOT EXISTS contagem (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL, responsavel TEXT NOT NULL, criada_em TEXT NOT NULL, fechada_em TEXT,
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'fechada', 'cancelada'))
);
CREATE TABLE IF NOT EXISTS contagem_item (
  contagem_id INTEGER NOT NULL REFERENCES contagem (id), item_id INTEGER NOT NULL REFERENCES item (id),
  contado INTEGER CHECK (contado >= 0), contado_em TEXT, movimento_id INTEGER REFERENCES movimento (id), PRIMARY KEY (contagem_id, item_id)
) WITHOUT ROWID;
`)}export{C as criarTabelas,S as semear};