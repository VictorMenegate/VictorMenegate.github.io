import{T as e,c as t,d as n,p as r}from"./romaneio-DLWuF-_W.js";import{C as i,D as a,F as o,L as s,P as c,S as ee,_ as l,b as u,c as d,f as te,i as f,j as p,k as m,n as ne,r as re,v as h,x as g,y as _}from"./separacao-z34VfN5C.js";var v=[[`Caderno espiral 96 fl.`,310],[`Caderno brochura 48 fl.`,160],[`Bloco adesivo amarelo`,45],[`Bloco adesivo sortido`,90],[`Caneta azul 0.7`,9],[`Caneta preta 0.7`,9],[`Caneta gel verde`,11],[`Lápis HB cx. 12`,78],[`Lapiseira 0.5`,14],[`Grafite 0.5 HB`,6],[`Borracha branca`,18],[`Apontador metálico`,12],[`Marca-texto amarelo`,15],[`Marca-texto rosa`,15],[`Régua 30 cm`,24],[`Esquadro 45°`,30],[`Compasso escolar`,65],[`Tesoura 21 cm`,85],[`Estilete 18 mm`,48],[`Cola bastão 20 g`,28],[`Cola líquida 90 g`,104],[`Fita adesiva 45 mm`,120],[`Fita crepe 18 mm`,60],[`Grampeador 26/6`,260],[`Grampos 26/6 cx.`,140],[`Clipes nº 2 cx.`,55],[`Perfurador 2 furos`,390],[`Pasta L A4`,22],[`Pasta sanfonada`,280],[`Fichário 4 argolas`,620],[`Envelope A4 pct. 10`,190],[`Papel A4 resma`,2350],[`Papel kraft A4`,480],[`Agenda diária`,420],[`Planner mensal`,210],[`Quadro branco 40x60`,1450]],ie=[[`Bia Nogueira`,0],[`Caio Prates`,0],[`Dalva Reis`,0],[`Everton Luz`,0],[`Fábio Serpa`,0],[`Gilda Moura`,1]],[y,b,x,S,C]=[1,2,3,4,5],ae=[[`Rota Sul`,40],[`Trilho Expresso`,100],[`Serra Azul Cargas`,230],[`Vento Norte`,-50]],[w,oe,T,E]=[1,2,3,4],D=6e4;function O(O,k){let A=_(20),j=e=>({db:O,agora:new Date(k.getTime()-e*D)});for(let[e,t]of ie)O.run(`INSERT INTO operador (nome, supervisor) VALUES (?, ?)`,e,t);let M=new Map;ae.forEach(([t,n],r)=>{let i=new Date(Math.floor((k.getTime()+n*D)/(5*D))*5*D);M.set(r+1,i),O.run(`INSERT INTO transportadora (nome, doca, corte) VALUES (?, ?, ?)`,t,r+1,e(i))});let N=[];for(let e of`ABCDE`)for(let t=1;t<=6;t++)for(let n=1;n<=3;n++)N.push(O.run(`INSERT INTO endereco (rua, modulo, nivel) VALUES (?, ?, ?)`,e,t,n).id);v.forEach(([e,t],n)=>{let i=`7890000${String(1001+n*37).padStart(5,`0`)}`,{id:a}=O.run(`INSERT INTO produto (sku, nome, ean, peso_g) VALUES (?, ?, ?, ?)`,`PAP-${String(n+1).padStart(3,`0`)}`,e,`${i}${r(i)}`,t),[o]=N.splice(A.ate(N.length),1);O.run(`UPDATE endereco SET produto_id = ?, saldo = ? WHERE id = ?`,a,25+A.ate(70),o)});let P=h(v.map((e,t)=>`PAP-${String(t+1).padStart(3,`0`)}`),[w]),F=20401,I=(e,t,n,r=M.get(e))=>P.buscar(F,t).map((t,i)=>(F++,te(j(n-i*3),{...t,transportadoraId:e},r))),L=(e,t,n)=>f(j(n),t,e.map(e=>({id:e,versao:s(O,e).versao}))),R=(e,t,n,r=1/0,i=-1)=>{d(O,e).paradas.slice(0,r).forEach((r,a)=>{let o=a===i;ne(j(n),e,t,{produtoId:r.produtoId,texto:r.ean,quantidade:o?r.pendente-1:r.pendente,pendente:r.pendente,faltou:o})})},z=(e,t,n,r=-1)=>{let i=L(e,t,n);R(i,t,n-6,1/0,r),re(j(n-12),i,t)},B=0,V=(e,t,n,r)=>{p(j(n),{pedidoId:e,operadorId:t,versao:s(O,e).versao});let i=l(O,e).volumes[0].id,c=s(O,e).itens.filter(e=>e.coletado>0);c.slice(0,r?.bipes??c.length).forEach((s,c)=>{c===1&&r?.volumes===2&&(i=a(j(n-2),e,t)),o(j(n-2),e,{operadorId:t,volumeId:i,texto:`${s.coletado}*${s.ean}`,chave:`semente-${++B}`})})},H=(e,r,i)=>{let a=l(O,e);m(j(i),{pedidoId:e,operadorId:r,versao:a.versao},a.volumes.map(e=>{let r=n(e.itens,`Envelope`),i=r<150?`Envelope`:r<700?`Caixa P`:r<2500?`Caixa M`:`Caixa G`;return{id:e.id,embalagem:i,pesoG:r-t.Envelope+t[i]+A.ate(12)}}))},U=(e,t,n,r=1/0)=>l(O,t).volumes.slice(0,r).forEach(t=>ee(j(n),e,g(t.id))),W=(e,t)=>e.find(e=>s(O,e).itens.length>=t),G=I(E,7,330);z(G.slice(0,4),b,270),z(G.slice(4),x,255),G.forEach((e,t)=>{V(e,t%2?y:C,200-t*9,t===2?{volumes:2}:{}),H(e,t%2?y:C,195-t*9)});let K=u(j(120),E);for(let e of G)U(K,e,110);i(j(75),K,{operadorId:C,motorista:`Nelson Prado`,placa:`ABC1D23`});let q=I(w,1,1500,new Date(M.get(w).getTime()-1440*D)),J=I(w,11,300);z([...q,...J.slice(0,4)],b,170);let Y=W(J.slice(0,4),2),X=[...q,...J.slice(0,4)];X.forEach((e,t)=>{V(e,C,120-t*12,e===Y?{volumes:2}:{}),H(e,C,114-t*12)});let Z=u(j(45),w);Y&&U(Z,Y,22,1);for(let e of X.filter(e=>e!==Y).slice(1,3))U(Z,e,20);z(J.slice(4,8),S,80),V(W(J.slice(4,8),3)??J[4],y,9,{bipes:2}),R(L(J.slice(8),x,18),x,9,3);let Q=I(oe,10,240);z(Q.slice(0,3),b,60,1);let $=[Q[3]];z($,x,100),V($[0],C,70,{bipes:0}),c(j(64),{pedidoId:$[0],operadorId:C,versao:s(O,$[0]).versao},`Caixa trocada`),R(L(Q.slice(4,8),y,25),y,12,4),I(T,8,90)}function k(e){e.exec(`
CREATE TABLE IF NOT EXISTS operador (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, supervisor INTEGER NOT NULL DEFAULT 0 CHECK (supervisor IN (0, 1))
);
CREATE TABLE IF NOT EXISTS transportadora (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, doca INTEGER NOT NULL UNIQUE,
  corte TEXT NOT NULL CHECK (corte GLOB '[0-2][0-9]:[0-5][0-9]')
);
CREATE TABLE IF NOT EXISTS produto (
  id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE, nome TEXT NOT NULL,
  ean TEXT NOT NULL UNIQUE CHECK (length(ean) = 13), peso_g INTEGER NOT NULL CHECK (peso_g > 0)
);
CREATE TABLE IF NOT EXISTS endereco (
  id INTEGER PRIMARY KEY, rua TEXT NOT NULL CHECK (rua GLOB '[A-Z]'),
  modulo INTEGER NOT NULL CHECK (modulo BETWEEN 1 AND 99), nivel INTEGER NOT NULL CHECK (nivel BETWEEN 1 AND 9),
  produto_id INTEGER UNIQUE REFERENCES produto(id), saldo INTEGER NOT NULL DEFAULT 0 CHECK (saldo >= 0),
  UNIQUE (rua, modulo, nivel), CHECK (produto_id IS NOT NULL OR saldo = 0)
);
CREATE TABLE IF NOT EXISTS onda (
  id INTEGER PRIMARY KEY, separador_id INTEGER NOT NULL REFERENCES operador(id),
  criada_em TEXT NOT NULL, encerrada_em TEXT, resultado TEXT CHECK (resultado IN ('concluida', 'devolvida')),
  CHECK ((encerrada_em IS NULL) = (resultado IS NULL))
);
CREATE TABLE IF NOT EXISTS pedido (
  id INTEGER PRIMARY KEY, numero INTEGER NOT NULL UNIQUE, canal TEXT NOT NULL,
  cliente TEXT NOT NULL, cidade TEXT NOT NULL, uf TEXT NOT NULL CHECK (length(uf) = 2),
  transportadora_id INTEGER NOT NULL REFERENCES transportadora(id),
  status TEXT NOT NULL DEFAULT 'aguardando'
    CHECK (status IN ('aguardando', 'em_separacao', 'separado', 'em_conferencia', 'conferido', 'expedido')),
  criado_em TEXT NOT NULL, corte_em TEXT NOT NULL,
  onda_id INTEGER REFERENCES onda(id), conferente_id INTEGER REFERENCES operador(id),
  retorno TEXT, expedido_em TEXT, versao INTEGER NOT NULL DEFAULT 1,
  CHECK (status <> 'em_separacao' OR onda_id IS NOT NULL),
  CHECK (status <> 'em_conferencia' OR conferente_id IS NOT NULL),
  CHECK ((status = 'expedido') = (expedido_em IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS pedido_fila ON pedido (status, corte_em);
CREATE INDEX IF NOT EXISTS pedido_onda ON pedido (onda_id);
CREATE TABLE IF NOT EXISTS onda_pedido (
  onda_id INTEGER NOT NULL REFERENCES onda(id), pedido_id INTEGER NOT NULL REFERENCES pedido(id),
  caixa INTEGER NOT NULL CHECK (caixa BETWEEN 1 AND 6),
  PRIMARY KEY (onda_id, pedido_id), UNIQUE (onda_id, caixa)
);
CREATE TABLE IF NOT EXISTS pedido_item (
  id INTEGER PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedido(id), produto_id INTEGER NOT NULL REFERENCES produto(id),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0), coletado INTEGER NOT NULL DEFAULT 0 CHECK (coletado >= 0),
  falta INTEGER NOT NULL DEFAULT 0 CHECK (falta >= 0), falta_aceita INTEGER NOT NULL DEFAULT 0 CHECK (falta_aceita IN (0, 1)),
  UNIQUE (pedido_id, produto_id), CHECK (coletado + falta <= quantidade)
);
CREATE TABLE IF NOT EXISTS pedido_separador (
  pedido_id INTEGER NOT NULL REFERENCES pedido(id), operador_id INTEGER NOT NULL REFERENCES operador(id),
  PRIMARY KEY (pedido_id, operador_id)
);
CREATE TABLE IF NOT EXISTS romaneio (
  id INTEGER PRIMARY KEY, transportadora_id INTEGER NOT NULL REFERENCES transportadora(id),
  aberto_em TEXT NOT NULL, fechado_em TEXT, fechado_por INTEGER REFERENCES operador(id), motorista TEXT, placa TEXT,
  CHECK (fechado_em IS NULL OR (fechado_por IS NOT NULL AND motorista IS NOT NULL AND placa IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS romaneio_aberto ON romaneio (transportadora_id) WHERE fechado_em IS NULL;
CREATE TABLE IF NOT EXISTS volume (
  id INTEGER PRIMARY KEY AUTOINCREMENT, pedido_id INTEGER NOT NULL REFERENCES pedido(id),
  numero INTEGER NOT NULL CHECK (numero > 0), embalagem TEXT NOT NULL DEFAULT 'Caixa M', peso_g INTEGER CHECK (peso_g > 0),
  romaneio_id INTEGER REFERENCES romaneio(id), UNIQUE (pedido_id, numero)
);
CREATE INDEX IF NOT EXISTS volume_romaneio ON volume (romaneio_id);
CREATE TABLE IF NOT EXISTS volume_item (
  volume_id INTEGER NOT NULL REFERENCES volume(id) ON DELETE CASCADE, item_id INTEGER NOT NULL REFERENCES pedido_item(id),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0), PRIMARY KEY (volume_id, item_id)
);
CREATE INDEX IF NOT EXISTS volume_item_item ON volume_item (item_id);
CREATE TABLE IF NOT EXISTS bipe (
  chave TEXT PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedido(id), operador_id INTEGER NOT NULL REFERENCES operador(id),
  texto TEXT NOT NULL, tipo TEXT NOT NULL CHECK (tipo IN ('ok', 'a_mais', 'errado', 'invalido')), mensagem TEXT NOT NULL, em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS bipe_pedido ON bipe (pedido_id);
CREATE TABLE IF NOT EXISTS evento (
  id INTEGER PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedido(id), operador_id INTEGER REFERENCES operador(id),
  texto TEXT NOT NULL, em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS evento_pedido ON evento (pedido_id);
`)}function A(e,t=new Date){e.get(`SELECT 1 FROM operador LIMIT 1`)||e.tx(()=>O(e,t))}export{k as criarTabelas,A as semear};