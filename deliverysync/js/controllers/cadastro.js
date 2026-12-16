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
  // CEP do restaurante: preenche rua, bairro e cidade
  let cepBusca = false, cepUltimo = '';
  async function buscaCepRest(forca){
    const f = DS.S.rest.end, c = DS.M.Cep.so(f.cep);
    if(c.length !== 8 || cepBusca || (!forca && cepUltimo === c)) return;
    cepBusca = true; L.aviso('Buscando o CEP…');
    try{
      const r = await DS.M.Cep.buscar(c);
      Object.assign(f, {rua:r.rua || f.rua, bairro:r.bairro || f.bairro, cidade:r.cidade, uf:r.uf});
      cepUltimo = c; await St.salvarConfig();
    }catch(e){ L.aviso(e.message); }
    cepBusca = false; R.conteudo();
    const n = document.getElementById('r-num'); if(n) n.focus();
  }
  A.buscaCepRest = () => buscaCepRest(true);
  G.cepRest = el => { DS.S.rest.end.cep = DS.M.Cep.fmt(el.value); el.value = DS.S.rest.end.cep; return buscaCepRest(false); };

  // acha o restaurante no mapa e guarda latitude e longitude para o cálculo do frete
  A.localizar = async () => {
    const f = DS.S.rest.end, F = DS.M.Frete;
    if(!(f.rua.trim() && f.num.trim() && f.cidade.trim())){ L.aviso('Preencha rua, número e cidade do restaurante'); return; }
    if(!F.temChave()){ L.aviso('Falta a chave do mapa em js/models/frete.js'); return; }
    L.aviso('Procurando no mapa…');
    const g = await F.geocodeEndereco(DS.M.Cep.paraMapa(f));
    if(!g){ L.aviso('Não encontrei esse endereço. Confira rua, número e cidade.'); return; }
    DS.S.rest.lat = Math.round(g.lat * 1e6) / 1e6; DS.S.rest.lon = Math.round(g.lon * 1e6) / 1e6;
    f.loc = F.norm(DS.M.Cep.compor(f)); f.rotulo = g.label;
    await St.salvarConfig(); R.conteudo(); L.aviso('Local salvo: ' + g.label);
  };
  A.addEnt = async () => {
    const nome = document.getElementById('novoEnt').value.trim(); if(!nome) return;
    await St.adicionarEntregador(nome); R.conteudo();
  };
  A.rmEnt = async el => { await St.removerEntregador(el.dataset.id); R.conteudo(); };
})();