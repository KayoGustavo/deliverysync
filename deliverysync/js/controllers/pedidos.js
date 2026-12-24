/* CONTROLLER · pedidos (quadro da equipe) */
(function(){
  const A = DS.C.acoes, R = DS.C.Router, P = DS.M.Pedido, L = DS.V.Layout;

  A.filtro = el => { DS.S.filtro = el.dataset.f; R.conteudo(); };
  A.avanca = async el => { await P.avancar(el.dataset.id, el.dataset.to); R.tudo(); };
  A.despacha = async el => { await P.despachar(el.dataset.id, DS.S.sel[el.dataset.id]); R.tudo(); };
  // comanda: abre a impressão do navegador só com a página da comanda (80 mm)
  A.imprimir = el => {
    const p = DS.S.pedidos.find(x => x.id === el.dataset.id); if(!p) return;
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.title = 'Comanda';
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    const d = f.contentDocument; d.open(); d.write(DS.V.Comanda.html(p)); d.close();
    const w = f.contentWindow;
    w.addEventListener('afterprint', () => setTimeout(() => f.remove(), 300));
    setTimeout(() => { w.focus(); w.print(); }, 200);
    setTimeout(() => f.remove(), 120000);
  };
  // loja aberta / fechada / seguir horário (vale na hora; o banco recusa pedido do cardápio quando fechada)
  A.lojaModo = async el => {
    const l = DS.S.rest.loja, antes = l.modo; l.modo = el.dataset.m;
    try{
      await DS.M.Store.salvarLoja();
      L.aviso(l.modo === 'aberta' ? 'Loja aberta' : l.modo === 'fechada' ? 'Loja fechada' : 'Seguindo o horário de funcionamento');
    }catch(e){ l.modo = antes; L.aviso(e.message); }
    R.conteudo();
  };
  A.pixConfirma = async el => { await P.confirmarPix(el.dataset.id, true); R.conteudo(); L.aviso('Pix confirmado'); };
  A.pixDesfaz = async el => { await P.confirmarPix(el.dataset.id, false); R.conteudo(); L.aviso('Pix marcado como não pago'); };
  A.querCancelar = el => { DS.S.cancel = el.dataset.id; R.conteudo(); };
  A.naoCancela = () => { DS.S.cancel = null; R.conteudo(); };
  A.cancela = async el => { await P.cancelar(el.dataset.id); DS.S.cancel = null; R.tudo(); L.aviso('Pedido cancelado'); };
})();