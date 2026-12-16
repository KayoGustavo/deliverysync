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
    rest:{nome:'Restaurante', cor:'#FF6B00', taxa:0, preparo:30, banner:'', logo:'', whats:'', freteModo:'fixo', kmIncluso:2, porKm:1.5, raioMax:10, lat:null, lon:null, end:endVazio()},
    categorias:[], produtos:[], mesas:[], entregadores:[], pedidos:[], caixa:[]
  });

  // ---------- linhas do banco -> objetos que as views já conhecem ----------
  const num = (v, d) => v == null ? d : Number(v);
  const deConfig = r => ({nome:r.nome, cor:r.cor, taxa:Number(r.taxa), preparo:Number(r.preparo), banner:r.banner || '', logo:r.logo || '', whats:r.whats || '',
    freteModo:r.frete_modo || 'fixo', kmIncluso:num(r.frete_km_incluso, 2), porKm:num(r.frete_por_km, 1.5), raioMax:num(r.frete_raio_max, 10),
    lat:num(r.lat, null), lon:num(r.lon, null), end:Object.assign(endVazio(), r.endereco || {})});
  const deProduto = r => ({id:r.id, cat:r.categoria_id, nome:r.nome, desc:r.descricao || '', preco:Number(r.preco), disp:r.disponivel});
  const deMesa = r => ({id:r.id, numero:r.numero, status:r.status, desde:r.aberta_em ? Date.parse(r.aberta_em) : null});
  const dePedido = r => ({
    id:r.id, numero:r.numero, tipo:r.tipo, mesaId:r.mesa_id, cliente:r.cliente_nome || '', tel:r.cliente_tel || '', end:r.endereco || '',
    status:r.status, itens:r.itens || [], taxa:Number(r.taxa_entrega), km:num(r.distancia_km, null), forma:r.forma_pagamento, criado:Date.parse(r.criado_em),
    fechado:r.fechado, pago:r.pago, origem:r.origem, entId:r.entregador_id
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
    DS.S.categorias = rs[1].data.map(c => ({id:c.id, nome:c.nome}));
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
    ok(await db().from('config_restaurante').update({
      nome:r.nome, cor:r.cor, banner:r.banner, logo:r.logo, whats:DS.M.Whats.numero(r.whats), taxa:r.taxa, preparo:r.preparo,
      frete_modo:r.freteModo, frete_km_incluso:r.kmIncluso, frete_por_km:r.porKm, frete_raio_max:Math.max(0.1, r.raioMax), lat:r.lat, lon:r.lon, endereco:r.end
    }).eq('id', 1));
  }
  function salvarConfigAgendado(){   // campos de texto: espera a pessoa parar de digitar
    clearTimeout(tCfg);
    tCfg = setTimeout(() => salvarConfig().catch(e => hooks.aoErro(e.message)), 700);
  }
  async function salvarProduto(id, campos){ ok(await db().from('produtos').update(campos).eq('id', id)); }
  async function adicionarEntregador(nome){
    const r = ok(await db().from('entregadores').insert({nome}).select().single());
    DS.S.entregadores.push({id:r.data.id, nome:r.data.nome});
  }
  async function removerEntregador(id){
    ok(await db().from('entregadores').delete().eq('id', id));
    DS.S.entregadores = DS.S.entregadores.filter(e => e.id !== id);
  }

  return { MIN, hooks, iniciar, entrar, sair, carregarEquipe, salvarConfig, salvarConfigAgendado, salvarProduto, adicionarEntregador, removerEntregador };
})();