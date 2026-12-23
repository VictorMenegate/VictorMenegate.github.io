import{I as e,L as t,N as n,P as r,_ as i,a,b as o,c as s,g as c,h as l,i as u,l as d,n as f,o as p,p as m,s as h,t as g,u as _,v,w as y,y as b,z as x}from"./simulador-vh2kKwLO.js";var S=6e4,C=1440*S,w=(e,t)=>new Date(Date.parse(e)+t).toISOString(),T={mercadao:{corteMin:780,prazoDias:1},vitrine:{corteMin:720,prazoDias:2},loja:{corteMin:900,prazoDias:2},manual:{corteMin:1020,prazoDias:3}},E={"CAF-250":1980,"CAF-1KG":7100,"CAF-BOU":2750,"CAF-MIC":4390,"FLT-100":890,"SUP-CER":3780,"JAR-600":5190,"CHL-1L":12400,"MOE-MAN":14150,"BAL-TMR":7890,"PRE-350":4460,"CAN-ESM":1470,"XIC-90":1190},D={"KIT-COADO":[[`SUP-CER`,1],[`JAR-600`,1],[`FLT-100`,1]],"KIT-BARISTA":[[`MOE-MAN`,1],[`BAL-TMR`,1],[`CAF-250`,2]],"KIT-TRIO":[[`CAF-250`,3]],"KIT-PRESENTE":[[`PRE-350`,1],[`CAN-ESM`,2],[`CAF-BOU`,1]]};function O(e,t){let n={};for(let t of[...u,{sku:`XIC-90`,nome:`Xícara de espresso, 90 ml`,preco:3490,peso:180}])n[t.sku]=e.run(`INSERT INTO produto (sku, nome, kit, preco, peso) VALUES (?, ?, ?, ?, ?)`,t.sku,t.nome,+(t.sku in D),t.preco,t.peso).id;for(let[t,r]of Object.entries(D))for(let[i,a]of r)e.run(`INSERT INTO kit_item (kit_id, produto_id, quantidade) VALUES (?, ?, ?)`,n[t],n[i],a);for(let[r,i]of Object.entries(E))e.run(`INSERT INTO custo (produto_id, desde, centavos) VALUES (?, ?, ?)`,n[r],x(t,r===`CAF-MIC`?-12:-160),i),r!==`CAF-MIC`&&r.startsWith(`CAF`)&&e.run(`INSERT INTO custo (produto_id, desde, centavos) VALUES (?, ?, ?)`,n[r],x(t,-18),Math.round(i*1.13))}function k(i,a,o,s){let c=e=>w(r(e),-i.entre(420,600)*S-59e3),l=e=>e<=s,u=Date.parse(s)-Date.parse(o.criadoEm);if(o.status===`aguardando`&&u<2*C)return o;if(o.status===`aguardando`&&i.chance(.3))return{...o,status:`cancelado`,atualizadoEm:w(o.criadoEm,2*C)};let d=w(o.criadoEm,i.entre(1,40)*S);if(!l(d))return{...o,status:`aguardando`,pagoEm:null};let f=e(d,T[a]),p={...o,status:`pago`,pagoEm:d,atualizadoEm:d,enviarAte:a===`mercadao`?f:null},m=n(f),h=t(x(n(d),+!i.chance(.4)));h>m&&(h=m),i.chance(.05)&&(h=t(x(m,1)));let g=c(h);if(g<=d&&(g=c(t(x(h,1)))),i.chance(.03)&&l(w(d,180*S)))return{...p,status:`cancelado`,atualizadoEm:w(d,180*S)};if(!l(g))return p;Object.assign(p,{status:`enviado`,enviadoEm:g,atualizadoEm:g,rastreio:`RS${i.entre(1e8,999999999)}BR`});let _=c(t(x(n(g),i.entre(2,7))));if(!l(_))return p;Object.assign(p,{status:`entregue`,entregueEm:_,atualizadoEm:_});let v=w(_,i.entre(2,5)*C);return i.chance(.07)&&l(v)&&(p.linhas=p.linhas.map((e,t)=>t===0?{...e,devolvida:i.entre(1,e.quantidade)}:e),p.atualizadoEm=v),p}function A(e,t=new Date().toISOString()){if(e.get(`SELECT 1 FROM canal LIMIT 1`))return;let r=`${t.slice(0,16)}:00.000Z`,u=n(r),x=_(20418);e.tx(()=>{for(let[t,n,r,i,a]of[[`mercadao`,`Mercadão`,1200,1,0],[`vitrine`,`Vitrine`,1200,0,1],[`loja`,`Loja própria`,2e3,0,1],[`manual`,`Manual`,2e3,1,1]])e.run(`INSERT INTO canal (id, nome, comissao_bp, tarifa, imposto_bp, meta_bp, devolve_comissao, permite_juntar, corte_min, prazo_dias) VALUES (?, ?, ?, ?, 800, ?, ?, ?, ?, ?)`,t,n,h[t].comissaoBp,h[t].tarifa,r,i,a,T[t].corteMin,T[t].prazoDias);O(e,u);let t={mercadao:0,vitrine:0,loja:0},n=(e,n,r)=>d(x,e,t[e]++,n,r);for(let[t,i]of[[`mercadao`,2.3],[`vitrine`,1.5],[`loja`,1.8]]){let a=Math.round(i*42);for(let i=0;i<a;i++){let o=w(r,-Math.round((a-i)*42*24*60/a-x.entre(0,300))*S),s=t===`mercadao`&&[40,71,88].includes(i)?{skus:[[p,2]]}:void 0;f(e,t,k(x,t,n(t,o>r?r:o,s),r))}}let _=(e,t=w(e.criadoEm,3*S))=>({...e,status:`pago`,pagoEm:t,atualizadoEm:t,enviarAte:null,descontoLoja:0,descontoCanal:0}),C=(t,i,a,o)=>{let s=_(n(t,w(r,-i*S),{cliente:a,skus:o}));return f(e,t,s),s.id};C(`loja`,8640,5,[[`PRE-350`,1],[`CAF-BOU`,2]]),C(`mercadao`,7400,17,[[`CAF-1KG`,1]]),C(`loja`,400,23,[[`MOE-MAN`,1]]),C(`vitrine`,95,23,[[`CAF-250`,3],[`FLT-100`,1]]),C(`loja`,210,48,[[`KIT-COADO`,1]]),C(`loja`,202,48,[[`KIT-COADO`,1]]),C(`mercadao`,330,71,[[`CHL-1L`,1]]),C(`loja`,150,71,[[`CAF-1KG`,1]]);let E=[C(`loja`,1500,82,[[`JAR-600`,1],[`FLT-100`,2]]),C(`loja`,1380,82,[[`CAN-ESM`,2]])];C(`mercadao`,45,60,[[`KIT-BARISTA`,1],[`CAF-BOU`,1]]),f(e,`mercadao`,_(n(`mercadao`,w(r,-70*S),{cliente:90,skus:[[`PRE-350`,1],[`CAN-ESM`,2]]})),!0);for(let t of[`mercadao`,`vitrine`,`loja`])m(e,t,g(e,t),w(r,-12*S));let D=t=>e.get(`SELECT * FROM pedido WHERE externo = ?`,t);b(e,E.map(e=>D(e).id),2690,w(r,-40*S)),e.all(`SELECT * FROM pedido WHERE status = 'pago' AND criado_em < ? ORDER BY criado_em LIMIT 6`,w(r,-1200*S)).forEach(t=>{t.grupo_id||y(e,t.id,t.versao,`separacao`,null,w(r,-35*S))});let A=e.get(`SELECT p.* FROM pedido p JOIN pedido_item i ON i.pedido_id = p.id WHERE p.status = 'entregue' AND i.devolvida = 0 AND i.sku = 'JAR-600' ORDER BY p.criado_em DESC LIMIT 1`);if(A){let t=v(e,A.id).find(e=>e.sku===`JAR-600`);i(e,A.id,A.versao,`devolver`,{itens:[{id:t.id,quantidade:1,volta:!1}],motivo:`chegou quebrada`,freteReverso:1890},w(r,-180*S))}let j=a[33],M={id:`M-0001`,criadoEm:w(r,-1560*S),pagoEm:w(r,-1500*S),enviadoEm:null,entregueEm:null,atualizadoEm:r,status:`pago`,cliente:j,destino:j.destino,linhas:[s(`CAF-1KG`,6,12490),s(`CAN-ESM`,12,3490)],descontoLoja:3e3,descontoCanal:0,freteRecebido:4500,freteCusto:6240,comissao:null,enviarAte:null,rastreio:null},N=c(e,o(e,`manual`),M,null);l(e,N,w(r,-1440*S),`equipe`,`nota`,`Pediu nota em nome da empresa`),f(e,`mercadao`,_(n(`mercadao`,w(r,-4*S)),r)),f(e,`loja`,_(n(`loja`,w(r,-6*S)),r))})}function j(e){e.exec(`
  CREATE TABLE IF NOT EXISTS canal (
    id TEXT PRIMARY KEY, nome TEXT NOT NULL,
    comissao_bp INTEGER NOT NULL CHECK (comissao_bp BETWEEN 0 AND 10000), tarifa INTEGER NOT NULL CHECK (tarifa >= 0),
    imposto_bp INTEGER NOT NULL CHECK (imposto_bp BETWEEN 0 AND 10000), meta_bp INTEGER NOT NULL CHECK (meta_bp BETWEEN 0 AND 10000),
    devolve_comissao INTEGER NOT NULL CHECK (devolve_comissao IN (0, 1)), permite_juntar INTEGER NOT NULL CHECK (permite_juntar IN (0, 1)),
    corte_min INTEGER NOT NULL CHECK (corte_min BETWEEN 0 AND 1440), prazo_dias INTEGER NOT NULL CHECK (prazo_dias BETWEEN 0 AND 30),
    cursor TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS produto (
    id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE, nome TEXT NOT NULL, kit INTEGER NOT NULL DEFAULT 0 CHECK (kit IN (0, 1)),
    preco INTEGER NOT NULL CHECK (preco >= 0), peso INTEGER NOT NULL DEFAULT 0 CHECK (peso >= 0)
  );
  CREATE TABLE IF NOT EXISTS kit_item (
    kit_id INTEGER NOT NULL REFERENCES produto(id), produto_id INTEGER NOT NULL REFERENCES produto(id),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0), PRIMARY KEY (kit_id, produto_id), CHECK (kit_id <> produto_id)
  );
  CREATE TABLE IF NOT EXISTS custo (
    produto_id INTEGER NOT NULL REFERENCES produto(id), desde TEXT NOT NULL, centavos INTEGER NOT NULL CHECK (centavos >= 0),
    PRIMARY KEY (produto_id, desde)
  );
  CREATE TABLE IF NOT EXISTS vinculo (
    canal TEXT NOT NULL REFERENCES canal(id), sku TEXT NOT NULL, produto_id INTEGER NOT NULL REFERENCES produto(id), PRIMARY KEY (canal, sku)
  );
  CREATE TABLE IF NOT EXISTS cliente (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, documento TEXT, email TEXT, telefone TEXT);
  CREATE TABLE IF NOT EXISTS contato (chave TEXT PRIMARY KEY, cliente_id INTEGER NOT NULL REFERENCES cliente(id));
  CREATE INDEX IF NOT EXISTS contato_cliente ON contato(cliente_id);
  CREATE TABLE IF NOT EXISTS grupo (id INTEGER PRIMARY KEY, criado_em TEXT NOT NULL, frete INTEGER NOT NULL CHECK (frete >= 0));
  CREATE TABLE IF NOT EXISTS pedido (
    id INTEGER PRIMARY KEY, canal TEXT NOT NULL REFERENCES canal(id), externo TEXT NOT NULL, cliente_id INTEGER NOT NULL REFERENCES cliente(id),
    status TEXT NOT NULL CHECK (status IN ('aguardando', 'pago', 'separacao', 'enviado', 'entregue', 'cancelado', 'devolvido')),
    criado_em TEXT NOT NULL, pago_em TEXT, enviado_em TEXT, entregue_em TEXT, enviar_ate TEXT, rastreio TEXT,
    cep TEXT NOT NULL, rua TEXT NOT NULL, numero TEXT NOT NULL, cidade TEXT NOT NULL, uf TEXT NOT NULL,
    desconto INTEGER NOT NULL CHECK (desconto >= 0), desconto_canal INTEGER NOT NULL DEFAULT 0 CHECK (desconto_canal >= 0),
    frete_recebido INTEGER NOT NULL CHECK (frete_recebido >= 0), frete_custo INTEGER NOT NULL CHECK (frete_custo >= 0),
    frete_sozinho INTEGER, frete_reverso INTEGER NOT NULL DEFAULT 0 CHECK (frete_reverso >= 0),
    comissao INTEGER NOT NULL CHECK (comissao >= 0), comissao_informada INTEGER NOT NULL CHECK (comissao_informada IN (0, 1)),
    imposto_bp INTEGER NOT NULL, devolve_comissao INTEGER NOT NULL,
    grupo_id INTEGER REFERENCES grupo(id), alerta TEXT, versao INTEGER NOT NULL DEFAULT 1,
    canal_atualizado_em TEXT, original TEXT,
    m_receita INTEGER, m_custo INTEGER, m_comissao INTEGER, m_frete INTEGER, m_imposto INTEGER, m_lucro INTEGER, m_margem_bp INTEGER, pendencia TEXT,
    UNIQUE (canal, externo)
  );
  CREATE INDEX IF NOT EXISTS pedido_criado ON pedido(criado_em);
  CREATE INDEX IF NOT EXISTS pedido_cliente ON pedido(cliente_id, status);
  CREATE INDEX IF NOT EXISTS pedido_prazo ON pedido(status, enviar_ate);
  CREATE TABLE IF NOT EXISTS pedido_item (
    id INTEGER PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedido(id), produto_id INTEGER REFERENCES produto(id),
    sku TEXT NOT NULL, titulo TEXT NOT NULL, quantidade INTEGER NOT NULL CHECK (quantidade > 0), preco INTEGER NOT NULL CHECK (preco >= 0),
    desconto INTEGER NOT NULL DEFAULT 0 CHECK (desconto >= 0), cancelada INTEGER NOT NULL DEFAULT 0, devolvida INTEGER NOT NULL DEFAULT 0, perdida INTEGER NOT NULL DEFAULT 0,
    CHECK (cancelada >= 0 AND devolvida >= 0 AND cancelada + devolvida <= quantidade AND perdida BETWEEN 0 AND devolvida)
  );
  CREATE INDEX IF NOT EXISTS item_pedido ON pedido_item(pedido_id);
  CREATE TABLE IF NOT EXISTS item_componente (
    item_id INTEGER NOT NULL REFERENCES pedido_item(id), produto_id INTEGER NOT NULL REFERENCES produto(id),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0), preco INTEGER NOT NULL, peso INTEGER NOT NULL, PRIMARY KEY (item_id, produto_id)
  );
  CREATE INDEX IF NOT EXISTS componente_produto ON item_componente(produto_id);
  CREATE TABLE IF NOT EXISTS evento (
    id INTEGER PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedido(id), em TEXT NOT NULL,
    origem TEXT NOT NULL CHECK (origem IN ('canal', 'equipe', 'sistema')), tipo TEXT NOT NULL, texto TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS evento_pedido ON evento(pedido_id, em);
  CREATE TABLE IF NOT EXISTS nao_duplicado (a INTEGER NOT NULL REFERENCES pedido(id), b INTEGER NOT NULL REFERENCES pedido(id), PRIMARY KEY (a, b), CHECK (a < b));
  CREATE TABLE IF NOT EXISTS remoto (
    canal TEXT NOT NULL REFERENCES canal(id), id TEXT NOT NULL, atualizado_em TEXT NOT NULL, corpo TEXT NOT NULL, modelo TEXT NOT NULL,
    defeito INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (canal, id)
  );
  CREATE INDEX IF NOT EXISTS remoto_ordem ON remoto(canal, atualizado_em, id);
  CREATE TABLE IF NOT EXISTS falha (
    id INTEGER PRIMARY KEY, canal TEXT NOT NULL REFERENCES canal(id), externo TEXT NOT NULL, em TEXT NOT NULL, erro TEXT NOT NULL, corpo TEXT NOT NULL, UNIQUE (canal, externo)
  );
  CREATE TABLE IF NOT EXISTS busca (
    id INTEGER PRIMARY KEY, canal TEXT NOT NULL REFERENCES canal(id), em TEXT NOT NULL,
    novos INTEGER NOT NULL, atualizados INTEGER NOT NULL, iguais INTEGER NOT NULL, falhas INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS busca_canal ON busca(canal, id);`)}export{j as criarTabelas,A as semear};