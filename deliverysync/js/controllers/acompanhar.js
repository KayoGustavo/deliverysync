/* CONTROLLER · acompanhar
   Página pública ?pedido=CÓDIGO. Busca o pedido e se mantém atualizada de dois jeitos:
   1) Realtime: o banco avisa no canal "pedido:<código>" quando a etapa muda (atualiza na hora);
   2) a cada 20 s consulta de novo, caso o aviso em tempo real se perca (aba em segundo plano, rede instável). */
DS.C.Acompanhar = (function(){
  const R = DS.C.Router;
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let canal = null, timer = null;

  async function atualizar(forca){
    const a = DS.S.acomp, antes = JSON.stringify([a.dados, a.erro, a.carregando]);
    try{
      a.dados = await DS.M.Pedido.acompanhar(a.id);
      a.erro = a.dados ? '' : 'Não encontramos este pedido.';
      if(a.dados && a.dados.restaurante.cor){ DS.S.rest.cor = a.dados.restaurante.cor; DS.V.Layout.aplicaMarca(); }
    }catch(e){ if(!a.dados) a.erro = e.message; }
    a.carregando = false;
    R.topo();
    // a consulta a cada 20 s só redesenha quando algo mudou (não atrapalha quem está copiando o código Pix)
    if(forca === true || antes !== JSON.stringify([a.dados, a.erro, a.carregando])) R.conteudo();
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
    await atualizar(true);
  };

  // Pix copia e cola (página do cliente e fechamento da conta na mesa)
  A.pixCopiar = async el => {
    const code = el.dataset.code || '', L = DS.V.Layout;
    try{ await navigator.clipboard.writeText(code); L.aviso('Código Pix copiado'); return; }catch(e){}
    const i = el.parentElement.querySelector('.pix-code');
    if(i){ i.focus(); i.select(); try{ if(document.execCommand('copy')){ L.aviso('Código Pix copiado'); return; } }catch(e){} }
    L.aviso('Toque no campo, segure e escolha Copiar');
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