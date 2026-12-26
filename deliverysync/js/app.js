/* APP · ponto de partida
   Liga tudo: carrega os dados do Supabase (model), escuta cliques e digitação e chama o controller certo. */
(function(){
  const R = DS.C.Router, L = DS.V.Layout;
  const $ = s => document.querySelector(s);
  const pedidoId = R.pedidoDaUrl();
  if(pedidoId) document.body.classList.add('publico');

  // "S.rest.nome" -> DS.S.rest.nome (campos com data-bind gravam direto no modelo)
  function grava(caminho, valor){
    const k = caminho.split('.'); let o = DS;
    while(k.length > 1) o = o[k.shift()];
    o[k[0]] = valor;
  }
  DS.Cart = DS.M.Carrinho;   // apelido usado nos data-bind="Cart.form.nome"

  const erro = e => L.aviso(e && e.message ? e.message : 'Algo deu errado. Tente de novo.');
  DS.M.Store.hooks.aoErro = erro;

  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if(!el) return;
    const f = DS.C.acoes[el.dataset.act];
    try{ const r = f && f(el, ev); if(r && r.catch) r.catch(erro); }catch(e){ erro(e); }
  });

  document.addEventListener('input', ev => {
    const t = ev.target;
    if(t.id === 'busca'){ DS.C.cliente.filtraBusca(t.value); return; }
    if(t.dataset.obs !== undefined){ const i = DS.M.Carrinho.itens[+t.dataset.obs]; if(i) i.obs = t.value; return; }
    if(!t.dataset.bind) return;
    const v = t.dataset.num ? Math.max(0, parseFloat(t.value) || 0) : t.value;
    grava(t.dataset.bind, v);
    if(t.dataset.bind.startsWith('S.rest.')){ DS.M.Store.salvarConfigAgendado(); if(t.dataset.bind === 'S.rest.nome') R.menu(); }
  });

  document.addEventListener('change', ev => {
    const t = ev.target, f = t.dataset.chg && DS.C.mudancas[t.dataset.chg];
    if(f){ try{ const r = f(t); if(r && r.catch) r.catch(erro); }catch(e){ erro(e); } }
  });

  document.addEventListener('keydown', ev => {
    if(ev.key === 'Escape') R.fecha();
    if(ev.key === 'Enter' && (ev.target.id === 'senha' || ev.target.id === 'email')) DS.C.acoes.entrar();
  });

  // trocou de aba ou está fechando a página: grava já o que ainda esperava os 700 ms
  document.addEventListener('visibilitychange', () => { if(document.hidden && DS.S.papel === 'funcionario') DS.M.Store.salvarPendente(); });
  window.addEventListener('pagehide', () => { if(DS.S.papel === 'funcionario') DS.M.Store.salvarPendente(); });
  window.addEventListener('hashchange', () => { R.fecha(); if(R.guarda()){ R.tudo(); window.scrollTo(0, 0); } });

  function emEdicao(){ const a = document.activeElement; return a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && $('#view').contains(a); }

  function telaDeAviso(titulo, corpo){
    $('#side').innerHTML = ''; $('#topbar').innerHTML = '';
    $('#view').innerHTML = `<section class="card setup"><h2 style="margin-bottom:8px">${titulo}</h2>${corpo}</section>`;
  }

  async function iniciar(){
    if(!DS.M.Supa.configurado()){
      telaDeAviso('Falta ligar o Supabase', `<p>Abra <code>js/models/supabase.js</code> e preencha <code>SUPABASE_URL</code> e <code>SUPABASE_ANON_KEY</code> com os dados do seu projeto (Project Settings &gt; API). Depois rode o arquivo <code>supabase.sql</code> no SQL Editor e recarregue esta página.</p>`);
      return;
    }
    try{
      await DS.M.Store.iniciar({publico:!!pedidoId});
    }catch(e){
      telaDeAviso('Não consegui carregar os dados', `<p>${e.message}</p><p class="hint" style="margin-top:8px">Confira se o <code>supabase.sql</code> foi executado e se a URL e a chave estão corretas.</p><button class="btn pri" style="margin-top:14px" onclick="location.reload()">Tentar de novo</button>`);
      return;
    }
    L.aplicaMarca();

    // tempo real da equipe: pedido novo e mudanças aparecem sem recarregar
    DS.M.Store.hooks.aoMudar = () => { if(!emEdicao()){ R.conteudo(); R.menu(); } else R.menu(); };
    DS.M.Store.hooks.aoNovoPedido = p => { L.aviso('Novo pedido #' + p.numero); if(DS.S.som) DS.C.Auth.beep(); };

    // cronômetros dos cartões andam sozinhos, sem atrapalhar quem está digitando
    setInterval(() => { const r = R.rota(); if(!emEdicao() && DS.S.papel === 'funcionario' && (r === 'pedidos' || r === 'mesas')) R.conteudo(); }, 15000);

    if(pedidoId){ DS.C.Acompanhar.iniciar(pedidoId); return; }
    if(R.guarda()) R.tudo();
  }
  iniciar();
})();