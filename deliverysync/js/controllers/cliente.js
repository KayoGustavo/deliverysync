/* CONTROLLER · cliente
   Cardápio, carrinho e finalização do pedido. A equipe usa as mesmas ações em "Novo pedido". */
(function(){
  const A = DS.C.acoes, R = DS.C.Router, Cart = DS.M.Carrinho, L = DS.V.Layout;
  const $ = s => document.querySelector(s);
  const prod = id => DS.S.produtos.find(p => p.id === id);

  A.abreCarrinho = () => { R.gaveta(); document.body.classList.remove('nav-open'); document.body.classList.add('cart-open'); };
  A.cat = el => { R.fecha(); const t = document.getElementById('cat-' + el.dataset.id); if(t) t.scrollIntoView({behavior:'smooth'}); };

  A.add = el => {
    const p = prod(el.dataset.id); if(!p || !p.disp) return;
    Cart.adicionar(p); R.carrinho(); L.aviso(p.nome + ' adicionado');
  };
  A.mais = el => { Cart.mais(+el.dataset.i); R.carrinho(); };
  A.menos = el => { Cart.menos(+el.dataset.i); R.carrinho(); };
  A.modo = el => { Cart.modo = el.dataset.m; Cart.err = ''; R.gaveta(); };
  A.forma = el => { Cart.form.forma = el.dataset.f; R.gaveta(); };
  A.outro = () => { Cart.enviado = null; R.gaveta(); R.fecha(); };

  // cliente: grava o pedido no banco e mostra o link de acompanhamento
  A.finalizar = async () => {
    if(Cart.enviando) return;
    const erro = Cart.valida(false);
    if(erro){ Cart.err = erro; R.gaveta(); return; }
    Cart.enviando = true; Cart.err = ''; R.gaveta();
    try{
      const r = await DS.M.Pedido.criar(Cart);
      Cart.enviado = {id:r.id, numero:r.numero, link:DS.M.Whats.linkAcompanhamento(r.id), pedido:{
        id:r.id, numero:r.numero, tipo:Cart.modo === 'Entrega' ? 'Delivery' : 'Mesa', mesaId:Cart.mesaSel,
        cliente:Cart.form.nome.trim(), tel:Cart.form.tel, end:Cart.form.end.trim(), forma:Cart.form.forma,
        taxa:Cart.taxa(), itens:Cart.itens.map(i => ({qtd:i.qtd, nome:i.nome, preco:i.preco, obs:i.obs}))}};
      Cart.esvaziaItens();
    }catch(e){ Cart.err = e.message; }
    Cart.enviando = false;
    R.carrinho();
  };

  // equipe: registra pedido de balcão
  A.registrar = async () => {
    if(Cart.enviando) return;
    const erro = Cart.valida(true);
    if(erro){ Cart.err = erro; R.gaveta(); return; }
    Cart.enviando = true; R.gaveta();
    try{
      const r = await DS.M.Pedido.criar(Cart);
      Cart.zera(); R.fecha(); L.aviso('Pedido #' + r.numero + ' registrado');
      await DS.M.Store.carregarEquipe(); R.irPara('#pedidos'); R.tudo();
    }catch(e){ Cart.enviando = false; Cart.err = e.message; R.gaveta(); }
  };

  A.copiaLink = async el => {
    try{ await navigator.clipboard.writeText(el.dataset.link); L.aviso('Link copiado'); }
    catch(e){ L.aviso('Toque no campo do link e copie'); }
  };

  DS.C.cliente = { filtraBusca(q){
    q = q.trim().toLowerCase(); let algum = false;
    document.querySelectorAll('#lista .item').forEach(el => { const ok = !q || el.dataset.busca.includes(q); el.hidden = !ok; if(ok) algum = true; });
    document.querySelectorAll('#lista .cat').forEach(c => { c.hidden = !c.querySelector('.item:not([hidden])'); });
    const n = $('#semResultado'); if(n) n.hidden = algum;
  } };
})();