/* CONTROLLER · cliente
   Cardápio, carrinho e finalização do pedido. A equipe usa as mesmas ações em "Novo pedido". */
(function(){
  const A = DS.C.acoes, R = DS.C.Router, Cart = DS.M.Carrinho, L = DS.V.Layout;
  const $ = s => document.querySelector(s);
  const prod = id => DS.S.produtos.find(p => p.id === id);

  A.abreCarrinho = () => { R.gaveta(); document.body.classList.remove('nav-open'); document.body.classList.add('cart-open'); };
  A.cat = el => { R.fecha(); const t = document.getElementById('cat-' + el.dataset.id); if(t) t.scrollIntoView({behavior:'smooth'}); };

  // janela de escolha das opções (tamanho, borda, extras)
  const caixaEsc = () => {
    let m = document.getElementById('modal-opcoes');
    if(!m){ m = document.createElement('div'); m.id = 'modal-opcoes'; m.className = 'mdl'; document.body.appendChild(m); }
    return m;
  };
  function desenhaEsc(){
    const m = caixaEsc(), b0 = m.querySelector('.mdl-b'), topo = b0 ? b0.scrollTop : 0;
    m.innerHTML = DS.V.Cardapio.escolha(); m.hidden = false; document.body.classList.add('mdl-open');
    const b1 = m.querySelector('.mdl-b'); if(b1) b1.scrollTop = topo;
  }
  function fechaEsc(){
    const m = document.getElementById('modal-opcoes'); if(m){ m.hidden = true; m.innerHTML = ''; }
    document.body.classList.remove('mdl-open'); DS.S.esc = null;
  }
  A.add = el => {
    const p = prod(el.dataset.id); if(!p || !p.disp) return;
    if(DS.M.Opcoes.tem(p)){ DS.S.esc = {pid:p.id, sel:{}, erro:''}; desenhaEsc(); return; }
    Cart.adicionar(p); R.carrinho(); L.aviso(p.nome + ' adicionado');
  };
  DS.C.mudancas.escOp = el => {
    const e = DS.S.esc, p = e && prod(e.pid), g = p && p.ops.find(x => x.id === el.dataset.g); if(!g) return;
    const o = el.dataset.o, atual = e.sel[g.id] || [];
    e.sel[g.id] = g.max === 1 ? (o ? [o] : []) : (el.checked ? atual.concat(o).slice(0, g.max) : atual.filter(x => x !== o));
    e.erro = ''; desenhaEsc();
    const f = document.querySelector('#modal-opcoes [data-g="' + g.id + '"][data-o="' + o + '"]'); if(f) f.focus();
  };
  A.escAdd = () => {
    const e = DS.S.esc, p = e && prod(e.pid); if(!p) return;
    const erro = DS.M.Opcoes.faltando(p, e.sel);
    if(erro){ e.erro = erro; desenhaEsc(); return; }
    Cart.adicionar(p, DS.M.Opcoes.ids(e.sel)); fechaEsc(); R.carrinho(); L.aviso(p.nome + ' adicionado');
  };
  A.escFecha = () => fechaEsc();
  document.addEventListener('keydown', ev => { if(ev.key === 'Escape' && DS.S.esc) fechaEsc(); });
  A.mais = el => { Cart.mais(+el.dataset.i); R.carrinho(); };
  A.menos = el => { Cart.menos(+el.dataset.i); R.carrinho(); };
  A.demoFechaNav = () => { DS.M.Demo.fechaNav(); R.conteudo(); };
  A.modo = el => { Cart.modo = el.dataset.m; Cart.err = ''; R.gaveta(); };
  A.forma = el => { Cart.form.forma = el.dataset.f; R.gaveta(); };
  // frete por distância: acha o endereço no mapa, mede a rota e mostra o valor antes de finalizar
  A.calcFrete = async () => {
    const F = DS.M.Frete, f = Cart.frete, end = Cart.endereco();
    if(f.calculando) return;
    if(!Cart.enderecoOk()){ Cart.err = 'Preencha rua, número, bairro e cidade antes de calcular o frete.'; R.gaveta(); return; }
    Object.assign(f, {calculando:true, erro:'', fora:false, padrao:false, km:null, endCalc:''}); Cart.err = ''; R.gaveta();
    try{
      const r = await F.calcular(Cart.paraMapa()), max = DS.S.rest.raioMax;
      if(r.km > max){ f.erro = 'Esse endereço fica a ' + String(r.km).replace('.', ',') + ' km, fora da nossa área de entrega (máximo ' + String(max).replace('.', ',') + ' km).'; f.fora = true; }
      else Object.assign(f, {km:r.km, rotulo:r.rotulo, endCalc:F.norm(end)});
    }catch(e){ f.erro = e.message; }
    f.calculando = false; R.gaveta();
  };
  // mapa fora do ar: segue com a taxa padrão e o restaurante confirma o valor
  A.fretePadrao = () => {
    Object.assign(Cart.frete, {km:null, padrao:true, erro:'', fora:false, endCalc:DS.M.Frete.norm(Cart.endereco())}); Cart.err = ''; R.gaveta();
  };
  // CEP: preenche rua, bairro e cidade; o cliente só completa o número
  async function buscaCep(forca){
    const c = DS.M.Cep.so(Cart.form.cep), f = Cart.form;
    if(c.length !== 8 || Cart.cep.carregando || (!forca && Cart.cep.ultimo === c)) return;
    Cart.cep.carregando = true; Cart.cep.erro = ''; R.gaveta();
    try{
      const r = await DS.M.Cep.buscar(c);
      Object.assign(f, {rua:r.rua || f.rua, bairro:r.bairro || f.bairro, cidade:r.cidade, uf:r.uf});
      // frete por bairro: só vale um bairro da lista; o CEP pode trazer um nome parecido ("Agua Verde" = "Água Verde")
      if(DS.M.Bairro.ativo()){
        const b = DS.M.Bairro.acha(f.bairro);
        if(b) f.bairro = b.nome;
        else { if(f.bairro) Cart.cep.erro = 'Não achei "' + f.bairro + '" na nossa lista de entrega. Escolha o bairro abaixo.'; f.bairro = ''; }
      }
      Cart.cep.ultimo = c;
    }catch(e){ Cart.cep.erro = e.message; }
    Cart.cep.carregando = false; R.gaveta();
    const n = document.getElementById(Cart.cep.erro ? 'f-cep' : (f.rua ? 'f-num' : 'f-rua')); if(n) n.focus();
  }
  A.buscaCep = () => buscaCep(true);
  DS.C.mudancas.bairroSel = () => { Cart.err = ''; R.gaveta(); };   // o frete e o total mudam com o bairro
  DS.C.mudancas.cep = el => { Cart.form.cep = DS.M.Cep.fmt(el.value); el.value = Cart.form.cep; return buscaCep(false); };

  // o aviso de loja aberta/fechada acompanha o relógio, sem o cliente precisar recarregar a página
  let lojaAntes = null;
  async function vigiaLoja(){
    if(DS.S.papel === 'funcionario' || R.rota() !== 'cardapio') return;
    if(lojaAntes === null) lojaAntes = DS.M.Loja.aberta();   // o que a tela está mostrando agora
    const a = await lojaAberta();
    if(a !== lojaAntes){ R.conteudo(); R.gaveta(); R.topo(); }
    lojaAntes = a;
  }
  setInterval(vigiaLoja, 60000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) vigiaLoja(); });

  // painel de horários no topo do cardápio: abre/fecha ao tocar; fecha ao tocar fora ou com Esc
  A.horarios = () => { DS.S.horAberto = !DS.S.horAberto; R.topo(); };
  const fechaHorarios = () => { if(DS.S.horAberto){ DS.S.horAberto = false; R.topo(); } };
  document.addEventListener('click', ev => { if(DS.S.horAberto && !ev.target.closest('.hor-wrap') && !ev.target.closest('[data-act="horarios"]')) fechaHorarios(); });
  document.addEventListener('keydown', ev => { if(ev.key === 'Escape') fechaHorarios(); });

  A.outro = () => { Cart.enviado = null; R.gaveta(); R.fecha(); };

  // cliente: primeiro confere tudo na tela de revisão; só o "Confirmar pedido" grava de verdade
  // confere de novo no banco antes de seguir (a equipe pode ter aberto ou fechado a loja depois que a página abriu)
  const lojaAberta = async () => { try{ await DS.M.Store.atualizaLoja(); }catch(e){} return DS.M.Loja.aberta(); };
  A.revisar = async () => {
    if(!(await lojaAberta())){ Cart.err = DS.M.Loja.mensagem(); R.gaveta(); return; }
    const erro = Cart.valida(false);
    if(erro){ Cart.err = erro; R.gaveta(); return; }
    Cart.err = ''; Cart.revisando = true; R.gaveta();
    const db = document.querySelector('#drawer .db'); if(db) db.scrollTop = 0;
  };
  DS.C.mudancas.aceite = t => { Cart.aceite = t.checked; };
  A.voltar = () => { Cart.revisando = false; Cart.err = ''; R.gaveta(); };

  // cliente: grava o pedido no banco e mostra o link de acompanhamento
  A.finalizar = async () => {
    if(Cart.enviando) return;
    if(!(await lojaAberta())){ Cart.err = DS.M.Loja.mensagem(); R.gaveta(); return; }
    const erro = Cart.valida(false);
    if(erro){ Cart.err = erro; Cart.revisando = false; R.gaveta(); return; }
    if(!Cart.aceite){ Cart.err = 'Marque a caixa da Política de Privacidade para enviar o pedido.'; R.gaveta(); return; }
    Cart.enviando = true; Cart.err = ''; R.gaveta();
    try{
      const r = await DS.M.Pedido.criar(Cart);
      Cart.enviado = {id:r.id, numero:r.numero, link:DS.M.Whats.linkAcompanhamento(r.id), pedido:{
        id:r.id, numero:r.numero, tipo:Cart.modo === 'Entrega' ? 'Delivery' : 'Mesa', mesaId:Cart.mesaSel,
        cliente:Cart.form.nome.trim(), tel:Cart.form.tel, end:Cart.endereco(), forma:Cart.form.forma,
        taxa:Cart.taxa(), km:Cart.km(), itens:Cart.itens.map(i => ({qtd:i.qtd, nome:i.nome, preco:i.preco, opcoes:i.opcoes || [], obs:i.obs}))}};
      DS.M.Pedido.lembrar(r.id, r.numero);
      Cart.revisando = false;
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