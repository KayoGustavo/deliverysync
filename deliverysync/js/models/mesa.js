/* MODEL · Mesa
   Estado das mesas do salão (tabela mesas) e fechamento de conta (função fechar_conta no banco). */
DS.M.Mesa = (function(){
  const db = () => DS.M.Supa.cliente();
  const ok = r => DS.M.Supa.ok(r);
  const porId = id => DS.S.mesas.find(m => m.id === id);

  async function muda(id, status){
    const agora = new Date().toISOString();
    ok(await db().from('mesas').update({status, aberta_em:status === 'Livre' ? null : (porId(id).desde ? new Date(porId(id).desde).toISOString() : agora)}).eq('id', id));
    const m = porId(id); m.status = status; m.desde = status === 'Livre' ? null : (m.desde || Date.now());
  }
  const abrir = id => muda(id, 'Ocupada');
  const pedirConta = id => muda(id, 'Aguardando Conta');
  const liberar = id => muda(id, 'Livre');

  // soma os pedidos da mesa (com 10% opcional), lança no caixa e libera a mesa. Tudo no servidor. Devolve o total.
  async function fecharConta(id, comServico, forma){
    const r = ok(await db().rpc('fechar_conta', {p_mesa_id:id, p_servico:comServico, p_forma:forma}));
    await DS.M.Store.carregarEquipe();
    return Number(r.data);
  }

  return { porId, abrir, pedirConta, liberar, fecharConta };
})();
