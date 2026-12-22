/* CONTROLLER · mesas */
(function(){
  const A = DS.C.acoes, R = DS.C.Router, M = DS.M.Mesa, L = DS.V.Layout;
  const brl = DS.V.H.brl;

  A.abreMesa = async el => { await M.abrir(el.dataset.id); R.tudo(); };
  A.pedeConta = async el => { await M.pedirConta(el.dataset.id); DS.S.comanda = el.dataset.id; R.conteudo(); };
  A.liberaMesa = async el => { await M.liberar(el.dataset.id); R.conteudo(); };
  A.comanda = el => {
    DS.S.comanda = el.dataset.id || null; R.conteudo();
    const c = document.getElementById('comanda'); if(c) c.scrollIntoView({behavior:'smooth', block:'nearest'});
  };
  A.fechaConta = async el => {
    const numero = M.porId(el.dataset.id).numero;
    const total = await M.fecharConta(el.dataset.id, DS.S.servico, DS.S.formaConta);
    DS.S.comanda = null; R.tudo(); L.aviso('Mesa ' + numero + ' fechada: ' + brl(total));
  };
  DS.C.mudancas.servico = el => { DS.S.servico = el.checked; R.conteudo(); };
  DS.C.mudancas.formaConta = el => { DS.S.formaConta = el.value; R.conteudo(); };   // com Pix, aparece o QR Code da conta
})();