import{F as e,P as t,m as n,s as r}from"./mesclar-B-N3LcWd.js";import{a as i,c as a,i as o,m as s,p as c,r as l,s as u,t as d,u as f}from"./servicos-CHX16sFx.js";var p=t=>{let n=`999999${String(t).padStart(3,`0`)}`;return n+e(n)},m=(e,n=`0001`)=>e+n+t(e+n),h=(e,t)=>m(`999999${String(e).padStart(2,`0`)}`,t),g=`Adélia Quintanilha|Amaro Lustosa|Anselmo Figueiró|Benedita Couraça|Bento Vilarinho|Caetana Moscoso|Cícero Alvarenga|Clarice Montanha|Dalva Pimentel|Davi Sertório|Diná Carvalhal|Eloá Bittencourt|Ernesto Paiol|Estela Marinheiro|Fabrício Loureiro|Flora Itaparica|Gaspar Mendonça|Gilda Serpa|Heitor Cascais|Helena Boaventura|Iara Castanheira|Inácio Ribeira|Janaína Pedreira|Joaquim Tavora|Jurema Salgueiro|Laerte Bonfim|Lídia Arantes|Luzia Campestre|Manoel Trigueiro|Matilde Aroeira|Moacir Lagoa|Nádia Figueira|Noel Pitangueira|Odete Varanda|Olavo Cerqueira|Perla Montenegro|Quitéria Sampaio|Raul Jequitibá|Rosa Ventania|Rute Marmeleiro|Samuel Cordilheira|Selma Outeiro|Teodoro Lamego|Ubirajara Fontes|Valquíria Neves|Vicente Alambique|Xisto Barbacena|Yolanda Porto|Zélia Mirante`.split(`|`),_=`Papel Aurora Distribuidora Ltda|Papel Aurora|fornecedor;Grafite & Cor Materiais Artísticos Ltda|Grafite & Cor|fornecedor;Colégio Horizonte Azul Ltda|Horizonte Azul|cliente;Encadernadora Lombada Firme ME|Lombada Firme|fornecedor,cliente;Livraria Página Virada Ltda|Página Virada|cliente;Tintas Nanquim do Vale Ltda|Nanquim do Vale|fornecedor;Escritório Balancete Contábil Ltda|Balancete|cliente;Rota Sul Transportes Ltda|Rota Sul|transportador;Expresso Serra Mansa Ltda|Serra Mansa|transportador;Clipes e Cia Atacado Ltda|Clipes e Cia|fornecedor;Estúdio Traço Livre ME|Traço Livre|cliente,parceiro;Ateliê Origami da Praça ME|Origami da Praça|cliente;Carimbos Ponto Final Ltda|Ponto Final|fornecedor;Oficina de Letras Itacolomi Ltda|Itacolomi|parceiro`.split(`;`),v=[[`São Paulo`,`SP`,`01000`,`Rua das Resmas`,`Centro`,`11`],[`Campinas`,`SP`,`13000`,`Avenida do Papel`,`Vila Nova`,`19`],[`Curitiba`,`PR`,`80000`,`Rua do Estojo`,`Batel`,`41`],[`Porto Alegre`,`RS`,`90000`,`Rua da Aquarela`,`Floresta`,`51`],[`Belo Horizonte`,`MG`,`30000`,`Rua do Caderno`,`Savassi`,`31`],[`Joinville`,`SC`,`89200`,`Rua do Compasso`,`América`,`47`],[`Niterói`,`RJ`,`24000`,`Travessa do Giz`,`Icaraí`,`21`]],y=[`atacado`,`escola`,`revista`,`prazo 30`,`retira na loja`,`newsletter`,`feira 2026`];function b(t,b=new Date){if(t.get(`SELECT 1 FROM contato LIMIT 1`))return;let x=20261,S=e=>(x=(x*0x41c64e6d+12345)%0x80000000,Math.floor(x/0x80000000*e)),C=(e,t=14)=>{let n=new Date(b.getTime()-e*864e5);return n.setUTCHours(t,S(60),0,0),n>b?b:n},w=1,T=e=>`(${e}) 90000-${String(w++).padStart(4,`0`)}`,E=e=>`${e.normalize(`NFD`).replace(/[\u0300-\u036f]/g,``).toLowerCase().replace(/[^a-z]+/g,`.`)}@example.com`,D=e=>({...structuredClone(n),papeis:[`cliente`],...e}),O=(e,t=``)=>{let n=v[e%v.length];return{rotulo:t,cep:`${n[2]}${String(100+S(800)).padStart(3,`0`)}`,logradouro:n[3],numero:String(10+S(900)),complemento:``,bairro:n[4],cidade:n[0],uf:n[1]}};t.tx(()=>{let n={},x=(e,r,i)=>n[e]=l(t,C(r),D({nome:e,...i}));x(`Abigail Albuquerque Prado`,610,{documento:`999.999.900-`+e(`999999900`),papeis:[`cliente`,`parceiro`],etiquetas:[`atacado`,`feira 2026`,`newsletter`],observacao:`Prefere retirar às quintas. Compra papel de aquarela para as oficinas.`,emails:[{valor:`abigail.prado@example.com`,rotulo:`pessoal`},{valor:`oficina.abigail@example.com`,rotulo:`ateliê`}],telefones:[{valor:`(11) 90000-0090`,rotulo:`celular`}],enderecos:[{rotulo:`casa`,cep:`01000-120`,logradouro:`Rua das Resmas`,numero:`148`,complemento:`apto 32`,bairro:`Centro`,cidade:`São Paulo`,uf:`SP`},{rotulo:`ateliê`,cep:`01000-455`,logradouro:`Largo do Pincel`,numero:`9`,complemento:``,bairro:`Centro`,cidade:`São Paulo`,uf:`SP`}]}),x(`Abigail Prado`,95,{emails:[{valor:`abigail.prado@example.com`,rotulo:``}],telefones:[{valor:`011 90000 0090`,rotulo:`whatsapp`}],etiquetas:[`escola`],enderecos:[]}),g.forEach((e,t)=>{let n=v[t%v.length];x(e,40+S(700),{documento:t%6==5?``:p(t+1),emails:t%9==8?[]:[{valor:E(e),rotulo:``}],telefones:[{valor:T(n[5]),rotulo:`celular`}],enderecos:t%5==4?[]:[O(t)],etiquetas:t%3?[y[S(y.length)]]:[],papeis:t%13==12?[`cliente`,`parceiro`]:[`cliente`],guardarAte:t%7==3?new Date(b.getTime()+(300+S(1200))*864e5).toISOString().slice(0,10):``})});let w={SP:`110.042.490.114`,PR:`123.45678-50`,RS:`224/3658792`,SC:`251.040.852`};_.forEach((e,t)=>{let[n=``,r=``,i=``]=e.split(`|`),a=O(t,`sede`);x(n,200+S(600),{documento:t===0?`11.222.333/0001-81`:t===1?`12.ABC.345/01DE-35`:t===2?`12.345.678/0001-95`:t%5==4?m(`EXEMPL${String(t).padStart(2,`0`)}`):h(t),fantasia:r,papeis:i.split(`,`),ie:w[a.uf]??`ISENTO`,ieUf:w[a.uf]?a.uf:``,emails:[{valor:`contato@${r.normalize(`NFD`).replace(/[\u0300-\u036f]/g,``).toLowerCase().replace(/[^a-z]/g,``)}.example.com`,rotulo:`geral`}],telefones:[{valor:T(v[t%v.length][5]),rotulo:`comercial`}],enderecos:[a],etiquetas:i.includes(`fornecedor`)?[`prazo 30`]:[]})});let k=e=>s(t,n[e]).ficha;x(`Tiago Souza Meirelles`,320,{documento:p(80),telefones:[{valor:T(`11`),rotulo:``}],emails:[{valor:`tiago.meirelles@example.com`,rotulo:``}],enderecos:[O(0)],etiquetas:[`revista`]}),x(`Thiago Sousa Meireles`,21,{telefones:[{valor:`(41) 90000-0201`,rotulo:``}],emails:[{valor:`tiago.meirelles+promo@example.com`,rotulo:``}]}),x(`Meirelles, Tiago`,12,{telefones:k(`Tiago Souza Meirelles`).telefones}),x(`Aurora Distribuidora de Papel`,60,{tipo:`PJ`,papeis:[`fornecedor`],telefones:k(`Papel Aurora Distribuidora Ltda`).telefones,emails:[{valor:`vendas@papelaurora.example.com`,rotulo:`vendas`}],etiquetas:[`atacado`]}),x(`Colégio Horizonte Azul Unidade Norte`,150,{tipo:`PJ`,fantasia:`Horizonte Azul`,documento:m(`12345678`,`0002`),emails:k(`Colégio Horizonte Azul Ltda`).emails,enderecos:[O(2,`unidade`)],etiquetas:[`escola`]}),x(`Joaquim Távora`,33,{emails:[{valor:`jtavora@example.com`,rotulo:``}],telefones:[{valor:`(31) 90000-0202`,rotulo:``}]}),x(`Helena Boa Ventura`,8,{telefones:k(`Helena Boaventura`).telefones,etiquetas:[`retira na loja`]}),x(`Livraria Pagina Virada`,5,{tipo:`PJ`,papeis:[`cliente`,`parceiro`],emails:k(`Livraria Página Virada Ltda`).emails,telefones:[{valor:`(41) 3000-0044`,rotulo:`loja`}]}),x(`Rosa Ventania`,70,{telefones:[{valor:`(47) 90000-0203`,rotulo:``}],enderecos:[O(5)]}),x(`Rosana Ventania`,69,{telefones:k(`Rosa Ventania`).telefones}),i(t,C(30),n[`Rosa Ventania`],n[`Rosana Ventania`]),x(`Manuel Trigueiro`,48,{emails:[{valor:`manoel.trigueiro@example.com`,rotulo:``}],telefones:[{valor:`(11) 90000-0204`,rotulo:`trabalho`}],etiquetas:[`prazo 30`]});let[A,j]=[s(t,n[`Manoel Trigueiro`]),s(t,n[`Manuel Trigueiro`])];f(t,C(9),{vencedorId:A.id,perdedorId:j.id,versoes:{[A.id]:A.versao,[j.id]:j.versao},escolhas:r(A.ficha,j.ficha),fora:{}});let M=s(t,n[`Abigail Albuquerque Prado`]);u(t,C(41),M.id,M.versao,{...M.ficha,documento:void 0,telefones:[...M.ficha.telefones,{valor:`(11) 3000-0190`,rotulo:`ateliê`}]}),c(t,C(80),n[`Xisto Barbacena`],`arquivado`),x(`Lourival Extinto`,400,{documento:p(90),emails:[{valor:`lourival@example.com`,rotulo:``}],enderecos:[O(3)]}),o(t,C(26),n[`Gilda Serpa`],`ATD-0031`),d(t,C(17),n[`Lourival Extinto`],`ATD-0034`),a(t,C(3),{arquivo:`feira-escolar.csv`,existentes:`completar`,csv:`Nome;Documento;E-mail;Celular;Cidade;UF;Tags
Brígida Tamoio;${p(61)};brigida.tamoio@example.com;(11) 90000-0301;São Paulo;SP;feira 2026
Otávio Peçanha;${p(62)};otavio.pecanha@example.com;(11) 90000-0302;Osasco;SP;feira 2026
Dalva Pimentel;${p(9)};dalva.feira@example.com;;;;feira 2026
Wanda Capibaribe;${p(63)};wanda@example;(11) 90000-0304;São Paulo;SP;feira 2026`})})}function x(e){e.exec(`
  PRAGMA secure_delete = ON;
  CREATE TABLE IF NOT EXISTS contato (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo TEXT NOT NULL CHECK (tipo IN ('PF','PJ')),
    nome TEXT NOT NULL CHECK (nome <> ''),
    letra TEXT NOT NULL,
    fantasia TEXT NOT NULL DEFAULT '',
    documento TEXT NOT NULL DEFAULT '' CHECK (documento = '' OR length(documento) = CASE tipo WHEN 'PF' THEN 11 ELSE 14 END),
    ie TEXT NOT NULL DEFAULT '', ie_uf TEXT NOT NULL DEFAULT '',
    observacao TEXT NOT NULL DEFAULT '',
    guardar_ate TEXT NOT NULL DEFAULT '',
    busca TEXT NOT NULL,
    situacao TEXT NOT NULL DEFAULT 'ativo' CHECK (situacao IN ('ativo','arquivado','mesclado','anonimizado')),
    mesclado_em INTEGER REFERENCES contato(id),
    versao INTEGER NOT NULL DEFAULT 1,
    criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL,
    CHECK ((situacao = 'mesclado') = (mesclado_em IS NOT NULL)), CHECK (mesclado_em <> id)
  );
  CREATE INDEX IF NOT EXISTS contato_documento ON contato(documento) WHERE documento <> '';
  CREATE INDEX IF NOT EXISTS contato_lista ON contato(situacao, busca);
  CREATE INDEX IF NOT EXISTS contato_mesclado ON contato(mesclado_em) WHERE mesclado_em IS NOT NULL;
  CREATE TABLE IF NOT EXISTS papel (
    contato_id INTEGER NOT NULL REFERENCES contato(id), papel TEXT NOT NULL CHECK (papel IN ('cliente','fornecedor','transportador','parceiro')),
    PRIMARY KEY (contato_id, papel)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS etiqueta (contato_id INTEGER NOT NULL REFERENCES contato(id), ordem INTEGER NOT NULL, etiqueta TEXT NOT NULL, PRIMARY KEY (contato_id, etiqueta)) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS etiqueta_nome ON etiqueta(etiqueta);
  CREATE TABLE IF NOT EXISTS meio (
    contato_id INTEGER NOT NULL REFERENCES contato(id), tipo TEXT NOT NULL CHECK (tipo IN ('email','telefone')), ordem INTEGER NOT NULL,
    valor TEXT NOT NULL, rotulo TEXT NOT NULL DEFAULT '', PRIMARY KEY (contato_id, tipo, valor)
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS meio_valor ON meio(valor);
  CREATE TABLE IF NOT EXISTS endereco (
    contato_id INTEGER NOT NULL REFERENCES contato(id), ordem INTEGER NOT NULL, rotulo TEXT NOT NULL, cep TEXT NOT NULL, logradouro TEXT NOT NULL, numero TEXT NOT NULL,
    complemento TEXT NOT NULL, bairro TEXT NOT NULL, cidade TEXT NOT NULL, uf TEXT NOT NULL, PRIMARY KEY (contato_id, ordem)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS evento (
    id INTEGER PRIMARY KEY AUTOINCREMENT, contato_id INTEGER NOT NULL REFERENCES contato(id), quando TEXT NOT NULL,
    texto TEXT NOT NULL, mudancas TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(mudancas))
  );
  CREATE INDEX IF NOT EXISTS evento_contato ON evento(contato_id, id);
  CREATE TABLE IF NOT EXISTS mesclagem (
    id INTEGER PRIMARY KEY AUTOINCREMENT, vencedor_id INTEGER NOT NULL REFERENCES contato(id), perdedor_id INTEGER NOT NULL REFERENCES contato(id), quando TEXT NOT NULL,
    antes TEXT, depois TEXT, desfeita_em TEXT, expurgada_em TEXT,
    CHECK (vencedor_id <> perdedor_id), CHECK ((antes IS NULL) = (depois IS NULL)), CHECK (antes IS NOT NULL OR desfeita_em IS NOT NULL OR expurgada_em IS NOT NULL)
  );
  CREATE UNIQUE INDEX IF NOT EXISTS mesclagem_viva ON mesclagem(perdedor_id) WHERE desfeita_em IS NULL;
  CREATE INDEX IF NOT EXISTS mesclagem_vencedor ON mesclagem(vencedor_id);
  CREATE TABLE IF NOT EXISTS descarte (
    a_id INTEGER NOT NULL REFERENCES contato(id), b_id INTEGER NOT NULL REFERENCES contato(id), quando TEXT NOT NULL, PRIMARY KEY (a_id, b_id), CHECK (a_id < b_id)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS importacao (
    id INTEGER PRIMARY KEY, arquivo TEXT NOT NULL, quando TEXT NOT NULL, criados INTEGER NOT NULL, completados INTEGER NOT NULL, ignorados INTEGER NOT NULL, erros INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS pedido_titular (
    id INTEGER PRIMARY KEY, contato_id INTEGER NOT NULL REFERENCES contato(id), tipo TEXT NOT NULL CHECK (tipo IN ('exportação','anonimização')), quando TEXT NOT NULL, protocolo TEXT NOT NULL DEFAULT ''
  );`)}export{x as criarTabelas,b as semear};