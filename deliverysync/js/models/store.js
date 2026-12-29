/* MODEL · Store
   Dono do estado do sistema (DS.S). Os dados vivem no Supabase:
   - qualquer visitante lê o restaurante, o cardápio e as mesas;
   - só a equipe (login por e-mail e senha) lê pedidos, caixa e entregadores, e recebe novidades em tempo real. */
window.DS = window.DS || { M:{}, V:{}, C:{} };

DS.M.Store = (function(){
  const MIN = 60000;
  const db = () => DS.M.Supa.cliente();
  const ok = r => DS.M.Supa.ok(r);
  const hooks = { aoMudar(){}, aoNovoPedido(){}, aoErro(){} };   // a tela se pendura aqui (ver app.js)

  const tela = () => ({
    papel:'cliente', filtro:'todos', sel:{}, cancel:null, comanda:null, servico:true, formaConta:'Cartão', som:false,
    email:'', senha:'', loginErr:'', entrando:false,
    acomp:{id:null, dados:null, erro:'', carregando:true, aoVivo:false}
  });
  const endVazio = () => ({cep:'', rua:'', num:'', comp:'', bairro:'', cidade:'', uf:'', loc:'', rotulo:''});
  const vazio = () => ({
    rest:{nome:'Restaurante', cor:'#FF6B00', taxa:0, preparo:30, banner:'', logo:'', whats:'', freteModo:'fixo', bairros:[], kmIncluso:2, porKm:1.5, raioMax:10, lat:null, lon:null, end:endVazio(), pix:{chave:'', nome:'', cidade:''}, loja:{modo:'aberta', horarios:DS.M.Loja.padrao(), fuso:'America/Sao_Paulo'}},
    categorias:[], produtos:[], mesas:[], entregadores:[], pedidos:[], caixa:[]
  });

  // ---------- linhas do banco -> objetos que as views já conhecem ----------
  const num = (v, d) => v == null ? d : Number(v);
  const deConfig = r => ({nome:r.nome, cor:r.cor, taxa:Number(r.taxa), preparo:Number(r.preparo), banner:r.banner || '', logo:r.logo || '', whats:r.whats || '',
    freteModo:r.frete_modo || 'fixo', bairros:DS.M.Bairro.doBanco(r.frete_bairros), kmIncluso:num(r.frete_km_incluso, 2), porKm:num(r.frete_por_km, 1.5), raioMax:num(r.frete_raio_max, 10),
    lat:num(r.lat, null), lon:num(r.lon, null), end:Object.assign(endVazio(), r.endereco || {}),
    pix:{chave:r.pix_chave || '', nome:r.pix_nome || '', cidade:r.pix_cidade || ''},
    loja:{modo:r.loja_modo || 'aberta', horarios:Array.isArray(r.horarios) && r.horarios.length === 7 ? r.horarios : DS.M.Loja.padrao(), fuso:r.fuso || 'America/Sao_Paulo'}});
  const deProduto = r => ({id:r.id, cat:r.categoria_id, nome:r.nome, desc:r.descricao || '', preco:Number(r.preco), disp:r.disponivel, img:r.imagem || '', ord:Number(r.ordem) || 0, ops:Array.isArray(r.opcoes) ? r.opcoes : []});
  const deMesa = r => ({id:r.id, numero:r.numero, status:r.status, desde:r.aberta_em ? Date.parse(r.aberta_em) : null});
  const dePedido = r => ({
    id:r.id, numero:r.numero, tipo:r.tipo, mesaId:r.mesa_id, cliente:r.cliente_nome || '', tel:r.cliente_tel || '', end:r.endereco || '',
    status:r.status, itens:r.itens || [], taxa:Number(r.taxa_entrega), km:num(r.distancia_km, null), forma:r.forma_pagamento, criado:Date.parse(r.criado_em),
    fechado:r.fechado, pago:r.pago, pixPago:!!r.pix_pago_em, origem:r.origem, entId:r.entregador_id
  });
  const deCaixa = r => ({valor:Number(r.valor), forma:r.forma, quando:Date.parse(r.quando), ref:r.ref});

  const inicioDoDia = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.toISOString(); };

  // ---------- leitura ----------
  async function carregarPublico(){
    const rs = await Promise.all([
      db().from('config_restaurante').select('*').eq('id', 1).maybeSingle(),
      db().from('categorias').select('*').order('ordem').order('nome'),
      db().from('produtos').select('*').order('ordem').order('nome'),
      db().from('mesas').select('*').order('numero')
    ]);
    rs.forEach(ok);
    if(rs[0].data) DS.S.rest = deConfig(rs[0].data);
    DS.S.categorias = rs[1].data.map(c => ({id:c.id, nome:c.nome, ord:Number(c.ordem) || 0}));
    DS.S.produtos = rs[2].data.map(deProduto);
    DS.S.mesas = rs[3].data.map(deMesa);
  }

  async function carregarEquipe(){
    const rs = await Promise.all([
      db().from('entregadores').select('*').order('nome'),
      db().from('pedidos').select('*').order('criado_em', {ascending:false}).limit(300),
      db().from('caixa').select('*').gte('quando', inicioDoDia()).order('quando'),
      db().from('mesas').select('*').order('numero')
    ]);
    rs.forEach(ok);
    DS.S.entregadores = rs[0].data.map(e => ({id:e.id, nome:e.nome}));
    DS.S.pedidos = rs[1].data.map(dePedido);
    DS.S.caixa = rs[2].data.map(deCaixa);
    DS.S.mesas = rs[3].data.map(deMesa);
  }

  // ---------- tempo real (equipe) ----------
  let canal = null, tRecarga = null;
  function recarregarAgendado(){
    clearTimeout(tRecarga);
    tRecarga = setTimeout(async () => {
      try{ await carregarEquipe(); hooks.aoMudar(); }catch(e){ hooks.aoErro(e.message); }
    }, 250);
  }
  function assinarEquipe(){
    desassinar();
    canal = db().channel('equipe')
      .on('postgres_changes', {event:'*', schema:'public', table:'pedidos'}, p => {
        if(p.eventType === 'INSERT') hooks.aoNovoPedido(p.new);
        recarregarAgendado();
      })
      .on('postgres_changes', {event:'*', schema:'public', table:'mesas'}, recarregarAgendado)
      .subscribe();
  }
  function desassinar(){ if(canal){ db().removeChannel(canal); canal = null; } }

  // ---------- sessão da equipe ----------
  async function ehFuncionario(){ const r = ok(await db().rpc('sou_funcionario')); return r.data === true; }

  async function iniciar(opcoes){
    DS.S = Object.assign(vazio(), tela());
    await carregarPublico();
    if(opcoes && opcoes.publico) return;                 // página de acompanhamento não precisa de sessão
    const s = await db().auth.getSession();
    if(s.data && s.data.session && await ehFuncionario()){
      DS.S.papel = 'funcionario';
      await carregarEquipe();
      assinarEquipe();
    }
  }

  async function entrar(email, senha){
    const r = await db().auth.signInWithPassword({email:String(email).trim(), password:senha});
    if(r.error) throw new Error('E-mail ou senha incorretos.');
    if(!await ehFuncionario()){ await db().auth.signOut(); throw new Error('Este usuário não faz parte da equipe.'); }
    DS.S.papel = 'funcionario';
    await carregarEquipe();
    assinarEquipe();
  }

  async function sair(){
    desassinar();
    await db().auth.signOut();
    DS.S.papel = 'cliente'; DS.S.pedidos = []; DS.S.caixa = []; DS.S.entregadores = [];
  }

  // ---------- escrita da equipe ----------
  let tCfg = null;
  async function salvarConfig(){
    const r = DS.S.rest;
    const dados = {
      nome:r.nome, cor:r.cor, banner:r.banner, logo:r.logo, whats:DS.M.Whats.numero(r.whats), taxa:r.taxa, preparo:r.preparo,
      frete_modo:r.freteModo, frete_km_incluso:r.kmIncluso, frete_por_km:r.porKm, frete_raio_max:Math.max(0.1, r.raioMax), lat:r.lat, lon:r.lon, endereco:r.end
    };
    // a lista de bairros só vai junto quando é usada (assim o site novo não quebra num banco que ainda não rodou a migração)
    if(r.freteModo === 'bairro' || r.bairros.length) dados.frete_bairros = DS.M.Bairro.paraSalvar(r.bairros);
    ok(await db().from('config_restaurante').update(dados).eq('id', 1));
  }
  // Loja aberta/fechada e horário: grava na hora (são poucos cliques, e o efeito precisa ser imediato)
  async function salvarLoja(){
    const l = DS.S.rest.loja;
    ok(await db().from('config_restaurante').update({loja_modo:l.modo, horarios:l.horarios}).eq('id', 1));
  }
  // o cliente com a página aberta precisa saber se a loja abriu/fechou (a equipe pode mudar na hora)
  async function atualizaLoja(){
    const r = ok(await db().from('config_restaurante').select('loja_modo,horarios,fuso').eq('id', 1).maybeSingle()).data;
    if(r) DS.S.rest.loja = {modo:r.loja_modo || 'aberta', horarios:Array.isArray(r.horarios) && r.horarios.length === 7 ? r.horarios : DS.M.Loja.padrao(), fuso:r.fuso || 'America/Sao_Paulo'};
  }
  // Pix manual: chave e dados do recebedor. Fica fora do salvarConfig para só gravar o que foi conferido.
  async function salvarPix(pix){
    ok(await db().from('config_restaurante').update({pix_chave:pix.chave, pix_nome:pix.nome, pix_cidade:pix.cidade}).eq('id', 1));
    DS.S.rest.pix = {chave:pix.chave, nome:pix.nome, cidade:pix.cidade};
  }
  function salvarConfigAgendado(){   // campos de texto: espera a pessoa parar de digitar
    clearTimeout(tCfg);
    tCfg = setTimeout(() => { tCfg = null; salvarConfig().catch(e => hooks.aoErro(e.message)); }, 700);
  }
  // se a pessoa sair da aba antes dos 700 ms, grava na hora o que estava pendente
  function salvarPendente(){
    if(!tCfg) return;
    clearTimeout(tCfg); tCfg = null;
    salvarConfig().catch(e => hooks.aoErro(e.message));
  }
  async function salvarProduto(id, campos){ ok(await db().from('produtos').update(campos).eq('id', id)); }

  // ---- edição do cardápio (só a equipe: o banco recusa qualquer outra pessoa) ----
  const doProd = r => deProduto(r);
  const ordena = (a, b) => a.ord - b.ord || a.nome.localeCompare(b.nome);
  const noFim = lista => lista.reduce((m, x) => Math.max(m, x.ord), 0) + 1;
  const linha = c => ({categoria_id:c.cat, nome:c.nome.trim(), descricao:c.desc.trim(), preco:c.preco, disponivel:c.disp, imagem:c.img || null, opcoes:c.ops || []});

  async function criarProduto(c){
    const ord = noFim(DS.S.produtos.filter(p => p.cat === c.cat));
    const r = ok(await db().from('produtos').insert(Object.assign(linha(c), {ordem:ord})).select().single());
    const p = doProd(r.data); DS.S.produtos.push(p); DS.S.produtos.sort(ordena); return p;
  }
  async function atualizarProduto(id, c){
    const p = DS.S.produtos.find(x => x.id === id); if(!p) throw new Error('Item não encontrado.');
    const campos = linha(c);
    if(c.cat !== p.cat) campos.ordem = noFim(DS.S.produtos.filter(x => x.cat === c.cat));   // mudou de categoria: vai para o fim
    ok(await db().from('produtos').update(campos).eq('id', id));
    Object.assign(p, {cat:c.cat, nome:c.nome.trim(), desc:c.desc.trim(), preco:c.preco, disp:c.disp, img:c.img || '', ops:c.ops || []});
    if(campos.ordem != null) p.ord = campos.ordem;
    DS.S.produtos.sort(ordena); return p;
  }
  async function excluirProduto(id){
    ok(await db().from('produtos').delete().eq('id', id));   // pedidos antigos guardam nome e preço, então não são afetados
    DS.S.produtos = DS.S.produtos.filter(p => p.id !== id);
  }
  async function criarCategoria(nome){
    const r = ok(await db().from('categorias').insert({nome:nome.trim(), ordem:noFim(DS.S.categorias)}).select().single());
    DS.S.categorias.push({id:r.data.id, nome:r.data.nome, ord:Number(r.data.ordem) || 0});
  }
  async function renomearCategoria(id, nome){
    ok(await db().from('categorias').update({nome:nome.trim()}).eq('id', id));
    DS.S.categorias.find(c => c.id === id).nome = nome.trim();
  }
  async function excluirCategoria(id){
    if(DS.S.produtos.some(p => p.cat === id)) throw new Error('Mova ou exclua os itens desta categoria antes.');
    ok(await db().from('categorias').delete().eq('id', id));
    DS.S.categorias = DS.S.categorias.filter(c => c.id !== id);
  }
  // troca o item de lugar com o vizinho (dir = -1 sobe, +1 desce) e renumera o grupo inteiro
  async function mover(tipo, id, dir){
    const prod = tipo === 'produtos', arr = prod ? DS.S.produtos : DS.S.categorias, x = arr.find(i => i.id === id);
    const grupo = (prod ? arr.filter(i => i.cat === x.cat) : arr.slice()).sort(ordena2);
    const i = grupo.indexOf(x), j = i + dir; if(j < 0 || j >= grupo.length) return false;
    grupo.splice(j, 0, grupo.splice(i, 1)[0]);
    for(let k = 0; k < grupo.length; k++){
      const n = k + 1; if(grupo[k].ord === n) continue;
      ok(await db().from(tipo === 'produtos' ? 'produtos' : 'categorias').update({ordem:n}).eq('id', grupo[k].id)); grupo[k].ord = n;
    }
    arr.sort(prod ? ordena : ordena2); return true;
  }
  const ordena2 = (a, b) => a.ord - b.ord || (a.nome || '').localeCompare(b.nome || '');

  // fotos: pasta pública "cardapio" no Storage do Supabase
  const PASTA = 'cardapio', MARCA = '/storage/v1/object/public/' + PASTA + '/';
  async function enviarImagem(blob){
    const nome = 'p/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
    const r = await db().storage.from(PASTA).upload(nome, blob, {contentType:'image/jpeg', upsert:false});
    if(r.error) throw new Error(/size|exceed|large/i.test(r.error.message || '') ? 'A foto é grande demais.' : 'Não consegui enviar a foto. ' + (r.error.message || ''));
    return db().storage.from(PASTA).getPublicUrl(nome).data.publicUrl;
  }
  async function apagarImagem(url){   // só apaga o que é nosso; falha aqui não atrapalha nada
    const i = String(url || '').indexOf(MARCA); if(i < 0) return;
    try{ await db().storage.from(PASTA).remove([url.slice(i + MARCA.length)]); }catch(e){}
  }

  async function adicionarEntregador(nome){
    const r = ok(await db().from('entregadores').insert({nome}).select().single());
    DS.S.entregadores.push({id:r.data.id, nome:r.data.nome});
  }
  async function removerEntregador(id){
    ok(await db().from('entregadores').delete().eq('id', id));
    DS.S.entregadores = DS.S.entregadores.filter(e => e.id !== id);
  }

  return { MIN, hooks, iniciar, entrar, sair, carregarEquipe, salvarConfig, salvarLoja, atualizaLoja, salvarPix, salvarConfigAgendado, salvarPendente, salvarProduto, criarProduto, atualizarProduto, excluirProduto, criarCategoria, renomearCategoria, excluirCategoria, mover, enviarImagem, apagarImagem, adicionarEntregador, removerEntregador };
})();