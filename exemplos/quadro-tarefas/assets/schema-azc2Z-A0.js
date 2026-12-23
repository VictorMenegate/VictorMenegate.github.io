import{D as e,N as t,j as n}from"./filtros-DC0KoaQq.js";import{a as r,f as i,i as a,l as o,m as s,n as c,t as l}from"./estrutura-BJsjLeoO.js";var u=[[`Helena Prado`,`helena`,`roxo`,`dono`],[`Caio Brandt`,`caio`,`azul`,`membro`],[`Lívia Sarto`,`livia`,`rosa`,`membro`],[`Otto Lacerda`,`otto`,`laranja`,`membro`],[`Ravi Nunes`,`ravi`,`verde`,`colaborador`],[`Nina Falcão`,`nina`,`ciano`,`leitor`]],[d,f,p,m,h]=[1,2,3,4,5],g=[{k:`ponto`,s:4,t:`Assinar contrato do ponto`,por:d,resp:[d],p:4,fim:-24,area:`Obra`,prev:12,gasto:15},{k:`planta`,s:4,t:`Aprovar planta do salão`,por:d,resp:[f],p:3,fim:-15,area:`Obra`,prev:20,gasto:18,espera:[`ponto`],forn:`Traço Livre Arquitetura`},{k:`marca`,s:4,t:`Escolher fachada e letreiro`,por:p,resp:[p],p:2,fim:-9,area:`Divulgação`,prev:8,gasto:6},{k:`eletrica`,s:2,t:`Refazer elétrica do balcão`,por:f,resp:[f,m],p:4,ini:-6,fim:-1,area:`Obra`,prev:40,gasto:31,espera:[`planta`],forn:`Faísca Instalações`,desc:`Circuito próprio de 220 V para a máquina de espresso e outro para os moinhos.
O quadro novo precisa ficar acessível pelo estoque.`,check:[`Quadro novo`,`Circuito da máquina`,`Circuito dos moinhos`,`Tomadas do salão`,`Laudo assinado`],feitos:3,sub:[[`Comprar disjuntores`,4],[`Passar cabos do salão`,2],[`Medir a carga final`,1]]},{k:`baristas`,s:2,t:`Entrevistar baristas`,por:d,resp:[d,p],p:3,ini:-4,fim:3,area:`Equipe`,prev:16,gasto:9,check:[`Triagem`,`Primeira conversa`,`Prova de xícara`],feitos:2,desc:`Três vagas: abertura, tarde e fim de semana.`},{k:`menu`,s:2,t:`Fechar cardápio de estreia`,por:p,resp:[p],p:3,ini:-3,fim:5,area:`Cardápio`,prev:24,gasto:10,check:[`Cafés`,`Salgados`,`Doces`,`Preços`],feitos:1},{k:`moveis`,s:2,t:`Receber balcão e bancadas`,por:f,resp:[m],p:2,ini:0,fim:6,area:`Obra`,prev:6,gasto:1,forn:`Oficina Pinhal`},{k:`maquina`,s:1,t:`Instalar máquina de espresso`,por:f,resp:[m],p:4,ini:2,fim:4,area:`Obra`,prev:10,espera:[`eletrica`],forn:`Vapor & Cia`,desc:`O técnico só vem com o laudo da elétrica em mãos.`},{k:`treino`,s:1,t:`Treinar equipe na máquina`,por:d,resp:[p,h],p:3,ini:7,fim:11,area:`Equipe`,prev:30,espera:[`maquina`,`baristas`],check:[`Extração`,`Vaporização`,`Limpeza diária`]},{k:`vistoria`,s:1,t:`Passar na vistoria sanitária`,por:d,resp:[d],p:4,fim:9,area:`Obra`,prev:6,espera:[`maquina`]},{k:`fotos`,s:1,t:`Fotografar o cardápio`,por:p,resp:[h],p:1,fim:8,area:`Divulgação`,prev:8,espera:[`menu`]},{k:`site`,s:3,t:`Página da nova loja`,por:p,resp:[h],p:2,ini:-5,fim:1,area:`Divulgação`,prev:14,gasto:13,check:[`Mapa e horário`,`Fotos`,`Texto`,`Versão de celular`],feitos:4},{k:`uniforme`,s:3,t:`Aprovar uniformes`,por:d,resp:[p],p:1,fim:2,area:`Equipe`,prev:4,gasto:3,forn:`Ateliê Linha Dupla`},{k:`inaugura`,s:1,t:`Abrir as portas`,por:d,resp:[d,f,p],p:4,fim:14,area:`Divulgação`,prev:12,espera:[`treino`,`vistoria`,`site`]},{k:`degusta`,s:0,t:`Noite de degustação para vizinhos`,por:p,resp:[],area:`Divulgação`,prev:6},{k:`fidel`,s:0,t:`Cartão fidelidade entre as duas lojas`,por:f,resp:[f],p:1,area:`Divulgação`,prev:20},{k:`bike`,s:0,t:`Paraciclo na calçada`,por:h,resp:[h],area:`Obra`}],_=[{k:`v1`,s:2,t:`Ficha técnica do cold brew`,por:p,resp:[p],p:2,fim:-6},{k:`v2`,s:1,t:`Testar limonada de café`,por:p,resp:[p,h],p:2,ini:-2,fim:2,check:[`Receita A`,`Receita B`,`Nota da equipe`],feitos:1},{k:`v3`,s:0,t:`Orçar copos de 400 ml`,por:m,resp:[m],p:1,fim:6},{k:`v4`,s:0,t:`Atualizar quadro de preços`,por:f,resp:[f],p:3,fim:9,espera:[`v2`,`v3`]}],v=[{k:`c1`,s:2,t:`Kit de grãos para presente`,por:p,resp:[p],p:3,fim:-8},{k:`c2`,s:1,t:`E-mail de agradecimento do ano`,por:p,resp:[h],p:2,ini:-1,fim:4},{k:`c3`,s:0,t:`Roteiro do vídeo de inauguração`,por:p,resp:[p],p:2,fim:7},{k:`c4`,s:0,t:`Avisar a imprensa do bairro`,por:d,resp:[d],p:2,fim:10,espera:[`site`]}],y=[{k:`m1`,s:1,t:`Trocar borracha da geladeira 2`,por:m,resp:[m],p:3,fim:0},{k:`m2`,s:0,t:`Calibrar moinhos`,por:m,resp:[m],p:2,fim:5},{k:`m3`,s:2,t:`Limpar caixa de gordura`,por:m,resp:[m],p:2,fim:-3}],b=[[`eletrica`,f,50,`O quadro novo chegou. @otto consegue acompanhar o eletricista amanhã cedo?`],[`eletrica`,m,47,`Consigo sim, abro a loja às 7h.`],[`eletrica`,f,5,`@helena o laudo atrasa um dia. A máquina só entra depois dele, então já avisei o técnico.`],[`menu`,p,28,`Rascunho com 14 itens. @helena prefere abrir com menos doces?`],[`menu`,d,26,`Menos doces e mais opções sem leite, @livia.`],[`site`,h,9,`Pronta para revisão, @livia. Falta só confirmar o horário de domingo.`],[`baristas`,p,3,`Duas candidatas foram muito bem na prova de xícara. Marquei a última conversa para quinta.`],[`uniforme`,p,22,`O avental verde ficou melhor que o preto. @helena aprova?`]];function x(p,m=new Date){if(p.get(`SELECT 1 FROM usuario LIMIT 1`))return;let h=t=>n(e(m),t),x=e=>new Date(m.getTime()-e*36e5);p.tx(()=>{for(let[e,t,n,r]of u)p.run(`INSERT INTO usuario (nome, apelido, email, cor, papel) VALUES (?, ?, ?, ?, ?)`,e,t,`${t}@example.com`,n,r);let e=(e,n)=>({db:p,eu:p.get(`SELECT * FROM usuario WHERE id = ?`,e),agora:x(n),matriz:t}),n=e(d,900);for(let[e,t]of[[`Operação`,`laranja`],[`Marketing`,`rosa`]])p.run(`INSERT INTO espaco (nome, cor) VALUES (?, ?)`,e,t);let m=c(n,1,`Nova loja`);p.run(`DELETE FROM status WHERE lista_id = ?`,m),[[`Ideias`,`cinza`,`aberto`,null],[`A fazer`,`azul`,`aberto`,null],[`Fazendo`,`laranja`,`andamento`,3],[`Revisão`,`roxo`,`andamento`,null],[`Feito`,`verde`,`feito`,null]].forEach(([e,t,n,r],i)=>p.run(`INSERT INTO status (lista_id, nome, cor, tipo, limite, rank) VALUES (?, ?, ?, ?, ?, ?)`,m,e,t,n,r,`AKUek`.charAt(i)));let S=l(n,m,`selecao`,{nome:`Área`,opcoes:[{nome:`Obra`,cor:`laranja`},{nome:`Equipe`,cor:`ciano`},{nome:`Cardápio`,cor:`verde`},{nome:`Divulgação`,cor:`rosa`}]}),C={Obra:`o1`,Equipe:`o2`,Cardápio:`o3`,Divulgação:`o4`},w=l(n,m,`numero`,{nome:`Previsto`,unidade:`h`}),T=l(n,m,`numero`,{nome:`Gasto`,unidade:`h`});l(n,m,`formula`,{nome:`Saldo`,unidade:`h`,formula:`[Previsto] - SOMA([Gasto]; 0)`}),l(n,m,`formula`,{nome:`Ritmo`,formula:`SE([Status] = "Feito"; "Entregue"; SE(VAZIO([Prazo]); ""; SE([Saldo] < 0; "Estourou"; SE([Prazo] < HOJE(); "Atrasada"; SE([Prazo] - HOJE() <= 3; "Na reta final"; "No prazo")))))`});let E=l(n,m,`texto`,{nome:`Fornecedor`}),D=[[m,g],[c(n,1,`Manutenção`),y],[c(n,2,`Cardápio de verão`),_],[c(n,2,`Fim de ano`),v]],O=new Map,k=800;for(let[t,n]of D){let a=s(p,t);for(let o of n){k-=9;let n=e(o.por,k),s=r(n,t,{titulo:o.t},{descricao:o.desc??``,prioridade:o.p??0,inicio:o.ini===void 0?null:h(o.ini),prazo:o.fim===void 0?null:h(o.fim),responsaveis:o.resp,dependencias:(o.espera??[]).map(e=>O.get(e)),checklist:(o.check??[]).map((e,t)=>({id:t+1,texto:e,feito:t<(o.feitos??0)})),...o.area?{[`campo:${S}`]:C[o.area]}:{},...o.prev?{[`campo:${w}`]:o.prev}:{},...o.gasto?{[`campo:${T}`]:o.gasto}:{},...o.forn?{[`campo:${E}`]:o.forn}:{}});O.set(o.k,s),o.s>0&&i(e(o.resp[0]??o.por,k-5),[{id:s,patch:{status_id:a[o.s].id}}],{resumo:`Moveu “${o.t}” para ${a[o.s].nome}`,acao:`comentar`});for(let[n,i]of o.sub??[])r(e(o.por,k-6),t,{titulo:n,pai_id:s,status_id:a[i].id},{responsaveis:[o.resp[0]]})}}for(let[t,n,r,i]of b)a(e(n,r),O.get(t),i);i(e(f,4),[{id:O.get(`eletrica`),patch:{prazo:h(-1),prioridade:3}}],{resumo:`Mudou “Refazer elétrica do balcão”`}),o(e(f,4),`desfazer`);let A=(e,t,n,r=null)=>p.run(`INSERT INTO visao (lista_id, dono_id, nome, modo, filtro, ordem, compartilhada) VALUES (?, ?, ?, ?, ?, ?, 1)`,m,d,e,t,JSON.stringify({juncao:`e`,condicoes:n}),r&&JSON.stringify(r));A(`Minhas`,`quadro`,[{campo:`responsavel`,op:`um_de`,valor:[`eu`]}]),A(`Presas`,`quadro`,[{campo:`bloqueio`,op:`um_de`,valor:[`esperando`]}]),A(`Obra por prazo`,`lista`,[{campo:`campo:${S}`,op:`um_de`,valor:[`o1`]}],{campo:`prazo`,dir:1}),p.run(`UPDATE aviso SET lido = 1 WHERE criado_em < ?`,x(48).toISOString())})}function S(e){e.exec(`
CREATE TABLE IF NOT EXISTS usuario (
  id INTEGER PRIMARY KEY, nome TEXT NOT NULL, apelido TEXT NOT NULL UNIQUE, email TEXT NOT NULL UNIQUE, cor TEXT NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('dono','membro','colaborador','leitor'))
);
CREATE TABLE IF NOT EXISTS permissao (
  papel TEXT NOT NULL, acao TEXT NOT NULL, nivel TEXT NOT NULL CHECK (nivel IN ('nao','suas','todas')), PRIMARY KEY (papel, acao)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS espaco (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, cor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS lista (id INTEGER PRIMARY KEY, espaco_id INTEGER NOT NULL REFERENCES espaco(id), nome TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS lista_espaco ON lista(espaco_id);
CREATE TABLE IF NOT EXISTS status (
  id INTEGER PRIMARY KEY, lista_id INTEGER NOT NULL REFERENCES lista(id) ON DELETE CASCADE, nome TEXT NOT NULL, cor TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('aberto','andamento','feito')), limite INTEGER CHECK (limite > 0), rank TEXT NOT NULL,
  UNIQUE (id, lista_id)
);
CREATE INDEX IF NOT EXISTS status_lista ON status(lista_id, rank);
CREATE TABLE IF NOT EXISTS campo (
  id INTEGER PRIMARY KEY, lista_id INTEGER NOT NULL REFERENCES lista(id) ON DELETE CASCADE, nome TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('texto','numero','data','selecao','formula')),
  opcoes TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(opcoes)), unidade TEXT NOT NULL DEFAULT '', formula TEXT NOT NULL DEFAULT '', rank TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS campo_lista ON campo(lista_id, rank);
CREATE TABLE IF NOT EXISTS tarefa (
  id INTEGER PRIMARY KEY, lista_id INTEGER NOT NULL REFERENCES lista(id) ON DELETE CASCADE, status_id INTEGER NOT NULL,
  pai_id INTEGER REFERENCES tarefa(id) ON DELETE CASCADE CHECK (pai_id <> id),
  titulo TEXT NOT NULL CHECK (titulo <> ''), descricao TEXT NOT NULL DEFAULT '', prioridade INTEGER NOT NULL DEFAULT 0 CHECK (prioridade BETWEEN 0 AND 4),
  inicio TEXT, prazo TEXT CHECK (inicio IS NULL OR prazo IS NULL OR inicio <= prazo), rank TEXT NOT NULL,
  checklist TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(checklist)), busca TEXT NOT NULL DEFAULT '',
  criador_id INTEGER NOT NULL REFERENCES usuario(id), criada_em TEXT NOT NULL, concluida_em TEXT,
  excluida INTEGER NOT NULL DEFAULT 0 CHECK (excluida IN (0,1)),
  FOREIGN KEY (status_id, lista_id) REFERENCES status(id, lista_id)
);
CREATE INDEX IF NOT EXISTS tarefa_coluna ON tarefa(lista_id, status_id, rank);
CREATE INDEX IF NOT EXISTS tarefa_pai ON tarefa(pai_id);
CREATE TABLE IF NOT EXISTS responsavel (
  tarefa_id INTEGER NOT NULL REFERENCES tarefa(id) ON DELETE CASCADE, usuario_id INTEGER NOT NULL REFERENCES usuario(id), PRIMARY KEY (tarefa_id, usuario_id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS dependencia (
  tarefa_id INTEGER NOT NULL REFERENCES tarefa(id) ON DELETE CASCADE, depende_de INTEGER NOT NULL REFERENCES tarefa(id) ON DELETE CASCADE,
  PRIMARY KEY (tarefa_id, depende_de), CHECK (tarefa_id <> depende_de)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS dependencia_inversa ON dependencia(depende_de);
CREATE TABLE IF NOT EXISTS valor (
  tarefa_id INTEGER NOT NULL REFERENCES tarefa(id) ON DELETE CASCADE, campo_id INTEGER NOT NULL REFERENCES campo(id) ON DELETE CASCADE,
  valor TEXT NOT NULL CHECK (json_valid(valor)), PRIMARY KEY (tarefa_id, campo_id)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS comentario (
  id INTEGER PRIMARY KEY, tarefa_id INTEGER NOT NULL REFERENCES tarefa(id) ON DELETE CASCADE, autor_id INTEGER NOT NULL REFERENCES usuario(id),
  texto TEXT NOT NULL, busca TEXT NOT NULL, criado_em TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS comentario_tarefa ON comentario(tarefa_id);
CREATE TABLE IF NOT EXISTS operacao (
  id INTEGER PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuario(id), quando TEXT NOT NULL, resumo TEXT NOT NULL,
  desfaz_id INTEGER REFERENCES operacao(id) ON DELETE CASCADE, desfeita INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS operacao_usuario ON operacao(usuario_id, id);
CREATE TABLE IF NOT EXISTS mudanca (
  operacao_id INTEGER NOT NULL REFERENCES operacao(id) ON DELETE CASCADE, tarefa_id INTEGER NOT NULL REFERENCES tarefa(id) ON DELETE CASCADE,
  campo TEXT NOT NULL, antes TEXT NOT NULL, depois TEXT NOT NULL, PRIMARY KEY (operacao_id, tarefa_id, campo)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS mudanca_tarefa ON mudanca(tarefa_id);
CREATE TABLE IF NOT EXISTS visao (
  id INTEGER PRIMARY KEY, lista_id INTEGER NOT NULL REFERENCES lista(id) ON DELETE CASCADE, dono_id INTEGER NOT NULL REFERENCES usuario(id),
  nome TEXT NOT NULL, modo TEXT NOT NULL CHECK (modo IN ('quadro','lista','calendario')),
  filtro TEXT NOT NULL CHECK (json_valid(filtro)), ordem TEXT CHECK (json_valid(ordem)), compartilhada INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS visao_lista ON visao(lista_id);
CREATE TABLE IF NOT EXISTS aviso (
  id INTEGER PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuario(id), autor_id INTEGER NOT NULL REFERENCES usuario(id),
  tarefa_id INTEGER NOT NULL REFERENCES tarefa(id) ON DELETE CASCADE, operacao_id INTEGER REFERENCES operacao(id) ON DELETE CASCADE,
  comentario_id INTEGER REFERENCES comentario(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('mencao','comentario','atribuida','liberada')), criado_em TEXT NOT NULL, lido INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS aviso_caixa ON aviso(usuario_id, lido, id);
`)}export{S as criarTabelas,x as semear};