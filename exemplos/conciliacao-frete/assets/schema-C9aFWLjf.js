import{_ as e,c as t,d as n,r,u as i,x as a}from"./cep-DszqoxQg.js";import{D as o,O as s,S as c,a as l,b as u,d,i as f,l as p,m,n as h,o as g,t as _,u as v,w as y,y as b}from"./gerador-D2BpRBQe.js";var x=[5,10,20,30,50,100].map(e=>e*1e3),S=[{nome:`Rota Sul`,cnpj:`11.222.333/0001-81`,email:`faturas@rotasul.example.com`,centavos:50,bp:100,prazo:15,fator:300,adv:30,gris:20,grisMin:250,pedagio:480,minimo:3200,pracas:[[`Curitiba`,8e7,82999999,2290],[`Paraná`,8e7,87999999,2980],[`Florianópolis`,88e6,88099999,2690],[`Santa Catarina`,88e6,89999999,3120],[`Porto Alegre`,9e7,91999999,2840],[`Rio Grande do Sul`,9e7,99999999,3560],[`São Paulo capital`,1e6,5999999,2150],[`São Paulo interior`,1e6,19999999,2760]]},{nome:`Expresso Ipê`,cnpj:`12.345.678/0001-95`,email:`financeiro@expressoipe.example.com`,centavos:100,bp:50,prazo:10,fator:250,adv:40,gris:15,grisMin:190,pedagio:390,minimo:2800,pracas:[[`São Paulo capital`,1e6,5999999,1890],[`São Paulo interior`,1e6,19999999,2540],[`Rio capital`,2e7,23799999,2480],[`Rio interior`,2e7,28999999,3270],[`Belo Horizonte`,3e7,31999999,2620],[`Minas Gerais`,3e7,39999999,3390],[`Espírito Santo`,29e6,29999999,3180]]},{nome:`TransVale`,cnpj:`99.999.901/0001-04`,email:`contestacao@transvale.example.com`,centavos:50,bp:150,prazo:20,fator:200,adv:50,gris:30,grisMin:320,pedagio:610,minimo:4500,pracas:[[`Brasília`,7e7,72799999,3650],[`Goiás`,728e5,76799999,4180],[`Salvador`,4e7,42599999,4490],[`Bahia`,4e7,48999999,5380],[`Recife`,5e7,52999999,4870],[`Pernambuco`,5e7,56999999,5790],[`Ceará`,6e7,63999999,6120]]}],C=(e,t)=>e.pracas.map(([e,n,r,i])=>({nome:e,cepIni:n,cepFim:r,excedenteKg:Math.round(i*.034*t),precos:[1,1.28,1.74,2.2,2.95,4.6].map(e=>Math.round(i*e*t/10)*10)})),w=[[2100,38,30,14,28900],[3400,45,34,18,45900],[5800,52,40,24,68900],[1300,30,20,12,15900],[9200,60,42,30,112900],[14800,70,48,38,159900],[6200,180,32,14,74900],[24500,80,60,52,248900],[18600,62,41,35,134900],[4100,48,48,32,52900]],T=6,E=[`peso`,`peso`,`peso`,`tabela`,`tabela`,`tabela`,`duplicado`,`sem-pedido`,`reentrega`,`reentrega-certa`,`tolerancia`,`tolerancia`,`a-menor`];function D(r,D=new Date){if(r.get(`SELECT 1 FROM transportadora LIMIT 1`))return;let O=e(D),k=h(20481),A=41200,j=8300;r.tx(()=>{let e=S.map(e=>{let t=o(r,{nome:e.nome,cnpj:e.cnpj,email:e.email,toleranciaCentavos:e.centavos,toleranciaBp:e.bp,prazoDias:e.prazo}),n={fatorCubagem:e.fator,adValoremBp:e.adv,grisBp:e.gris,grisMinimo:e.grisMin,pedagio:e.pedagio,minimo:e.minimo,reentregaBp:5e3,faixas:x};return c(r,t,{...n,vigencia:a(O,-260),regioes:C(e,1)}),c(r,t,{...n,vigencia:a(O,-38),regioes:C(e,1.065)}),{id:t,m:e,tabelas:s(r,t)}}),l=(e,a)=>{let[,o,s]=k.um(e.m.pracas),c=k.um(w),l=[{quantidade:k.rnd()<.72?1:k.entre(2,3),c:c[1],l:c[2],a:c[3]}],u=l[0].quantidade,d={cep:k.entre(o,s),valorNf:Math.round(c[4]*u*(.9+k.rnd()*.25)),pesoG:c[0]*u,volumes:l},f=n(e.tabelas,a),p=k.rnd()<.14&&i(l,f.fatorCubagem)>d.pesoG,m=t(f,d,p?{pesoTaxavelG:d.pesoG}:{}).total,h=String(++A);return y(r,[{linha:0,numero:h,nf:String(++j),data:a,transportadora:e.m.nome,cotado:m,...d}]),h};for(let t=5;t>=0;t--)e.forEach((e,n)=>{let i=a(O,-(2+n*2)-t*15),o=Array.from({length:19+k.entre(0,6)},()=>l(e,a(i,-k.entre(3,16)))),s=t===0&&n===0?E:E.filter(()=>k.rnd()<.5);s.forEach((e,t)=>{e===`reentrega-certa`&&b(r,u(r,o[t],``).id,1)});let c=_(o.map(e=>u(r,e,``)),e.tabelas,s,7e4+n*1e4+(T-t)*100,k);for(let e=c.length-1;e>0;e--){let t=k.entre(0,e);[c[e],c[t]]=[c[t],c[e]]}let d=m(r,{transportadoraId:e.id,numero:`${[`RS`,`EI`,`TV`][n]}-${2046-t}`,emissao:i,vencimento:a(i,14)},c);t>0&&M(d,i,t,n)});for(let t of e)for(let e=0;e<16;e++)l(t,a(O,-k.entre(0,2)))});function M(e,t,n,i){let o=d(r,e).linhas.filter(e=>e.situacao===`aberta`);if(o.length>3&&n%2&&v(r,o.pop().id,`Embalagem reforçada fora do cadastro`),!o.length)return;let s=a(t,2),c=f(r,e,o.map(e=>e.id),s);if(n===1||n===2&&i===1)return;let u=a(s,7),{itens:m}=g(r,c,s);p(r,c,m.map((e,t)=>({linhaId:e.linhaId,aprovado:t%5==4?0:t%5==2?Math.round(e.valor*.6):e.valor})),u);let{saldo:h}=g(r,c,u);h.aReceber&&n>2?l(r,c,{valor:h.aReceber,data:a(u,6),referencia:`Abatido na fatura seguinte`},O):h.aReceber>5e3&&l(r,c,{valor:5e3,data:a(u,5),referencia:`Depósito parcial`},O)}}function O(e){e.exec(`
CREATE TABLE IF NOT EXISTS transportadora (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE COLLATE NOCASE, cnpj TEXT NOT NULL, email TEXT NOT NULL,
  tolerancia_centavos INTEGER NOT NULL CHECK (tolerancia_centavos >= 0),
  tolerancia_bp INTEGER NOT NULL CHECK (tolerancia_bp BETWEEN 0 AND 10000),
  prazo_dias INTEGER NOT NULL CHECK (prazo_dias > 0)
);
CREATE TABLE IF NOT EXISTS tabela (
  id INTEGER PRIMARY KEY, transportadora_id INTEGER NOT NULL REFERENCES transportadora(id), vigencia TEXT NOT NULL,
  fator_cubagem INTEGER NOT NULL CHECK (fator_cubagem > 0), ad_valorem_bp INTEGER NOT NULL CHECK (ad_valorem_bp >= 0),
  gris_bp INTEGER NOT NULL CHECK (gris_bp >= 0), gris_minimo INTEGER NOT NULL CHECK (gris_minimo >= 0),
  pedagio INTEGER NOT NULL CHECK (pedagio >= 0), minimo INTEGER NOT NULL CHECK (minimo >= 0),
  reentrega_bp INTEGER NOT NULL CHECK (reentrega_bp >= 0),
  UNIQUE (transportadora_id, vigencia)
);
CREATE TABLE IF NOT EXISTS regiao (
  id INTEGER PRIMARY KEY, tabela_id INTEGER NOT NULL REFERENCES tabela(id) ON DELETE CASCADE, nome TEXT NOT NULL,
  cep_ini INTEGER NOT NULL, cep_fim INTEGER NOT NULL CHECK (cep_fim >= cep_ini),
  excedente_kg INTEGER NOT NULL CHECK (excedente_kg >= 0), UNIQUE (tabela_id, cep_ini, cep_fim)
);
CREATE TABLE IF NOT EXISTS preco (
  regiao_id INTEGER NOT NULL REFERENCES regiao(id) ON DELETE CASCADE, ate_g INTEGER NOT NULL CHECK (ate_g > 0),
  valor INTEGER NOT NULL CHECK (valor >= 0), PRIMARY KEY (regiao_id, ate_g)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS pedido (
  id INTEGER PRIMARY KEY, numero TEXT NOT NULL UNIQUE, nf TEXT NOT NULL UNIQUE, data TEXT NOT NULL, cep INTEGER NOT NULL, uf TEXT,
  transportadora_id INTEGER NOT NULL REFERENCES transportadora(id), valor INTEGER NOT NULL CHECK (valor > 0),
  peso_g INTEGER NOT NULL CHECK (peso_g > 0), cotado INTEGER NOT NULL CHECK (cotado >= 0),
  reentregas INTEGER NOT NULL DEFAULT 0 CHECK (reentregas BETWEEN 0 AND 9)
);
CREATE INDEX IF NOT EXISTS pedido_data ON pedido (data);
CREATE TABLE IF NOT EXISTS volume (
  id INTEGER PRIMARY KEY, pedido_id INTEGER NOT NULL REFERENCES pedido(id) ON DELETE CASCADE,
  quantidade INTEGER NOT NULL CHECK (quantidade > 0), c INTEGER NOT NULL, l INTEGER NOT NULL, a INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS volume_pedido ON volume (pedido_id);
CREATE TABLE IF NOT EXISTS fatura (
  id INTEGER PRIMARY KEY, transportadora_id INTEGER NOT NULL REFERENCES transportadora(id), numero TEXT NOT NULL COLLATE NOCASE,
  emissao TEXT NOT NULL, vencimento TEXT NOT NULL CHECK (vencimento >= emissao), UNIQUE (transportadora_id, numero)
);
CREATE TABLE IF NOT EXISTS linha (
  id INTEGER PRIMARY KEY, fatura_id INTEGER NOT NULL REFERENCES fatura(id) ON DELETE CASCADE, posicao INTEGER NOT NULL,
  cte TEXT NOT NULL, pedido_texto TEXT NOT NULL, nf TEXT NOT NULL, tipo TEXT NOT NULL CHECK (tipo IN ('entrega', 'reentrega')),
  peso_g INTEGER, cobrado INTEGER NOT NULL CHECK (cobrado > 0),
  pedido_id INTEGER REFERENCES pedido(id), tabela_id INTEGER REFERENCES tabela(id),
  classe TEXT NOT NULL CHECK (classe IN (${r.map(e=>`'${e}'`).join(`, `)})),
  devido INTEGER NOT NULL, parte_peso INTEGER NOT NULL, parte_tabela INTEGER NOT NULL,
  motivo TEXT NOT NULL, pista TEXT, memoria TEXT,
  situacao TEXT NOT NULL CHECK (situacao IN ('ok', 'aberta', 'aceita', 'contestada')), aceite TEXT,
  UNIQUE (fatura_id, posicao), CHECK ((situacao = 'aceita') = (aceite IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS linha_pedido ON linha (pedido_id);
CREATE INDEX IF NOT EXISTS linha_situacao ON linha (situacao, fatura_id);
CREATE TABLE IF NOT EXISTS contestacao (
  id INTEGER PRIMARY KEY, fatura_id INTEGER NOT NULL REFERENCES fatura(id), protocolo TEXT NOT NULL UNIQUE,
  enviada_em TEXT NOT NULL, texto TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS contestacao_item (
  linha_id INTEGER PRIMARY KEY REFERENCES linha(id), contestacao_id INTEGER NOT NULL REFERENCES contestacao(id) ON DELETE CASCADE,
  valor INTEGER NOT NULL CHECK (valor > 0), aprovado INTEGER CHECK (aprovado BETWEEN 0 AND valor), respondido_em TEXT,
  CHECK ((aprovado IS NULL) = (respondido_em IS NULL))
);
CREATE INDEX IF NOT EXISTS item_contestacao ON contestacao_item (contestacao_id);
CREATE TABLE IF NOT EXISTS credito (
  id INTEGER PRIMARY KEY, contestacao_id INTEGER NOT NULL REFERENCES contestacao(id), valor INTEGER NOT NULL CHECK (valor > 0),
  data TEXT NOT NULL, referencia TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS credito_contestacao ON credito (contestacao_id);
`)}export{O as criarTabelas,D as semear};