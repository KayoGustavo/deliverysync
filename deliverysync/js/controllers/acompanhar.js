/* CONTROLLER · acompanhar
   Página pública ?pedido=CÓDIGO. Busca o pedido e se mantém atualizada de dois jeitos:
   1) Realtime: o banco avisa no canal "pedido:<código>" quando a etapa muda (atualiza na hora);
   2) a cada 20 s consulta de novo, caso o aviso em tempo real se perca (aba em segundo plano, rede instável). */
DS.C.Acompanhar = (function(){
  const R = DS.C.Router;
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let canal = null, timer = null;

  async function atualizar(){
    const a = DS.S.acomp;
    try{
      a.dados = await DS.M.Pedido.acompanhar(a.id);
      a.erro = a.dados ? '' : 'Não encontramos este pedido.';
      if(a.dados && a.dados.restaurante.cor){ DS.S.rest.cor = a.dados.restaurante.cor; DS.V.Layout.aplicaMarca(); }
    }catch(e){ if(!a.dados) a.erro = e.message; }
    a.carregando = false;
    R.topo(); R.conteudo();
  }

  const A = DS.C.acoes;
  A.pedirCancelar = () => { const a = DS.S.acomp; a.confirmando = true; a.erroCancel = ''; R.conteudo(); };
  A.naoCancelar = () => { DS.S.acomp.confirmando = false; R.conteudo(); };
  A.cancelarMeu = async () => {
    const a = DS.S.acomp; if(a.cancelando) return;
    a.cancelando = true; a.erroCancel = ''; R.conteudo();
    try{ await DS.M.Pedido.cancelarCliente(a.id); }
    catch(e){ a.erroCancel = e.message; }
    a.cancelando = false; a.confirmando = false;
    await atualizar();
  };

  function iniciar(id){
    const a = DS.S.acomp;
    a.id = id;
    if(!UUID.test(id)){ a.carregando = false; a.erro = 'O código deste pedido não é válido.'; R.tudo(); return; }
    R.tudo();
    atualizar();
    canal = DS.M.Supa.cliente().channel('pedido:' + id)
      .on('broadcast', {event:'status'}, () => atualizar())
      .subscribe(status => {
        const aoVivo = status === 'SUBSCRIBED';
        if(a.aoVivo !== aoVivo){ a.aoVivo = aoVivo; R.conteudo(); }
      });
    timer = setInterval(atualizar, 20000);
  }

  return { iniciar };
})();