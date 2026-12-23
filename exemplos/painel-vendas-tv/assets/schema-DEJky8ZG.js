import{a as e,d as t,l as n,r}from"./vendas-CzEphX6m.js";import{S as i,b as a,h as o,v as s,y as c}from"./metas-MC8iEZ2X.js";import{n as l}from"./tvs-3DmGRzjQ.js";var u=[[`Loja própria`,`#2fbf9b`,210,10],[`Mercadão`,`#5a9cf0`,190,10],[`Vitrine`,`#e8739b`,120,10],[`Praça Nova`,`#a686ee`,80,15]],d={"01-01":`Ano-Novo`,"04-21":`Tiradentes`,"05-01":`Dia do Trabalho`,"09-07":`Independência`,"10-12":`Feriado`,"11-02":`Finados`,"11-15":`República`,"11-20":`Consciência Negra`,"12-25":`Natal`};function f(f,p=Date.now(),m=l){f.get(`SELECT 1 FROM config`)||f.tx(()=>{f.run(`INSERT INTO config (id, loja, semente) VALUES (1, ?, ?)`,`Torra Clara`,2);let l=c(p).dia,h=s(`${i(a(l),-1)}-01`);u.forEach(([e,t,n,r],i)=>{f.run(`INSERT INTO canal (id, nome, cor, vendas_dia, limite_min, sincronizado_em) VALUES (?, ?, ?, ?, ?, ?)`,i+1,e,t,n,r,p)}),r(f,u.flatMap(([,,e],t)=>n(2,{id:t+1,vendasDia:e},h-1,p)).sort((e,t)=>e.em-t.em)),f.run(`UPDATE venda SET cancelada_em = em + 1800000 WHERE id % 61 = 0 AND em < ?`,p-18e5),[-1,0,1].forEach(e=>{let n=i(a(l),e);t(f,n,{faixas:[{nome:`Base`,valor:1e8+e*2e6,principal:!1},{nome:`Meta`,valor:115e6+e*2e6,principal:!0},{nome:`Super`,valor:13e7+e*2e6,principal:!1}],pesos:[50,100,100,100,100,100,70],especiais:o(n).flatMap(e=>{let t=d[e.slice(5)];return t?[{dia:e,peso:50,motivo:t}]:[]})})}),e(f,p);let g=(e,t,n)=>JSON.stringify([{id:`dia`,segundos:e},{id:`canais`,segundos:t},{id:`mes`,segundos:n}]);f.run(`INSERT INTO tv (nome, token, cenas) VALUES (?, ?, ?)`,`Escritório`,m(1),g(60,20,20)),f.run(`INSERT INTO tv (nome, token, cenas, volume, repouso_de, repouso_ate) VALUES (?, ?, ?, 0, 1320, 390)`,`Expedição`,m(2),g(30,30,30)),f.run(`INSERT INTO evento (tipo, em) VALUES ('config', ?)`,p)})}function p(e){e.exec(`
CREATE TABLE IF NOT EXISTS config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  loja TEXT NOT NULL,
  semente INTEGER NOT NULL,
  simulador INTEGER NOT NULL DEFAULT 1 CHECK (simulador IN (0, 1)),
  velocidade INTEGER NOT NULL DEFAULT 1 CHECK (velocidade BETWEEN 1 AND 20)
);
CREATE TABLE IF NOT EXISTS canal (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  cor TEXT NOT NULL,
  vendas_dia INTEGER NOT NULL CHECK (vendas_dia >= 0),
  limite_min INTEGER NOT NULL DEFAULT 10 CHECK (limite_min BETWEEN 1 AND 240),
  pausado INTEGER NOT NULL DEFAULT 0 CHECK (pausado IN (0, 1)),
  sincronizado_em INTEGER
);
CREATE TABLE IF NOT EXISTS venda (
  id INTEGER PRIMARY KEY,
  canal_id INTEGER NOT NULL REFERENCES canal(id),
  produto TEXT NOT NULL,
  cidade TEXT NOT NULL,
  valor INTEGER NOT NULL CHECK (valor > 0),
  em INTEGER NOT NULL,
  dia TEXT NOT NULL,
  minuto INTEGER NOT NULL CHECK (minuto BETWEEN 0 AND 1439),
  cancelada_em INTEGER
);
CREATE INDEX IF NOT EXISTS venda_dia ON venda (dia, canal_id, minuto, valor) WHERE cancelada_em IS NULL;
CREATE INDEX IF NOT EXISTS venda_em ON venda (em);
-- AUTOINCREMENT: o id é o cursor das TVs e não pode ser reaproveitado depois da limpeza.
CREATE TABLE IF NOT EXISTS evento (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL CHECK (tipo IN ('venda', 'cancelamento', 'meta', 'lote', 'config')),
  venda_id INTEGER REFERENCES venda(id),
  dados TEXT,
  em INTEGER NOT NULL,
  CHECK ((tipo IN ('venda', 'cancelamento')) = (venda_id IS NOT NULL))
);
CREATE TABLE IF NOT EXISTS mes (
  mes TEXT PRIMARY KEY CHECK (mes GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]'),
  pesos TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS faixa (
  mes TEXT NOT NULL REFERENCES mes(mes) ON DELETE CASCADE,
  ordem INTEGER NOT NULL,
  nome TEXT NOT NULL,
  valor INTEGER NOT NULL CHECK (valor > 0),
  principal INTEGER NOT NULL CHECK (principal IN (0, 1)),
  PRIMARY KEY (mes, ordem)
);
CREATE UNIQUE INDEX IF NOT EXISTS faixa_principal ON faixa (mes) WHERE principal = 1;
CREATE TABLE IF NOT EXISTS dia_especial (
  dia TEXT PRIMARY KEY,
  mes TEXT NOT NULL REFERENCES mes(mes) ON DELETE CASCADE,
  peso INTEGER NOT NULL CHECK (peso BETWEEN 0 AND 500),
  motivo TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS conquista (
  escopo TEXT NOT NULL CHECK (escopo IN ('dia', 'mes')),
  periodo TEXT NOT NULL,
  valor INTEGER NOT NULL,
  em INTEGER NOT NULL,
  PRIMARY KEY (escopo, periodo, valor)
);
CREATE TABLE IF NOT EXISTS tv (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  cenas TEXT NOT NULL,
  volume INTEGER NOT NULL DEFAULT 60 CHECK (volume BETWEEN 0 AND 100),
  antimarca INTEGER NOT NULL DEFAULT 1 CHECK (antimarca IN (0, 1)),
  repouso_de INTEGER CHECK (repouso_de BETWEEN 0 AND 1439),
  repouso_ate INTEGER CHECK (repouso_ate BETWEEN 0 AND 1439),
  vista_em INTEGER,
  CHECK ((repouso_de IS NULL) = (repouso_ate IS NULL))
);`)}export{p as criarTabelas,f as semear};