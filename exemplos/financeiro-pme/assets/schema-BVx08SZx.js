import{C as e,d as t,f as n,h as r,r as i,v as a,w as o,x as s,y as c}from"./ofx-P2_QjWVB.js";import{C as l,D as u,P as d,T as f,f as p,i as m,k as h,m as g,r as _,w as v,y}from"./titulos-AI40wtkz.js";var b=[[`Vendas no balcão`,`receita`],[`Vendas no cartão`,`receita`],[`Vendas faturadas`,`receita`],[`Contratos mensais`,`receita`],[`Impostos sobre vendas`,`deducao`],[`Mercadorias`,`custo`],[`Embalagens`,`custo`],[`Fretes`,`custo`],[`Salários`,`despesa`],[`Pró-labore`,`despesa`],[`Aluguel`,`despesa`],[`Energia e internet`,`despesa`],[`Contabilidade`,`despesa`],[`Divulgação`,`despesa`],[`Limpeza e escritório`,`despesa`],[`Veículo`,`despesa`],[`Tarifas bancárias`,`financeiro`],[`Rendimentos`,`financeiro`],[`Empréstimos`,`fora`],[`Aporte e retirada dos sócios`,`fora`]],x=[`Cartões Vértice`,`Clínica Bem Viver`,`Escritório Lins e Prado`,`Coworking Estação`,`Gráfica Ponto Fino`,`Hotel Serra Azul`,`Arquitetura Vão Livre`,`Editora Maré Alta`,`Studio Traço`,`Distribuidora Papelmar`,`Canetas Horizonte`,`Importadora Tinta Viva`,`Embalagens Rio Claro`,`Imobiliária Pátio`,`Equipe da loja`,`Helena Prates`,`Fibra Norte`,`Luz do Vale`,`Contábil Meridiano`,`Tributos federais`,`Banco Serrano`],S=[19e5,9e5,1e6,15e5];function C(e){let t=`${String(e).padStart(8,`0`)}0001`,n=e=>{let t=[...e].reverse().reduce((e,t,n)=>e+Number(t)*(2+n%8),0)%11;return t<2?0:11-t},r=n(t),i=`${t}${r}${n(`${t}${r}`)}`;return`${i.slice(0,2)}.${i.slice(2,5)}.${i.slice(5,8)}/${i.slice(8,12)}-${i.slice(12)}`}var w=e=>e.normalize(`NFD`).replace(/[\u0300-\u036f]/g,``),T=(t,n=1)=>{let i=t;for(;!r(i);)i=e(i,n);return i},E=t=>T(e(t,-1),-1),D=(e,t,n=.12)=>Math.round(e*(1+n*((t+3)*7919%200/100-1)));function O(e,t=a(new Date)){e.get(`SELECT 1 FROM config`)||e.tx(()=>k({db:e,hoje:t,agora:`${t}T11:00:00.000Z`}))}function k(r){let{db:i,hoje:a}=r,g=c(a),y=o(g,-5),O=`${y}-01`,k=(e,t)=>`${e}-${String(t).padStart(2,`0`)}`;i.run(`INSERT INTO config (id, empresa, reserva) VALUES (1, ?, ?)`,`Papelaria Girassol`,8e5),i.run(`INSERT INTO cenario (nome, atraso_dias, perda_bp, vencidos_em_dias) VALUES ('Em dia', 0, 0, 5), ('Com atraso', 7, 500, 20), ('Apertado', 15, 1500, NULL)`);let M=(e,t,n)=>i.run(`INSERT INTO conta (nome, banco, numero, data_inicial) VALUES (?,?,?,?)`,e,t,n,O).id,N=M(`Banco Aurora`,`0901`,`12345-6`),P=M(`Banco Serrano`,`0902`,`77001-2`),F=M(`Caixa da loja`,``,``),I=new Map(b.map(([e,t])=>[e,i.run(`INSERT INTO categoria (nome, grupo) VALUES (?,?)`,e,t).id])),L=new Map(x.map((e,t)=>{let n=e===`Helena Prates`||e===`Equipe da loja`,r=`${w(e).toLowerCase().replace(/[^a-z]+/g,`.`)}@example.com`;return[e,i.run(`INSERT INTO contato (nome, documento, email, telefone) VALUES (?,?,?,?)`,e,n?``:C(0xab3d3d+t),r,`(11) 90000-00${String(t+10)}`).id]})),R=(e,t,n,r)=>({tipo:e,contatoId:L.get(t),categoriaId:I.get(n),descricao:r,...e===`receber`?{multaBp:200,jurosBpMes:100}:{multaBp:0,jurosBpMes:0}}),z=1040,B=(e,t,n,i,a,o,s,c=1)=>m(r,{...R(e,t,n,i),documento:`NF ${++z}`,competencia:a,vencimento:o,valor:s,parcelas:c,intervaloDias:null}),V=(e,t,n,i,a,o,s=`mensal`)=>_(r,{...R(e,t,n,i),valor:o,frequencia:s,inicio:a,fim:null}),H=(e,t,n,i,a)=>f(r,{contaId:e,data:t,valor:n,descricao:i,categoriaId:I.get(a)});V(`pagar`,`Equipe da loja`,`Salários`,`Folha de pagamento`,k(y,5),1348e3),V(`pagar`,`Imobiliária Pátio`,`Aluguel`,`Aluguel da loja`,k(y,6),52e4),V(`pagar`,`Helena Prates`,`Pró-labore`,`Pró-labore`,k(y,10),6e5),V(`pagar`,`Contábil Meridiano`,`Contabilidade`,`Honorários`,k(y,11),89e3),V(`pagar`,`Fibra Norte`,`Energia e internet`,`Internet`,k(y,15),18990),V(`pagar`,`Luz do Vale`,`Energia e internet`,`Energia`,k(y,18),74260);let U=V(`pagar`,`Tributos federais`,`Impostos sobre vendas`,`Imposto mensal`,k(y,20),394e3),W=V(`pagar`,`Banco Serrano`,`Empréstimos`,`Parcela do empréstimo`,k(y,25),185e3);V(`receber`,`Clínica Bem Viver`,`Contratos mensais`,`Material de escritório`,k(y,8),285e3),V(`receber`,`Escritório Lins e Prado`,`Contratos mensais`,`Material de escritório`,k(y,12),198e3),V(`receber`,`Coworking Estação`,`Contratos mensais`,`Papel e suprimentos`,k(y,21),42e4);let G=O;for(;t(G)!==4;)G=e(G,1);for(let t=0;G<a;t++,G=e(G,7))B(`receber`,`Cartões Vértice`,`Vendas no cartão`,`Repasse semanal`,G,G,D(905e3,t));V(`receber`,`Cartões Vértice`,`Vendas no cartão`,`Repasse previsto`,G,88e4,`semanal`),s(y,g).forEach((t,n)=>{let i=(r,i,o,s,c,l)=>{k(t,r)<a&&B(`pagar`,i,o,s,k(t,r),e(k(t,r),28),D(c,n+r),l)},o=(r,i,o,s,c)=>{k(t,r)<a&&B(`receber`,i,`Vendas faturadas`,o,k(t,r),e(k(t,r),28),D(s,n*2+r),c)};i(3,`Distribuidora Papelmar`,`Mercadorias`,`Papel e cadernos`,101e4,2),i(9,`Canetas Horizonte`,`Mercadorias`,`Canetas e marcadores`,548e3,2),i(14,`Importadora Tinta Viva`,`Mercadorias`,`Tintas e pincéis`,742e3,3),i(22,`Embalagens Rio Claro`,`Embalagens`,`Sacolas e caixas`,173e3,1),o(4,`Gráfica Ponto Fino`,`Papel especial`,364e3,2),o(11,`Hotel Serra Azul`,`Kits de escrita`,248e3,1),o(16,`Arquitetura Vão Livre`,`Papel para plotagem`,192e3,1),o(24,`Editora Maré Alta`,`Papel em resma`,415e3,2);let s=(e,n)=>{let r=T(k(t,e));r<a&&n(r)};s(1,e=>H(N,e,-6890,`Tarifa pacote serviços`,`Tarifas bancárias`)),s(7,e=>H(N,e,-D(65e3,n),`Anúncios locais`,`Divulgação`)),s(17,e=>u(r,{deId:N,paraId:P,data:e,valor:6e5})),s(26,e=>H(P,e,D(3100,n),`Rendimento da aplicação`,`Rendimentos`)),S[n]&&s(28,e=>H(N,e,-S[n],`Retirada dos sócios`,`Aporte e retirada dos sócios`)),s(27,e=>H(F,e,-D(21e3,n),`Material de limpeza`,`Limpeza e escritório`))});for(let n=0,r=O;r<a;r=e(r,1))t(r)===6&&H(F,r,D(128e3,n++,.2),`Vendas em dinheiro`,`Vendas no balcão`);for(let e of s(y,g)){let t=T(k(e,9));t<a&&u(r,{deId:F,paraId:N,data:t,valor:44e4})}let K=i.all(`SELECT * FROM v_titulo WHERE cancelado_em IS NULL`).filter(e=>n(e.vencimento)<a).sort((e,t)=>e.vencimento.localeCompare(t.vencimento)||e.id-t.id),q=new Set(K.filter(e=>e.contato===`Arquitetura Vão Livre`).slice(-1).map(e=>e.id));K.forEach((t,i)=>{if(q.has(t.id))return;let o=n(t.vencimento);t.grupo===`receita`&&t.contato!==`Cartões Vértice`&&i%5==0&&T(e(t.vencimento,9))<a&&(o=T(e(t.vencimento,9)));let s=d({vencimento:t.vencimento,multaBp:t.multa_bp,jurosBpMes:t.juros_bp_mes},t.valor,o),c=t.contato===`Distribuidora Papelmar`&&i%3==0?Math.round(t.valor*.02):0,u=t.recorrencia_id===U||t.recorrencia_id===W?P:N;l(r,t.id,{contaId:u,data:o,principal:t.valor,juros:s.juros,multa:s.multa,desconto:c})});let J=E(a),Y=E(J),X=E(Y);v(r,H(F,X,-8640,`Papel toalha em duplicidade`,`Limpeza e escritório`));let Z=H(N,Y,-31800,`Entregas Rota Sul`,`Fretes`);for(let[e,t]of[[N,1486250],[P,612475],[F,187300]])i.run(`UPDATE conta SET saldo_inicial = ? WHERE id = ?`,t-h(i).find(t=>t.id===e).saldo,e);j(r,N,Z,J,A(B,{d1:J,d2:Y,d3:X,antigo:e(J,-45)})),p(r,o(g,-2))}function A(t,n){let{d1:r,d2:i,d3:a}=n,o=`${c(a)}-01`,s=(e,t,n,r)=>({fitid:`AU9000${e}`,data:t,valor:n,tipo:n>0?`CREDIT`:`DEBIT`,texto:r});t(`receber`,`Hotel Serra Azul`,`Vendas faturadas`,`Blocos personalizados`,o,i,187e3),t(`pagar`,`Embalagens Rio Claro`,`Embalagens`,`Caixas de envio`,o,r,123640);for(let e of[74230,110580,38890])t(`receber`,`Gráfica Ponto Fino`,`Vendas faturadas`,`Papel couchê`,o,a,e);let l=T(e(r,-20));t(`receber`,`Studio Traço`,`Vendas faturadas`,`Cadernos de desenho`,`${c(l)}-01`,l,86e3);let u=d({vencimento:l,multaBp:200,jurosBpMes:100},86e3,r);return t(`receber`,`Editora Maré Alta`,`Vendas faturadas`,`Envelopes timbrados`,o,i,207500),t(`pagar`,`Canetas Horizonte`,`Mercadorias`,`Refil de tinta`,o,i,98e3),t(`pagar`,`Canetas Horizonte`,`Mercadorias`,`Refil de tinta`,o,r,98e3),[s(1,i,187e3,`PIX RECEBIDO HOTEL SERRA AZUL`),s(2,i,12e4,`PIX RECEBIDO EDITORA MARE ALTA`),s(3,i,-14280,`COMPRA CARTAO POSTO ESTRELA 8841`),s(4,r,-123640,`PAGTO BOLETO EMBALAGENS RIO CLARO`),s(5,r,223700,`TED RECEBIDA GRAFICA PONTO FINO`),s(6,r,86e3+u.multa+u.juros,`PIX RECEBIDO STUDIO TRACO`),s(7,r,-98e3,`PAGTO BOLETO CANETAS HORIZONTE`),s(8,r,-31800,`PIX ENVIADO ROTA SUL ENTREGAS`),s(9,r,-6890,`TARIFA PACOTE SERVICOS 1222`)]}function j(e,t,n,r,a){let{db:s,hoje:l}=e,u=`${o(c(l),-1)}-01`,d=s.all(`SELECT * FROM lancamento WHERE conta_id = ? AND data >= ? AND id <> ? ORDER BY data, id`,t,u,n),f=e=>`${e.tipo===`baixa`?e.valor>0?`PIX RECEBIDO `:`PAGTO BOLETO `:e.tipo===`transferencia`?`TRANSF `:``}${w(e.descricao.split(` · `)[0]).toUpperCase()}`,p=d.map(e=>({fitid:`AU${e.id}`,data:e.data,valor:e.valor,tipo:e.valor>0?`CREDIT`:`DEBIT`,texto:f(e)})),{banco:m,numero:_}=h(s).find(e=>e.id===t),v={valor:h(s,r).find(e=>e.id===t).saldo-s.get(`SELECT valor FROM lancamento WHERE id = ?`,n).valor+a.reduce((e,t)=>e+t.valor,0),data:r},b=(n,r)=>y(e,{contaId:t,arquivo:n,conteudo:i({banco:m,conta:_,movimentos:r,saldo:n===`extrato.ofx`?v:null})});b(`extrato-anterior.ofx`,p);for(let t of d)g(e,s.get(`SELECT id FROM extrato WHERE fitid = ?`,`AU${t.id}`).id,[`L${t.id}`]);b(`extrato.ofx`,[...p.slice(-6),...a])}function M(e){e.exec(`
CREATE TABLE IF NOT EXISTS config (id INTEGER PRIMARY KEY CHECK (id = 1), empresa TEXT NOT NULL, reserva INTEGER NOT NULL CHECK (reserva >= 0));

CREATE TABLE IF NOT EXISTS conta (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, banco TEXT NOT NULL DEFAULT '', numero TEXT NOT NULL DEFAULT '',
  saldo_inicial INTEGER NOT NULL DEFAULT 0, data_inicial TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS categoria (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE,
  grupo TEXT NOT NULL CHECK (grupo IN ('receita','deducao','custo','despesa','financeiro','fora'))
);
CREATE TABLE IF NOT EXISTS contato (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, documento TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', telefone TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS cenario (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE,
  atraso_dias INTEGER NOT NULL CHECK (atraso_dias BETWEEN 0 AND 90),
  perda_bp INTEGER NOT NULL CHECK (perda_bp BETWEEN 0 AND 10000),
  vencidos_em_dias INTEGER CHECK (vencidos_em_dias BETWEEN 0 AND 90)
);

CREATE TABLE IF NOT EXISTS recorrencia (
  id INTEGER PRIMARY KEY, tipo TEXT NOT NULL CHECK (tipo IN ('pagar','receber')),
  contato_id INTEGER NOT NULL REFERENCES contato(id), categoria_id INTEGER NOT NULL REFERENCES categoria(id),
  descricao TEXT NOT NULL, valor INTEGER NOT NULL CHECK (valor > 0),
  frequencia TEXT NOT NULL CHECK (frequencia IN ('semanal','mensal','anual')),
  inicio TEXT NOT NULL, fim TEXT, multa_bp INTEGER NOT NULL DEFAULT 0, juros_bp_mes INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS titulo (
  id INTEGER PRIMARY KEY, tipo TEXT NOT NULL CHECK (tipo IN ('pagar','receber')),
  contato_id INTEGER NOT NULL REFERENCES contato(id), categoria_id INTEGER NOT NULL REFERENCES categoria(id),
  descricao TEXT NOT NULL, documento TEXT NOT NULL DEFAULT '',
  parcela INTEGER NOT NULL DEFAULT 1, parcelas INTEGER NOT NULL DEFAULT 1,
  recorrencia_id INTEGER REFERENCES recorrencia(id), ocorrencia TEXT,
  competencia TEXT NOT NULL, vencimento TEXT NOT NULL, valor INTEGER NOT NULL CHECK (valor > 0),
  multa_bp INTEGER NOT NULL DEFAULT 0 CHECK (multa_bp BETWEEN 0 AND 10000), juros_bp_mes INTEGER NOT NULL DEFAULT 0 CHECK (juros_bp_mes BETWEEN 0 AND 10000),
  cancelado_em TEXT, criado_em TEXT NOT NULL,
  CHECK (parcela BETWEEN 1 AND parcelas), CHECK ((recorrencia_id IS NULL) = (ocorrencia IS NULL)),
  UNIQUE (recorrencia_id, ocorrencia)
);
CREATE INDEX IF NOT EXISTS titulo_vencimento ON titulo (vencimento);
CREATE INDEX IF NOT EXISTS titulo_competencia ON titulo (competencia);
CREATE INDEX IF NOT EXISTS titulo_contato ON titulo (contato_id);

CREATE TABLE IF NOT EXISTS lancamento (
  id INTEGER PRIMARY KEY, conta_id INTEGER NOT NULL REFERENCES conta(id), data TEXT NOT NULL,
  valor INTEGER NOT NULL CHECK (valor <> 0), tipo TEXT NOT NULL CHECK (tipo IN ('baixa','avulso','transferencia','estorno')),
  descricao TEXT NOT NULL, categoria_id INTEGER REFERENCES categoria(id),
  estorno_de INTEGER UNIQUE REFERENCES lancamento(id), par TEXT, criado_em TEXT NOT NULL,
  CHECK ((tipo = 'avulso') = (categoria_id IS NOT NULL)), CHECK ((tipo = 'estorno') = (estorno_de IS NOT NULL)), CHECK ((tipo = 'transferencia') = (par IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS lancamento_conta_data ON lancamento (conta_id, data);
CREATE INDEX IF NOT EXISTS lancamento_data ON lancamento (data);
CREATE TABLE IF NOT EXISTS baixa (
  id INTEGER PRIMARY KEY, titulo_id INTEGER NOT NULL REFERENCES titulo(id), lancamento_id INTEGER NOT NULL UNIQUE REFERENCES lancamento(id),
  principal INTEGER NOT NULL CHECK (principal > 0), juros INTEGER NOT NULL CHECK (juros >= 0), multa INTEGER NOT NULL CHECK (multa >= 0), desconto INTEGER NOT NULL CHECK (desconto >= 0)
);
CREATE INDEX IF NOT EXISTS baixa_titulo ON baixa (titulo_id);

CREATE TABLE IF NOT EXISTS importacao (
  id INTEGER PRIMARY KEY, conta_id INTEGER NOT NULL REFERENCES conta(id), arquivo TEXT NOT NULL, importado_em TEXT NOT NULL,
  novas INTEGER NOT NULL, repetidas INTEGER NOT NULL, fora INTEGER NOT NULL, saldo INTEGER, saldo_em TEXT
);
CREATE TABLE IF NOT EXISTS extrato (
  id INTEGER PRIMARY KEY, importacao_id INTEGER NOT NULL REFERENCES importacao(id), conta_id INTEGER NOT NULL REFERENCES conta(id),
  chave TEXT NOT NULL, fitid TEXT NOT NULL, data TEXT NOT NULL, valor INTEGER NOT NULL CHECK (valor <> 0), texto TEXT NOT NULL, ignorada TEXT,
  UNIQUE (conta_id, chave)
);
CREATE INDEX IF NOT EXISTS extrato_data ON extrato (conta_id, data);
CREATE TABLE IF NOT EXISTS conciliacao (id INTEGER PRIMARY KEY, extrato_id INTEGER NOT NULL REFERENCES extrato(id), feita_em TEXT NOT NULL, desfeita_em TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS conciliacao_ativa ON conciliacao (extrato_id) WHERE desfeita_em IS NULL;
CREATE TABLE IF NOT EXISTS conciliacao_item (
  conciliacao_id INTEGER NOT NULL REFERENCES conciliacao(id), lancamento_id INTEGER NOT NULL REFERENCES lancamento(id),
  criado INTEGER NOT NULL CHECK (criado IN (0,1)), ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0,1)), PRIMARY KEY (conciliacao_id, lancamento_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS conciliacao_item_ativo ON conciliacao_item (lancamento_id) WHERE ativo = 1;

CREATE TABLE IF NOT EXISTS fechamento (
  id INTEGER PRIMARY KEY, mes TEXT NOT NULL, saldo INTEGER NOT NULL, fechado_em TEXT NOT NULL, reaberto_em TEXT, motivo TEXT,
  CHECK ((reaberto_em IS NULL) = (motivo IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS fechamento_ativo ON fechamento (mes) WHERE reaberto_em IS NULL;

CREATE TRIGGER IF NOT EXISTS lancamento_sem_update BEFORE UPDATE ON lancamento BEGIN SELECT RAISE(ABORT, 'lancamento é imutável'); END;
CREATE TRIGGER IF NOT EXISTS lancamento_sem_delete BEFORE DELETE ON lancamento BEGIN SELECT RAISE(ABORT, 'lancamento é imutável'); END;
CREATE TRIGGER IF NOT EXISTS baixa_sem_update BEFORE UPDATE ON baixa BEGIN SELECT RAISE(ABORT, 'baixa é imutável'); END;
CREATE TRIGGER IF NOT EXISTS baixa_sem_delete BEFORE DELETE ON baixa BEGIN SELECT RAISE(ABORT, 'baixa é imutável'); END;
CREATE TRIGGER IF NOT EXISTS lancamento_mes_fechado BEFORE INSERT ON lancamento
WHEN substr(NEW.data, 1, 7) <= (SELECT MAX(mes) FROM fechamento WHERE reaberto_em IS NULL)
BEGIN SELECT RAISE(ABORT, 'mês fechado'); END;

CREATE VIEW IF NOT EXISTS v_titulo AS
SELECT t.*, c.nome AS contato, g.nome AS categoria, g.grupo,
  COALESCE((SELECT SUM(b.principal) FROM baixa b WHERE b.titulo_id = t.id
    AND NOT EXISTS (SELECT 1 FROM lancamento e WHERE e.estorno_de = b.lancamento_id)), 0) AS baixado
FROM titulo t JOIN contato c ON c.id = t.contato_id JOIN categoria g ON g.id = t.categoria_id;
`)}export{M as criarTabelas,O as semear};