import{f as e,l as t,n,o as r,r as i}from"./tempo-DJvEqiRA.js";import{r as a}from"./eventos-CbuhXIr_.js";var o=`exemplo`,s=190,c=[{sku:`serra-250`,preco:4290},{sku:`vale-250`,preco:4890},{sku:`descaf-250`,preco:5290},{sku:`micro-lote`,preco:8900},{sku:`moedor`,preco:18900},{sku:`coador`,preco:5900}],l=[{peso:26,volta:6,conv:.92,fonte:{fonte:`mural`,midia:`cpc`,campanha:`cafe-todo-dia`}},{peso:9,volta:12,conv:1.02,fonte:{fonte:`mural`,midia:`cpc`,campanha:`lembrete`}},{peso:24,volta:16,conv:1.06,fonte:{referencia:`www.busca.example`}},{peso:15,volta:9,conv:.86,fonte:{fonte:`rede`,midia:`social`,campanha:`receitas`}},{peso:2,volta:25,conv:1.15,fonte:{fonte:`carta`,midia:`email`,campanha:`carta-da-torra`}},{peso:7,volta:4,conv:1,fonte:{referencia:`guiadocafe.example`}},{peso:17,volta:28,conv:1.03,fonte:{}}];function u(e){let t=e;return()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function d(a){let o=u(20),d=(e,t)=>{let n=o()*e.reduce((e,n)=>e+t(n),0);for(let r of e)if((n-=t(r))<0)return r;return e[0]},f=r(a),p=[],m=[],h=new Map,g=0,_=0,v=1e3,y=(e,t,r,i)=>{if(r>a)return!1;let s={id:`ex-${String(++g).padStart(7,`0`)}`,tipo:e,visitante:t,em:r,caminho:null,fonte:null,midia:null,campanha:null,referencia:null,produto:null,pedido:null,valor:null,cliente:null,...i},c=o()<.004?5*n+o()*24*n:300+o()*4e3;return p.push({evento:s,recebidoEm:Math.min(a,Math.round(r+c))}),!0},b=e=>{let t=0;for(let e=1+Math.floor(o()*o()*4);e>0;e--)t+=d(c,e=>9e3/e.preco).preco;return Math.round(t*e/10)*10};for(let r=s;r>=0;r--){let a=e(f,-r),u=new Date(`${a}T00:00:00Z`).getUTCDay(),p=r<=7,g=r>=74&&r<=80,x=r===33,S=92*(1+.25*(1-r/s))*[1.12,1.06,1,.98,.97,.9,.97][u]*(.92+o()*.16)*(p?1.17:1)*(g?1.45:1)*(x?.45:1),C=g?.88:p?1.09:1,w=[...(h.get(r)??[]).map(e=>({quem:e,certo:!0})),...Array.from({length:Math.round(S)},()=>({quem:null,certo:!1}))];for(let e of w){let s=e.quem!==null||m.length>50&&o()<.3,u=e.quem??(s?m[Math.floor((1-o()*o())*(m.length-1))]:{visitante:`v-${String(++_).padStart(8,`0`)}`,cliente:null}),f=d(l,e=>s?e.volta:e.peso*(p&&e.fonte.campanha===`cafe-todo-dia`?1.7:1)),x=t(a)+Math.round((7+(o()+o())*8.4)*n),S=()=>x+=Math.round((.3+o()*3.4)*i),w=t=>o()<Math.min(.96,t*f.conv*(s?1.12:1)*(e.certo?1.9:1)*(g?1.06:1));if(!y(`pagina`,u.visitante,x,{caminho:`/`,...f.fonte})||(s||m.push(u),m.length>700&&m.shift(),o()<.35&&(S(),y(`pagina`,u.visitante,x,{caminho:`/cafes`})),!w(.52)))continue;let{sku:T}=d(c,e=>9e3/e.preco);if(S(),y(`produto`,u.visitante,x,{caminho:`/cafes/${T}`,produto:T}),!w(.33)||(S(),y(`carrinho`,u.visitante,x,{caminho:`/cafes/${T}`,produto:T}),!w(p?.4:.6))||(S(),y(`checkout`,u.visitante,x,{caminho:`/checkout`}),!w(.66)))continue;S();let E=u.cliente??`c-${String(v).padStart(6,`0`)}`;if(!y(`compra`,u.visitante,x,{pedido:`P${++v}`,valor:b(C),cliente:E}))continue;u.cliente=E;let D=o()<.5?18+Math.floor(o()*24):o()<.4?42+Math.floor(o()*50):0;D&&h.set(r-D,[...h.get(r-D)??[],{visitante:u.visitante,cliente:E}])}for(let e=Math.floor(o()*2.2);e>0;e--)y(`compra`,null,t(a)+Math.round((8+o()*14)*n),{pedido:`P${++v}`,valor:b(C)})}return p}function f(e){let t=`teste-${o}-0001`,r=e-40*n,a=0,s=(n,r,i={})=>({recebidoEm:e,evento:{id:`exemplo-${++a}`,tipo:n,visitante:t,em:r,caminho:`/`,fonte:null,midia:null,campanha:null,referencia:null,produto:null,pedido:null,valor:null,cliente:null,...i}});return[s(`pagina`,r,{fonte:`mural`,midia:`cpc`,campanha:`cafe-todo-dia`}),s(`produto`,r+2*i,{produto:`serra-250`}),s(`pagina`,r+14*n,{referencia:`www.busca.example`}),s(`pagina`,r+38*n,{fonte:`carta`,midia:`email`,campanha:`carta-da-torra`}),s(`produto`,r+38*n+i,{produto:`micro-lote`}),s(`carrinho`,r+38*n+3*i,{produto:`micro-lote`}),s(`checkout`,r+38*n+4*i),s(`compra`,r+38*n+6*i,{caminho:null,pedido:`TESTE-${o}-1`,valor:8900})]}function p(t,n=Date.now()){if(t.get(`SELECT 1 FROM evento LIMIT 1`))return;let i=r(n),o=u(7);t.tx(()=>{a(t,d(n)),a(t,f(n));for(let n=13;n>=0;n--)for(let[r,a]of[[`repetido`,9],[`formato`,1.6],[`campo`,1.2],[`pessoal`,.8],[`relogio`,1]]){let s=Math.round(a*o()*2);s&&t.run(`INSERT INTO descarte VALUES (?, ?, ?)`,e(i,-n),r,s)}for(let[n,r,a]of[[124,`site`,`Página de produto nova`],[80,`campanha`,`Semana do café, 12% em tudo`],[47,`campanha`,`Carta da torra passa a ser semanal`],[33,`site`,`Loja fora do ar das 14h às 19h`],[21,`externo`,`Reportagem no Guia do Café`],[7,`preco`,`Frete grátis sobe de R$ 120 para R$ 180`],[6,`campanha`,`Verba do anúncio “café todo dia” sobe 70%`]])t.run(`INSERT INTO anotacao (dia, tipo, texto) VALUES (?, ?, ?)`,e(i,-n),r,a)})}function m(e){e.exec(`
    CREATE TABLE IF NOT EXISTS evento (
      seq INTEGER PRIMARY KEY,
      id TEXT NOT NULL UNIQUE,
      tipo TEXT NOT NULL CHECK (tipo IN ('pagina','produto','carrinho','checkout','compra')),
      visitante TEXT,
      em INTEGER NOT NULL,
      recebido_em INTEGER NOT NULL,
      caminho TEXT, fonte TEXT, midia TEXT, campanha TEXT, referencia TEXT, produto TEXT,
      pedido TEXT UNIQUE,
      valor INTEGER CHECK (valor > 0),
      cliente TEXT,
      teste INTEGER NOT NULL DEFAULT 0 CHECK (teste IN (0, 1)),
      CHECK ((tipo = 'compra') = (pedido IS NOT NULL AND valor IS NOT NULL)),
      CHECK (tipo = 'compra' OR visitante IS NOT NULL)
    );
    CREATE INDEX IF NOT EXISTS evento_periodo ON evento (teste, em);
    CREATE INDEX IF NOT EXISTS evento_visitante ON evento (visitante);
    CREATE INDEX IF NOT EXISTS evento_recebido ON evento (recebido_em);
    -- Só a contagem: o conteúdo recusado nunca é gravado.
    CREATE TABLE IF NOT EXISTS descarte (
      dia TEXT NOT NULL,
      motivo TEXT NOT NULL CHECK (motivo IN ('repetido','formato','campo','pessoal','relogio')),
      total INTEGER NOT NULL CHECK (total > 0),
      PRIMARY KEY (dia, motivo)
    );
    CREATE TABLE IF NOT EXISTS anotacao (
      id INTEGER PRIMARY KEY,
      dia TEXT NOT NULL CHECK (dia LIKE '____-__-__'),
      tipo TEXT NOT NULL CHECK (tipo IN ('campanha','preco','site','externo')),
      texto TEXT NOT NULL CHECK (length(texto) BETWEEN 1 AND 120)
    );
    CREATE INDEX IF NOT EXISTS anotacao_dia ON anotacao (dia);
  `)}export{m as criarTabelas,p as semear};