/* MODEL · Pedido
   Pedidos no Supabase. O cliente cria pelo cardápio (função criar_pedido, que calcula preço e total no
   servidor) e acompanha por um link com o código do pedido. A equipe vê tudo no painel e muda a etapa. */
DS.M.Pedido = (function(){
  const ATIVOS = ['Pendente','Em Preparo','Pronto','Em Rota'];
  const db = () => DS.M.Supa.cliente();
  const ok = r => DS.M.Supa.ok(r);

  const porId = id => DS.S.pedidos.find(p => p.id === id);
  const totalItens = p => p.itens.reduce((s, i) => s + i.qtd * i.preco, 0);
  const total = p => totalItens(p) + (p.tipo === 'Delivery' ? p.taxa : 0);
  const minutos = p => Math.max(0, Math.floor((Date.now() - p.criado) / DS.M.Store.MIN));

  // envia o carrinho ao banco. Devolve {id, numero, total}; id é o código usado no link de acompanhamento.
  async function criar(cart){
    const f = cart.form, ent = cart.modo === 'Entrega';
    const r = ok(await db().rpc('criar_pedido', {
      p_tipo:ent ? 'Delivery' : 'Mesa',
      p_mesa_id:ent ? null : cart.mesaSel,
      p_nome:f.nome.trim(), p_tel:f.tel.trim(), p_endereco:ent ? cart.endereco() : null,
      p_forma:f.forma,
      p_origem:DS.S.papel === 'funcionario' ? 'Balcão' : 'Cardápio',
      p_itens:cart.itens.map(i => ({pid:i.pid, qtd:i.qtd, obs:i.obs || '', ops:i.ops || []})),
      p_distancia_km:cart.km(),
      // só vai no modo "por bairro": assim o site continua funcionando mesmo se o banco ainda não tiver a migração
      ...(ent && DS.M.Bairro.ativo() ? {p_bairro:DS.M.Bairro.acha(f.bairro).nome} : {})
    }));
    return r.data;
  }

  async function mudaStatus(id, campos){
    ok(await db().from('pedidos').update(campos).eq('id', id));
    Object.assign(porId(id), campos.entregador_id !== undefined ? {entId:campos.entregador_id} : {}, {status:campos.status});
  }
  async function avancar(id, para){
    await mudaStatus(id, {status:para});
    // entrega paga entra no caixa por gatilho do banco; recarrega para mostrar no faturamento
    if(para === 'Entregue') await DS.M.Store.carregarEquipe();
  }
  const despachar = (id, entregadorId) => mudaStatus(id, {status:'Em Rota', entregador_id:entregadorId || (DS.S.entregadores[0] || {}).id || null});
  const cancelar = id => mudaStatus(id, {status:'Cancelado'});

  // Pix manual: a equipe confirma (ou desfaz) que o dinheiro caiu na conta
  async function confirmarPix(id, pago){
    ok(await db().from('pedidos').update({pix_pago_em:pago ? new Date().toISOString() : null}).eq('id', id));
    const p = porId(id); if(p) p.pixPago = pago;
  }

  // página pública do cliente: dados do pedido pelo código (sem login, sem telefone)
  async function acompanhar(id){
    const r = ok(await db().rpc('acompanhar_pedido', {p_id:id}));
    return r.data;
  }

  // cliente cancela o próprio pedido (o banco só deixa enquanto estiver Pendente)
  async function cancelarCliente(id){ ok(await db().rpc('cancelar_pedido_cliente', {p_id:id})); }

  // guarda no navegador o último pedido, para o botão "Meu pedido" do menu
  const CHAVE = 'deliverysync.ultimoPedido';
  function lembrar(id, numero){ try{ localStorage.setItem(CHAVE, JSON.stringify({id, numero})); }catch(e){} }
  function ultimo(){
    try{ const v = JSON.parse(localStorage.getItem(CHAVE) || 'null'); return v && /^[0-9a-f-]{36}$/i.test(v.id) ? v : null; }
    catch(e){ return null; }
  }

  const daMesa = m => DS.S.pedidos.filter(p => p.tipo === 'Mesa' && p.mesaId === m.id && !p.fechado && p.status !== 'Cancelado');
  const totalDaMesa = m => daMesa(m).reduce((s, p) => s + total(p), 0);
  const doStatus = (status, filtro) => DS.S.pedidos.filter(p => p.status === status && (filtro === 'todos' || p.tipo === filtro)).sort((a, b) => a.criado - b.criado);
  const concluidos = n => DS.S.pedidos.filter(p => p.status === 'Entregue' || p.status === 'Cancelado').sort((a, b) => b.criado - a.criado).slice(0, n);
  const novos = () => DS.S.pedidos.filter(p => p.status === 'Pendente').length;

  function indicadores(){
    const fat = DS.S.caixa.reduce((s, c) => s + c.valor, 0);
    return {
      faturamento:fat,
      andamento:DS.S.pedidos.filter(p => ATIVOS.includes(p.status)).length,
      ticket:DS.S.caixa.length ? fat / DS.S.caixa.length : 0,
      mesasOcupadas:DS.S.mesas.filter(m => m.status !== 'Livre').length
    };
  }

  return { porId, total, totalItens, minutos, criar, avancar, despachar, cancelar, confirmarPix, acompanhar, cancelarCliente, lembrar, ultimo, daMesa, totalDaMesa, doStatus, concluidos, novos, indicadores };
})();