/* CONTROLLER · pedidos (quadro da equipe) */
(function(){
  const A = DS.C.acoes, R = DS.C.Router, P = DS.M.Pedido, L = DS.V.Layout;

  A.filtro = el => { DS.S.filtro = el.dataset.f; R.conteudo(); };
  A.avanca = async el => { await P.avancar(el.dataset.id, el.dataset.to); R.tudo(); };
  A.despacha = async el => { await P.despachar(el.dataset.id, DS.S.sel[el.dataset.id]); R.tudo(); };
  A.querCancelar = el => { DS.S.cancel = el.dataset.id; R.conteudo(); };
  A.naoCancela = () => { DS.S.cancel = null; R.conteudo(); };
  A.cancela = async el => { await P.cancelar(el.dataset.id); DS.S.cancel = null; R.tudo(); L.aviso('Pedido cancelado'); };
})();
