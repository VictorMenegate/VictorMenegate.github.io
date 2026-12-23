import{d as e,l as t,n,o as r}from"./recomendar-DbxOemhk.js";function i(e){let t=e;return()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}var a=[[`Café em grãos 1 kg`,8990,4200],[`Assinatura mensal`,7900,5500],[`Moedor manual`,24900,3100],[`Prensa francesa`,13900,3800],[`Máquina de espresso`,189e3,1300],[`Chaleira bico fino`,32900,2400],[`Filtros, 300 un.`,3990,4800],[`Kit coado`,21900,3500]],o=[{p:1,prod:1,nome:`Grãos, marca`,orc:14e3,uso:.95,cpc:105,ctr:.062,forca:2.1,antes:[[24,11700,!0]]},{p:1,prod:5,nome:`Espresso, genérica`,orc:52e3,uso:.98,cpc:215,ctr:.031,forca:.45},{p:1,prod:2,nome:`Assinatura, busca`,orc:21e3,uso:.93,cpc:140,ctr:.044,forca:1.55},{p:1,prod:3,nome:`Moedor, comparativo`,orc:16e3,uso:.9,cpc:165,ctr:.028,forca:1.08},{p:1,prod:6,nome:`Chaleira, busca`,orc:9e3,uso:.88,cpc:190,ctr:.025,forca:1.3},{p:1,prod:7,nome:`Filtros, marca`,orc:12e3,uso:.41,cpc:48,ctr:.071,forca:2.3},{p:2,prod:8,nome:`Kit coado, vídeo`,orc:3e4,uso:1,cpc:92,ctr:.012,forca:.66,antes:[[33,25e3,!1]]},{p:2,prod:2,nome:`Assinatura, público parecido`,orc:24e3,uso:.99,cpc:88,ctr:.014,forca:1.5},{p:2,prod:5,nome:`Espresso, remarketing`,orc:38e3,uso:.96,cpc:130,ctr:.018,forca:1.75,antes:[[3,31500,!0],[19,26e3,!0]]},{p:2,prod:4,nome:`Prensa, carrossel`,orc:17e3,uso:.97,cpc:96,ctr:.011,forca:.32},{p:2,prod:1,nome:`Grãos, interesse`,orc:15e3,uso:.98,cpc:71,ctr:.013,forca:.97},{p:2,prod:3,nome:`Moedor, vídeo curto`,orc:11e3,uso:.95,cpc:78,ctr:.009,forca:1.4,dias:5},{p:2,prod:7,nome:`Filtros, amplo`,orc:13e3,uso:.97,cpc:64,ctr:.01,forca:.4,pausadaHa:12},{p:3,prod:4,nome:`Prensa, destaque`,orc:16e3,uso:.94,cpc:81,ctr:.021,forca:1.85},{p:3,prod:1,nome:`Grãos, categoria`,orc:19e3,uso:.92,cpc:58,ctr:.026,forca:1.62,antes:[[15,16e3,!0]]},{p:3,prod:6,nome:`Chaleira, destaque`,orc:14e3,uso:.96,cpc:98,ctr:.017,forca:.6,antes:[[28,2e4,!0]]},{p:3,prod:8,nome:`Kit coado, categoria`,orc:13e3,uso:.9,cpc:87,ctr:.022,forca:1.12},{p:3,prod:3,nome:`Moedor, concorrentes`,orc:2500,uso:.85,cpc:135,ctr:.015,forca:.8}],s=75;function c(c,l=new Date){if(c.get(`SELECT 1 FROM plataforma LIMIT 1`))return;let u=i(20260),d=r(l),f=(t,n)=>`${e(d,-t)}T${n}:${10+t%45}:00.000Z`;c.tx(()=>{let r=[1.09,.86,1.4];for(let[e,[n,i]]of[[`Lupa`,`LUP`],[`Mural`,`MUR`],[`Vitrine`,`VIT`]].entries()){let a=o.filter(t=>t.p===e+1&&!t.pausadaHa).reduce((e,t)=>e+t.orc*t.uso,0);c.run(`INSERT INTO plataforma (nome, prefixo, teto_mes) VALUES (?, ?, ?)`,n,i,Math.round(a*t(d)*r[e]/5e4)*5e4)}for(let e of a)c.run(`INSERT INTO produto (nome, preco, margem_bps) VALUES (?, ?, ?)`,...e);c.run(`INSERT INTO parametro (id, valores) VALUES (1, ?)`,JSON.stringify(n));let i=[0,0,0],l=[];for(let t of o){let[,n,r]=a[t.prod-1],o=`${[`LUP`,`MUR`,`VIT`][t.p-1]}-${String(++i[t.p-1]).padStart(2,`0`)}`,{id:p}=c.run(`INSERT INTO campanha (codigo, nome, plataforma_id, produto_id, ativa, orcamento) VALUES (?, ?, ?, ?, ?, ?)`,o,t.nome,t.p,t.prod,+!t.pausadaHa,t.orc),m=[...t.antes??[]].sort((e,t)=>e[0]-t[0]),h=e=>m.filter(([t])=>e>t).at(-1)?.[1]??t.orc,g=t.forca*t.cpc/(n*r/1e4);for(let i=Math.min(t.dias??s,s);i>=1;i--){if(t.pausadaHa&&i<=t.pausadaHa)continue;let a=1+.09*Math.sin(i*2*Math.PI/7),o=Math.max(1,Math.round(h(i)*t.uso*a*(.92+u()*.16)/t.cpc)),s=Math.round(o*t.cpc*(.96+u()*.08)),l=i===1?.45:i===2?.75:1,f=0;for(let e=0;e<o;e++)u()<g*l&&f++;let m=0;for(let e=0;e<f;e++)m+=Math.round(n*(.94+u()*.12));c.run(`INSERT INTO metrica (campanha_id, dia, impressoes, cliques, gasto, vendas, receita, margem) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,p,e(d,-i),Math.round(o/(t.ctr*(.93+u()*.14))),o,s,f,m,Math.round(m*r/1e4))}let _=(t,n,r,i,a,o,s)=>l.push({diasAtras:t,gravar:()=>c.run(`INSERT INTO alteracao (campanha_id, quando, dia, origem, acao, orcamento_de, orcamento_para, ativa_de, ativa_para, motivo)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,p,f(t,13),e(d,-t),n,r,i,a,o,s)});for(let[e,[n,r,i]]of m.entries()){let a=m[e-1]?.[1]??t.orc;_(n,i?`recomendacao`:`manual`,a>r?`escalar`:`reduzir`,r,a,1,i?a>r?`Faixa de conversão inteira acima do equilíbrio.`:`Faixa de conversão inteira abaixo do equilíbrio.`:`Lançamento do kit novo`)}t.pausadaHa&&_(t.pausadaHa,`recomendacao`,`pausar`,t.orc,t.orc,0,`Faixa de conversão inteira abaixo do equilíbrio.`)}for(let e of l.sort((e,t)=>t.diasAtras-e.diasAtras))e.gravar();for(let[t,n,r,i,a,o]of[[8,`metricas-semana-1.csv`,112,0,0,0],[2,`metricas-semana-2.csv`,78,31,3,2]]){let{id:s}=c.run(`INSERT INTO importacao (quando, arquivo, novas, atualizadas, iguais, rejeitadas) VALUES (?, ?, ?, ?, ?, ?)`,f(t,11),n,r,i,a,o);if(!o)continue;let l=e(d,-4);c.run(`INSERT INTO importacao_erro VALUES (?, ?, ?, ?)`,s,41,`mais vendas que cliques`,`${l};MUR-04;9120;12;11,40;31;4309,00;1637,42`),c.run(`INSERT INTO importacao_erro VALUES (?, ?, ?, ?)`,s,87,`campanha VIT-09 não cadastrada`,`${l};VIT-09;4410;96;77,80;3;269,70;113,27`)}})}var l=e=>`${e} INTEGER NOT NULL CHECK (${e} >= 0)`;function u(e){e.exec(`
CREATE TABLE IF NOT EXISTS plataforma (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, prefixo TEXT NOT NULL UNIQUE,
  teto_mes INTEGER NOT NULL CHECK (teto_mes > 0)
);
CREATE TABLE IF NOT EXISTS produto (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE COLLATE NOCASE,
  preco INTEGER NOT NULL CHECK (preco > 0),
  margem_bps INTEGER NOT NULL CHECK (margem_bps BETWEEN 1 AND 9999)
);
CREATE TABLE IF NOT EXISTS campanha (
  id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, nome TEXT NOT NULL,
  plataforma_id INTEGER NOT NULL REFERENCES plataforma(id),
  produto_id INTEGER NOT NULL REFERENCES produto(id),
  ativa INTEGER NOT NULL DEFAULT 1 CHECK (ativa IN (0, 1)),
  orcamento INTEGER NOT NULL CHECK (orcamento >= 500),
  versao INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS campanha_plataforma ON campanha (plataforma_id);
CREATE TABLE IF NOT EXISTS metrica (
  campanha_id INTEGER NOT NULL REFERENCES campanha(id), dia TEXT NOT NULL CHECK (length(dia) = 10),
  ${[`impressoes`,`cliques`,`gasto`,`vendas`,`receita`].map(l).join(`, `)}, margem INTEGER NOT NULL,
  PRIMARY KEY (campanha_id, dia),
  CHECK (cliques <= impressoes AND vendas <= cliques AND margem <= receita)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS metrica_dia ON metrica (dia);
CREATE TABLE IF NOT EXISTS alteracao (
  id INTEGER PRIMARY KEY, campanha_id INTEGER NOT NULL REFERENCES campanha(id),
  quando TEXT NOT NULL, dia TEXT NOT NULL,
  origem TEXT NOT NULL CHECK (origem IN ('recomendacao', 'manual', 'desfazer')),
  acao TEXT NOT NULL CHECK (acao IN ('escalar', 'reduzir', 'pausar', 'reativar')),
  orcamento_de INTEGER NOT NULL, orcamento_para INTEGER NOT NULL,
  ativa_de INTEGER NOT NULL, ativa_para INTEGER NOT NULL,
  motivo TEXT NOT NULL,
  desfaz_id INTEGER UNIQUE REFERENCES alteracao(id),
  CHECK ((origem = 'desfazer') = (desfaz_id IS NOT NULL)),
  CHECK (orcamento_de <> orcamento_para OR ativa_de <> ativa_para)
);
CREATE INDEX IF NOT EXISTS alteracao_campanha ON alteracao (campanha_id, id);
CREATE TABLE IF NOT EXISTS importacao (
  id INTEGER PRIMARY KEY, quando TEXT NOT NULL, arquivo TEXT NOT NULL,
  ${[`novas`,`atualizadas`,`iguais`,`rejeitadas`].map(l).join(`, `)}
);
CREATE TABLE IF NOT EXISTS importacao_erro (
  importacao_id INTEGER NOT NULL REFERENCES importacao(id), linha INTEGER NOT NULL, mensagem TEXT NOT NULL, conteudo TEXT NOT NULL,
  PRIMARY KEY (importacao_id, linha)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS parametro (id INTEGER PRIMARY KEY CHECK (id = 1), valores TEXT NOT NULL);
`)}export{u as criarTabelas,c as semear};