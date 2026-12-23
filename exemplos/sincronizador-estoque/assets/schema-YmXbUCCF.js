import{a as e,f as t,g as n,h as r,i,l as a,m as o,n as s,s as c,v as l,xt as u}from"./ciclo-Bj3_6gAX.js";import{n as d,r as f,t as p}from"./estoque-DQ-OPcOB.js";var m=6e4,h=2,g=[[`CAF-ESP-250`,`Café espresso 250 g`,1,96,6],[`CAF-ESP-1K`,`Café espresso 1 kg`,1,44,3],[`CAF-FIL-250`,`Café filtrado 250 g`,1,132,6],[`CAF-DES-250`,`Café descafeinado 250 g`,1,26,2],[`FLT-102`,`Filtro de papel 102`,1,214,10],[`FLT-103`,`Filtro de papel 103`,1,88,8],[`COA-VID`,`Coador de vidro`,1,41,2],[`COA-CER`,`Coador de cerâmica`,1,23,2],[`JAR-600`,`Jarra de vidro 600 ml`,1,37,2],[`CHA-BIC`,`Chaleira bico fino`,1,21,1],[`MOE-MAN`,`Moedor manual`,1,19,1],[`MOE-ELE`,`Moedor elétrico`,1,13,1],[`BAL-TIM`,`Balança com timer`,1,28,1],[`PRE-600`,`Prensa francesa 600 ml`,1,24,1],[`ITA-006`,`Cafeteira italiana`,1,18,1],[`XIC-080`,`Xícara de espresso`,h,92,4],[`CAN-300`,`Caneca esmaltada`,h,66,4],[`GAR-1L`,`Garrafa térmica 1 L`,h,15,1],[`LIM-PAS`,`Pastilha de limpeza`,h,48,3]],_=[[`KIT-COADO`,`Kit coado em casa`,[[`COA-VID`,1],[`JAR-600`,1],[`FLT-102`,1]]],[`KIT-BARISTA`,`Kit barista`,[[`BAL-TIM`,1],[`CHA-BIC`,1],[`MOE-MAN`,1]]],[`KIT-ESPRESSO`,`Kit espresso`,[[`CAF-ESP-250`,2],[`XIC-080`,4]]],[`KIT-MANHA`,`Kit café da manhã`,[[`CAF-FIL-250`,2],[`CAN-300`,2]]],[`KIT-PRENSA`,`Kit prensa`,[[`PRE-600`,1],[`CAF-FIL-250`,1]]]];function v(v,y=Date.now()){v.get(`SELECT 1 FROM produto LIMIT 1`)||v.tx(()=>{let b=function(e){let t=e;return e=>((t=Math.imul(t,0x41c64e6d)+12345&0x7fffffff)>>>8)%e}(20),x=y-180*m-4*m;v.run(`INSERT INTO config (id) VALUES (1)`),v.run(`INSERT INTO fonte (id, nome) VALUES (1, 'Depósito'), (2, 'Balcão')`);let S=new Map;for(let[e,t,n,r,i]of g){let a=v.run(`INSERT INTO produto (sku, nome, tipo, fonte_id, seguranca) VALUES (?, ?, 'simples', ?, ?)`,e,t,n,i).id;S.set(e,a),d(v,a,r,`Saldo inicial`,x-60*m,!0)}for(let[e,t,n]of _){let r=v.run(`INSERT INTO produto (sku, nome, tipo) VALUES (?, ?, 'kit')`,e,t).id;S.set(e,r);for(let[e,t]of n)v.run(`INSERT INTO kit_item (kit_id, componente_id, quantidade) VALUES (?, ?, ?)`,r,S.get(e),t)}let C=(e,t,n,r,i)=>v.run(`INSERT INTO canal (nome, modo, fatia_pct, seguranca, sim_falha_pct) VALUES (?, ?, ?, ?, ?)`,e,t,n,r,i).id,w=C(`Loja própria`,`ativo`,100,0,0),T=C(`Mercadão`,`ativo`,60,1,12),E=C(`Vitrine`,`ativo`,40,1,5),D=C(`Praça Nova`,`simulacao`,30,2,0),O=C(`Balaio`,`ativo`,30,1,0),k=C(`Empório`,`desligado`,20,2,0),A={[T]:[`LIM-PAS`],[E]:[`FLT-103`,`CAF-ESP-1K`],[D]:[`MOE-ELE`,`GAR-1L`,`KIT-ESPRESSO`],[O]:[`CAF-DES-250`,`KIT-BARISTA`,`ITA-006`,`COA-CER`],[k]:[`LIM-PAS`,`FLT-103`,`KIT-PRENSA`,`KIT-MANHA`]};c(v,x);for(let e of n(v)){for(let[t,n]of S)A[e.id]?.includes(t)||(v.run(`INSERT INTO anuncio (canal_id, produto_id) VALUES (?, ?)`,e.id,n),v.run(`INSERT INTO remoto (canal_id, produto_id, quantidade) VALUES (?, ?, 0)`,e.id,n));for(let t of l(v,e,o(v,x),x)){let n=e.id===D?b(13)-5:b(4)===0?b(5)-2:0;v.run(`UPDATE remoto SET quantidade = ? WHERE canal_id = ? AND produto_id = ?`,Math.max(0,t.esperado+n),e.id,t.produtoId)}}v.run(`UPDATE anuncio SET teto = 40 WHERE canal_id = ? AND produto_id = ?`,T,S.get(`CAF-FIL-250`));let j=4180,M=[...S.values()],N=e=>{let t=M[b(M.length)],n=[null,w,w,T,E][b(5)],r=1+b(2),{livre:i}=o(v,e).saldos.get(t),a=n===null||v.get(`SELECT 1 FROM remoto WHERE canal_id = ? AND produto_id = ? AND quantidade >= ?`,n,t,r);i>=r+2&&a&&f(v,{produtoId:t,quantidade:r,pedido:`P-${++j}`,canalId:n},e)},P=(t,n,r,i)=>{if(t.modo===`desligado`)return;let s=t.id===O&&i<=1;s||e(v,t,new Map(v.all(`SELECT p.sku, r.quantidade AS q FROM remoto r JOIN produto p ON p.id = r.produto_id WHERE r.canal_id = ?`,t.id).map(e=>[e.sku,e.q])),r);let c=l(v,t,o(v,r),r),d=u(c.flatMap(e=>e.decisao.acao===`publicar`?[{sku:e.sku,noCanal:e.noCanal,esperado:e.esperado}]:[])).map(({sku:e},n)=>s?n<3?{sku:e,resultado:`falhou`,tentativas:4,erro:`Canal fora do ar`}:{sku:e,resultado:`adiado`,tentativas:0,erro:null}:t.id===T&&i===0&&n===1?{sku:e,resultado:`falhou`,tentativas:4,erro:`Erro 503 do canal`}:{sku:e,resultado:`publicado`,tentativas:t.id===T&&b(5)===0?2:1,erro:null});for(let e of d){if(e.resultado!==`publicado`)continue;let{esperado:n}=c.find(t=>t.sku===e.sku);v.run(`UPDATE remoto SET quantidade = ? WHERE canal_id = ? AND produto_id = ?`,n,t.id,S.get(e.sku))}let f=d.reduce((e,t)=>e+t.tentativas,0),p={itens:d,chamadas:f,esperaMs:(f-d.length)*90*(f>d.length),instavel:s&&d.length>=3};a(v,n,t,c,p,r)};for(let e=12;e>=0;e--){let r=y-4*m-e*15*m;for(let e=3+b(4);e>0;e--)N(r-(1+e)*m);let a=v.all(`SELECT id FROM reserva WHERE estado = 'aberta' ORDER BY id`);if(a.length>14)for(let e of a.slice(0,4))p(v,e.id,e.id%11==0?`cancelada`:`baixada`,r-m);e===9&&d(v,S.get(`CAF-FIL-250`),24,`Entrada da torra`,r-3*m),e===6&&d(v,S.get(`JAR-600`),12,`Compra recebida`,r-2*m),e===5&&v.run(`UPDATE fonte SET parada = 1 WHERE id = ?`,h),e===1&&(d(v,S.get(`FLT-102`),41-v.get(`SELECT fisico AS f FROM produto WHERE id = ?`,S.get(`FLT-102`)).f,`Inventário`,r-4*m,!0),v.run(`UPDATE canal SET sim_fora = 1 WHERE id = ?`,O)),e===0&&v.run(`UPDATE canal SET seguranca = 15 WHERE id = ?`,E),c(v,r);let o=s(v,`publicacao`,e%5==3?`manual`:`automatico`,r);for(let{id:i}of n(v))P(t(v,i),o,r,e);i(v,o,`concluido`,r+1800+b(2600))}v.run(`UPDATE remoto SET quantidade = quantidade + 9 WHERE canal_id = ? AND produto_id = ?`,w,S.get(`PRE-600`)),v.run(`UPDATE remoto SET quantidade = 2 WHERE canal_id = ? AND produto_id = ?`,T,S.get(`COA-VID`)),f(v,{produtoId:S.get(`MOE-ELE`),quantidade:3,pedido:`P-${++j}`,canalId:w},y-3*m),f(v,{produtoId:S.get(`BAL-TIM`),quantidade:6,pedido:`P-${++j}`,canalId:null},y-3*m);let F=s(v,`conferencia`,`manual`,y-2*m);for(let t of n(v)){if(t.modo===`desligado`||t.simulador.fora)continue;e(v,t,new Map(v.all(`SELECT p.sku, r.quantidade AS q FROM remoto r JOIN produto p ON p.id = r.produto_id WHERE r.canal_id = ?`,t.id).map(e=>[e.sku,e.q])),y-2*m);let n=l(v,t,o(v,y,!0),y).filter(e=>e.noCanal!==e.esperado);for(let e of n)v.run(`UPDATE anuncio SET divergente_desde = COALESCE(divergente_desde, ?) WHERE canal_id = ? AND produto_id = ?`,r(y-2*m),t.id,e.produtoId);v.run(`INSERT INTO ciclo_canal (ciclo_id, canal_id, modo, divergentes) VALUES (?, ?, ?, ?)`,F,t.id,t.modo,n.length)}i(v,F,`concluido`,y-2*m+700)})}function y(e){e.exec(`
  CREATE TABLE IF NOT EXISTS fonte (
    id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE,
    parada INTEGER NOT NULL DEFAULT 0 CHECK (parada IN (0, 1)), lida_em TEXT
  );
  CREATE TABLE IF NOT EXISTS produto (
    id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE, nome TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('simples', 'kit')),
    fonte_id INTEGER REFERENCES fonte(id),
    fisico INTEGER NOT NULL DEFAULT 0 CHECK (fisico >= 0),
    seguranca INTEGER NOT NULL DEFAULT 0 CHECK (seguranca >= 0),
    lido_em TEXT,
    CHECK ((tipo = 'simples') = (fonte_id IS NOT NULL)), CHECK (tipo = 'simples' OR fisico = 0)
  );
  CREATE TABLE IF NOT EXISTS kit_item (
    kit_id INTEGER NOT NULL REFERENCES produto(id) ON DELETE CASCADE,
    componente_id INTEGER NOT NULL REFERENCES produto(id),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0),
    PRIMARY KEY (kit_id, componente_id), CHECK (kit_id <> componente_id)
  );
  CREATE TABLE IF NOT EXISTS movimento (
    id INTEGER PRIMARY KEY, produto_id INTEGER NOT NULL REFERENCES produto(id),
    delta INTEGER NOT NULL, saldo INTEGER NOT NULL, motivo TEXT NOT NULL, em TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS movimento_produto ON movimento (produto_id, id);
  CREATE TABLE IF NOT EXISTS canal (
    id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE,
    modo TEXT NOT NULL CHECK (modo IN ('desligado', 'simulacao', 'ativo')),
    pausa_motivo TEXT, pausa_ate TEXT,
    seguranca INTEGER NOT NULL DEFAULT 0 CHECK (seguranca >= 0),
    fatia_pct INTEGER NOT NULL DEFAULT 100 CHECK (fatia_pct BETWEEN 0 AND 100),
    fonte_velha_min INTEGER NOT NULL DEFAULT 45 CHECK (fonte_velha_min > 0),
    queda_pct INTEGER NOT NULL DEFAULT 60 CHECK (queda_pct BETWEEN 1 AND 100),
    queda_minimo INTEGER NOT NULL DEFAULT 10 CHECK (queda_minimo > 0),
    zeros_pct INTEGER NOT NULL DEFAULT 20 CHECK (zeros_pct BETWEEN 0 AND 100),
    zeros_minimo INTEGER NOT NULL DEFAULT 3 CHECK (zeros_minimo >= 0),
    chamadas_max INTEGER NOT NULL DEFAULT 60 CHECK (chamadas_max > 0),
    sim_falha_pct INTEGER NOT NULL DEFAULT 0 CHECK (sim_falha_pct BETWEEN 0 AND 100),
    sim_rajada INTEGER NOT NULL DEFAULT 12 CHECK (sim_rajada > 0),
    sim_fora INTEGER NOT NULL DEFAULT 0 CHECK (sim_fora IN (0, 1)),
    CHECK (pausa_ate IS NULL OR pausa_motivo IS NOT NULL)
  );
  CREATE TABLE IF NOT EXISTS reserva (
    id INTEGER PRIMARY KEY, produto_id INTEGER NOT NULL REFERENCES produto(id),
    quantidade INTEGER NOT NULL CHECK (quantidade > 0), pedido TEXT NOT NULL,
    canal_id INTEGER REFERENCES canal(id),
    estado TEXT NOT NULL DEFAULT 'aberta' CHECK (estado IN ('aberta', 'baixada', 'cancelada')),
    criada_em TEXT NOT NULL, encerrada_em TEXT
  );
  CREATE INDEX IF NOT EXISTS reserva_estado ON reserva (estado, produto_id);
  -- O que sabemos do anúncio. A verdade do canal fica em "remoto", que só o simulador toca.
  CREATE TABLE IF NOT EXISTS anuncio (
    canal_id INTEGER NOT NULL REFERENCES canal(id), produto_id INTEGER NOT NULL REFERENCES produto(id),
    lido INTEGER, lido_em TEXT, publicado INTEGER, publicado_em TEXT,
    fatia_pct INTEGER CHECK (fatia_pct BETWEEN 0 AND 100), teto INTEGER CHECK (teto >= 0),
    divergente_desde TEXT, PRIMARY KEY (canal_id, produto_id)
  );
  CREATE TABLE IF NOT EXISTS remoto (
    canal_id INTEGER NOT NULL REFERENCES canal(id), produto_id INTEGER NOT NULL REFERENCES produto(id),
    quantidade INTEGER NOT NULL CHECK (quantidade >= 0), PRIMARY KEY (canal_id, produto_id)
  );
  CREATE TABLE IF NOT EXISTS liberacao (
    canal_id INTEGER NOT NULL, produto_id INTEGER NOT NULL, piso INTEGER NOT NULL CHECK (piso >= 0),
    criada_em TEXT NOT NULL, expira_em TEXT NOT NULL,
    PRIMARY KEY (canal_id, produto_id),
    FOREIGN KEY (canal_id, produto_id) REFERENCES anuncio (canal_id, produto_id)
  );
  CREATE TABLE IF NOT EXISTS ciclo (
    id INTEGER PRIMARY KEY, tipo TEXT NOT NULL CHECK (tipo IN ('publicacao', 'conferencia')),
    origem TEXT NOT NULL CHECK (origem IN ('manual', 'automatico')),
    estado TEXT NOT NULL CHECK (estado IN ('rodando', 'concluido', 'falhou', 'interrompido')),
    inicio TEXT NOT NULL, fim TEXT, erro TEXT
  );
  CREATE TABLE IF NOT EXISTS ciclo_canal (
    ciclo_id INTEGER NOT NULL REFERENCES ciclo(id) ON DELETE CASCADE, canal_id INTEGER NOT NULL REFERENCES canal(id),
    modo TEXT NOT NULL, nota TEXT, chamadas INTEGER NOT NULL DEFAULT 0, espera_ms INTEGER NOT NULL DEFAULT 0,
    divergentes INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ciclo_id, canal_id)
  );
  CREATE TABLE IF NOT EXISTS ciclo_item (
    ciclo_id INTEGER NOT NULL REFERENCES ciclo(id) ON DELETE CASCADE, canal_id INTEGER NOT NULL REFERENCES canal(id),
    produto_id INTEGER NOT NULL REFERENCES produto(id), antes INTEGER, esperado INTEGER NOT NULL,
    resultado TEXT NOT NULL CHECK (resultado IN ('publicado', 'simulado', 'igual', 'segurado', 'falhou', 'adiado')),
    motivo TEXT, tentativas INTEGER NOT NULL DEFAULT 0, erro TEXT,
    PRIMARY KEY (ciclo_id, canal_id, produto_id)
  );
  CREATE INDEX IF NOT EXISTS ciclo_item_celula ON ciclo_item (canal_id, produto_id, ciclo_id);
  CREATE TABLE IF NOT EXISTS trava (nome TEXT PRIMARY KEY, dono TEXT NOT NULL, expira_em TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS config (
    id INTEGER PRIMARY KEY CHECK (id = 1), automatico INTEGER NOT NULL DEFAULT 0 CHECK (automatico IN (0, 1)),
    intervalo_min INTEGER NOT NULL DEFAULT 15 CHECK (intervalo_min BETWEEN 1 AND 1440)
  );`)}export{y as criarTabelas,v as semear};