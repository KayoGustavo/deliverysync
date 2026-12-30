/* CONTROLLER · router
   Decide qual página mostrar: o endereço (#pedidos, #mesas...), o parâmetro ?pedido=CÓDIGO (página pública
   de acompanhamento) e quem está logado. Também guarda a tabela de ações usada pelos cliques. */
DS.C.acoes = {};     // data-act="nome"  ->  função(elemento, evento)
DS.C.mudancas = {};  // data-chg="nome"  ->  função(elemento)

DS.C.Router = (function(){
  const $ = s => document.querySelector(s);
  const CLIENTE = ['cardapio', 'entrar'];
  const EQUIPE = ['pedidos', 'mesas', 'itens', 'ajustes', 'novo'];
  const ehCardapio = r => r === 'cardapio' || r === 'novo';
  const equipe = () => DS.S.papel === 'funcionario';
  const pedidoDaUrl = () => new URLSearchParams(location.search).get('pedido');

  const rota = () => pedidoDaUrl() ? 'acompanhar' : (location.hash || '').replace('#', '') || (equipe() ? 'pedidos' : 'cardapio');

  // devolve false quando precisou redirecionar (o hashchange desenha a página certa)
  function guarda(){
    const r = rota();
    if(r === 'acompanhar') return true;
    if(EQUIPE.includes(r) && !equipe()){ location.hash = '#entrar'; return false; }
    if((r === 'entrar' || r === 'cardapio') && equipe()){ location.hash = '#pedidos'; return false; }
    if(!EQUIPE.includes(r) && !CLIENTE.includes(r)){ location.hash = equipe() ? '#pedidos' : '#cardapio'; return false; }
    return true;
  }

  function menu(){ $('#side').innerHTML = DS.V.Layout.menuLateral(rota()); }
  function topo(){
    const r = rota(), b0 = $('#busca'), busca = b0 ? b0.value : '';
    const foco = !!b0 && document.activeElement === b0, ini = foco ? b0.selectionStart : 0, fim = foco ? b0.selectionEnd : 0;
    $('#topbar').innerHTML = DS.V.Layout.barraTopo(r, ehCardapio(r));
    const b1 = $('#busca');
    if(b1){
      if(busca) b1.value = busca;
      if(foco){ b1.focus(); try{ b1.setSelectionRange(ini, fim); }catch(e){} }   // quem está digitando não perde o lugar
    }
  }
  function conteudo(){
    const r = rota(), V = DS.V; let h;
    if(r === 'acompanhar') h = V.Acompanhar.pagina();
    else if(r === 'entrar') h = V.Entrar.pagina();
    else if(r === 'pedidos') h = V.Pedidos.pagina();
    else if(r === 'mesas') h = V.Mesas.pagina();
    else if(r === 'itens') h = V.Cadastro.itens();
    else if(r === 'ajustes') h = V.Cadastro.ajustes();
    else h = V.Cardapio.pagina();
    if(r === 'acompanhar') h = V.Demo.topo() + h;                       // camada de vitrine (só se DS.DEMO.ativo)
    else if(!['entrar', 'pedidos', 'mesas', 'itens', 'ajustes'].includes(r)) h = V.Demo.topo() + h + V.Demo.rodape();
    $('#view').innerHTML = h;
  }
  function gaveta(){ $('#drawer').innerHTML = DS.V.Cardapio.gaveta(); }
  function tudo(){
    if(rota() === 'acompanhar'){ topo(); conteudo(); return; }
    menu(); topo(); conteudo(); gaveta();
  }
  // carrinho mudou: atualiza o que mostra a contagem
  function carrinho(){ menu(); topo(); gaveta(); }

  const fecha = () => document.body.classList.remove('nav-open', 'cart-open');
  function irPara(hash){ if(location.hash === hash) tudo(); else location.hash = hash; }

  return { rota, pedidoDaUrl, guarda, menu, topo, conteudo, gaveta, tudo, carrinho, fecha, irPara };
})();

DS.C.acoes.fecha = () => DS.C.Router.fecha();
DS.C.acoes.abreMenu = () => document.body.classList.add('nav-open');