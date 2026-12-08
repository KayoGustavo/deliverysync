/* CONTROLLER · cadastro (itens do cardápio e ajustes) */
(function(){
  const A = DS.C.acoes, G = DS.C.mudancas, R = DS.C.Router, L = DS.V.Layout, St = DS.M.Store;
  const prod = id => DS.S.produtos.find(p => p.id === id);

  G.preco = async el => {
    const p = prod(el.dataset.id), v = parseFloat(el.value);
    if(p && v >= 0){ await St.salvarProduto(p.id, {preco:v}); p.preco = v; L.aviso('Preço atualizado'); }
    else if(p) el.value = p.preco.toFixed(2);
  };
  G.disp = async el => { const p = prod(el.dataset.id); await St.salvarProduto(p.id, {disponivel:el.checked}); p.disp = el.checked; };
  G.logo = el => {
    const f = el.files[0]; if(!f) return;
    if(f.size > 500 * 1024){ L.aviso('Imagem acima de 500 KB'); el.value = ''; return; }
    const rd = new FileReader();
    rd.onload = async () => { DS.S.rest.logo = rd.result; await St.salvarConfig(); R.conteudo(); R.menu(); };
    rd.readAsDataURL(f);
  };

  A.cor = async el => { DS.S.rest.cor = el.dataset.c; L.aplicaMarca(); R.conteudo(); R.menu(); await St.salvarConfig(); };
  A.tiraLogo = async () => { DS.S.rest.logo = ''; await St.salvarConfig(); R.conteudo(); R.menu(); };
  A.addEnt = async () => {
    const nome = document.getElementById('novoEnt').value.trim(); if(!nome) return;
    await St.adicionarEntregador(nome); R.conteudo();
  };
  A.rmEnt = async el => { await St.removerEntregador(el.dataset.id); R.conteudo(); };
})();
