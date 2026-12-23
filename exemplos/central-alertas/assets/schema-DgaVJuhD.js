import{_ as e,a as t,n,o as r,s as i,v as a}from"./ciclo-C0wb16U4.js";import{C as o,D as s,N as c,O as l,S as u,T as d,l as f,m as p,x as m}from"./motor-XFGT3lus.js";var h=[[`Nina Prates`,`Plantão`],[`Otto Salgado`,`Plantão`],[`Lia Moura`,`Coordenação`],[`Caio Brandt`,`Diretoria`]],g=(e,t,n=0)=>e*l+t*60+n,_=[[g(0,10),g(0,12),`fila-travada`,`mercadao`],[g(0,15),g(0,17),`cartao-recusado`,`pagamentos`],[g(1,9,30),g(1,14),`separacao-parada`,`galpao`],[g(1,19),g(1,20,20),`sistema-fora`,`catalogo`],[g(2,2),g(2,3,30),`sistema-fora`,`vitrine`],[g(2,10,30),g(2,13,10),`coleta-perdida`,`rota-sul`],[g(2,16),g(2,17,30),`nota-rejeitada`,`fiscal`],[g(3,8,30),1/0,`estoque-solto`,`vitrine`],[g(3,10,40),1/0,`sinal-instavel`,`transporte`],[g(3,12),1/0,`preco-errado`,`CF-120`],[g(3,13,15),1/0,`checkout-quebrado`,`loja`],[g(3,13),1/0,`nota-rejeitada`,`fiscal`],[g(3,13,20),1/0,`fila-travada`,`mercadao`]],v=g(3,14,20);function y(y,b=new Date){if(y.get(`SELECT 1 FROM operacao`))return;let x=Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())/6e4-3*l;y.tx(()=>{for(let[e,t]of h)y.run(`INSERT INTO pessoa (nome, equipe) VALUES (?, ?)`,e,t);for(let e of p)i(y,e.id,e.padrao);r(y,f);let l=d(x-360),b=x+g(0,8);for(;l.agora<b;)m(l);t(y,l);let S={semente:11},C=new Map,w=({op:t,mesa:n,politica:r})=>{let i=t.agora-x;_.forEach(([e,n,r,a],s)=>{i===e&&C.set(s,o(t,r,a).id),i===n&&u(t,C.get(s))});let l=[];if(i%15!=0||c(t.agora)<7||c(t.agora)>=22)return l;for(let o of n.incidentes){if(o.nivel===0||o.assumido_por||[`canal-sem-venda`,`fila-cheia`,`sistema-mudo`].includes(o.detector)&&i>g(3,0)||s(S)>.3)continue;let n=h[o.id%2][0];a(o,`assumir`,n)||l.push(e(o,`assumir`,n,t.agora,r))}return l},T=g(3,13,30);n(y,T-g(0,8),w),y.run(`INSERT INTO silencio (detector, grupo, motivo, por, criado_em, ate) VALUES (?, ?, ?, ?, ?, ?)`,`estoque-divergente`,`Vitrine`,`Inventário em andamento`,`Lia Moura`,x+T,x+T+240),n(y,v-T,w)})}var b=`('baixa', 'media', 'alta', 'critica')`;function x(e){e.exec(`
CREATE TABLE IF NOT EXISTS pessoa (nome TEXT PRIMARY KEY, equipe TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS operacao (
  id INTEGER PRIMARY KEY CHECK (id = 1), agora INTEGER NOT NULL, estado TEXT NOT NULL CHECK (json_valid(estado))
);
CREATE TABLE IF NOT EXISTS politica (id INTEGER PRIMARY KEY CHECK (id = 1), conteudo TEXT NOT NULL CHECK (json_valid(conteudo)));
CREATE TABLE IF NOT EXISTS regra (
  detector TEXT PRIMARY KEY, ativo INTEGER NOT NULL CHECK (ativo IN (0, 1)), entra REAL NOT NULL, sai REAL NOT NULL, agrava REAL,
  gravidade TEXT NOT NULL CHECK (gravidade IN ${b}),
  abrir_apos INTEGER NOT NULL CHECK (abrir_apos BETWEEN 1 AND 12), resolver_apos INTEGER NOT NULL CHECK (resolver_apos BETWEEN 1 AND 12),
  CHECK (entra <> sai)
);
CREATE TABLE IF NOT EXISTS incidente (
  id INTEGER PRIMARY KEY, detector TEXT NOT NULL, chave TEXT NOT NULL, grupo TEXT NOT NULL, titulo TEXT NOT NULL, detalhe TEXT NOT NULL,
  estado TEXT NOT NULL CHECK (estado IN ('aberto', 'resolvido')), gravidade TEXT NOT NULL CHECK (gravidade IN ${b}),
  valor REAL NOT NULL, pior REAL NOT NULL, aberto_em INTEGER NOT NULL, visto_em INTEGER NOT NULL, resolvido_em INTEGER,
  reaberturas INTEGER NOT NULL CHECK (reaberturas >= 0),
  assumido_por TEXT REFERENCES pessoa(nome), assumido_ate INTEGER, adiado_ate INTEGER, lembrar INTEGER NOT NULL CHECK (lembrar IN (0, 1)),
  avisado TEXT CHECK (avisado IN ('baixa', 'media', 'alta', 'critica', 'resolvido')), escala_desde INTEGER,
  nivel INTEGER NOT NULL CHECK (nivel BETWEEN 0 AND 3),
  CHECK ((estado = 'resolvido') = (resolvido_em IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS um_aberto_por_impressao ON incidente (detector, chave) WHERE estado = 'aberto';
CREATE INDEX IF NOT EXISTS incidente_recente ON incidente (resolvido_em);
CREATE TABLE IF NOT EXISTS evento (
  id INTEGER PRIMARY KEY, incidente INTEGER NOT NULL REFERENCES incidente(id), em INTEGER NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('abriu', 'piorou', 'resolveu', 'reabriu', 'assumiu', 'soltou', 'adiou', 'voltou', 'avisou', 'escalou', 'anotou')),
  texto TEXT NOT NULL, autor TEXT REFERENCES pessoa(nome)
);
CREATE INDEX IF NOT EXISTS evento_do_incidente ON evento (incidente, id);
CREATE INDEX IF NOT EXISTS evento_no_tempo ON evento (em);
CREATE TABLE IF NOT EXISTS medida (
  incidente INTEGER NOT NULL REFERENCES incidente(id), em INTEGER NOT NULL, valor REAL NOT NULL, PRIMARY KEY (incidente, em)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS vigia (
  impressao TEXT PRIMARY KEY, ruins INTEGER NOT NULL CHECK (ruins >= 0), boas INTEGER NOT NULL CHECK (boas >= 0)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS silencio (
  id INTEGER PRIMARY KEY, detector TEXT NOT NULL, grupo TEXT, chave TEXT, motivo TEXT NOT NULL, por TEXT NOT NULL REFERENCES pessoa(nome),
  criado_em INTEGER NOT NULL, ate INTEGER NOT NULL, encerrado_em INTEGER,
  CHECK (ate > criado_em), CHECK (grupo IS NULL OR chave IS NULL)
);
CREATE TABLE IF NOT EXISTS grupo_avisado (grupo TEXT PRIMARY KEY, em INTEGER NOT NULL, seguidos INTEGER NOT NULL) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS aviso (
  id INTEGER PRIMARY KEY, em INTEGER NOT NULL, tipo TEXT NOT NULL CHECK (tipo IN ('novidade', 'escalada', 'resumo')),
  detector TEXT, grupo TEXT NOT NULL, gravidade TEXT CHECK (gravidade IN ${b}), titulo TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS aviso_no_tempo ON aviso (em);
CREATE TABLE IF NOT EXISTS aviso_item (
  aviso INTEGER NOT NULL REFERENCES aviso(id), incidente INTEGER NOT NULL REFERENCES incidente(id), motivo TEXT NOT NULL,
  PRIMARY KEY (aviso, incidente)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS entrega (
  aviso INTEGER NOT NULL REFERENCES aviso(id), equipe TEXT NOT NULL, canal TEXT NOT NULL, texto TEXT NOT NULL, PRIMARY KEY (aviso, equipe)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS pulso (
  detector TEXT NOT NULL, em INTEGER NOT NULL, estado TEXT NOT NULL CHECK (estado IN ('boa', 'meio', 'ruim', 'cego')),
  pressao REAL NOT NULL, leituras INTEGER NOT NULL, ruins INTEGER NOT NULL, nota TEXT NOT NULL, valor REAL, PRIMARY KEY (detector, em)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS contagem (
  hora INTEGER PRIMARY KEY, leituras INTEGER NOT NULL, ruins INTEGER NOT NULL, cegas INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS resumo (ate INTEGER PRIMARY KEY, conteudo TEXT NOT NULL CHECK (json_valid(conteudo)));
`)}export{x as criarTabelas,y as semear};