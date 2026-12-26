/* VIEW · layout
   Moldura da página: menu lateral e barra do topo. Só gera HTML e aplica a cor da marca. */
DS.V.Layout = (function(){
  const { esc, svg, MARK } = DS.V.H;
  const TITULOS = {acompanhar:'Acompanhar pedido', pedidos:'Pedidos', mesas:'Mesas', itens:'Itens do cardápio', ajustes:'Ajustes', novo:'Novo pedido', entrar:'Área do funcionário', cardapio:'Cardápio'};
  const $ = s => document.querySelector(s);

  function link(rota, atual, ic, txt, badge){
    const base = atual === 'acompanhar' ? location.pathname : '';   // sai da página ?pedido=... ao ir para outra
    return `<a class="nl ${atual === rota ? 'on' : ''}" href="${base}#${rota}" data-act="fecha">${svg(ic)}<span>${txt}</span>${badge ? `<span class="bdg">${badge}</span>` : ''}</a>`;
  }

  function menuLateral(rota){
    const S = DS.S, staff = S.papel === 'funcionario';
    const logo = S.rest.logo ? `<img src="${esc(S.rest.logo)}" alt="">` : MARK;
    let nav;
    if(staff){
      const novos = DS.M.Pedido.novos();
      nav = `<div class="nav-t">Operação</div><nav class="nav">${link('pedidos', rota, 'orders', 'Pedidos', novos || '')}${link('mesas', rota, 'table', 'Mesas')}${link('novo', rota, 'plus', 'Novo pedido')}</nav>
        <div class="nav-t">Cadastro</div><nav class="nav">${link('itens', rota, 'list', 'Itens do cardápio')}${link('ajustes', rota, 'gear', 'Ajustes')}</nav>`;
    } else {
      const q = DS.M.Carrinho.qtd(), ult = DS.M.Pedido.ultimo();
      const meu = ult ? `<a class="nl ${rota === 'acompanhar' && S.acomp.id === ult.id ? 'on' : ''}" href="${esc(DS.M.Whats.linkAcompanhamento(ult.id))}">${svg('receipt')}<span>Meu pedido #${esc(ult.numero)}</span></a>` : '';
      nav = `<div class="nav-t">Cardápio</div><nav class="nav">${link('cardapio', rota, 'book', 'Ver cardápio')}
        ${rota === 'acompanhar' ? '' : S.categorias.map(c => `<button class="nl" data-act="cat" data-id="${c.id}"><span style="width:20px"></span><span>${esc(c.nome)}</span></button>`).join('')}</nav>
        <div class="nav-t">Pedido</div><nav class="nav"><button class="nl" data-act="abreCarrinho">${svg('bag')}<span>Carrinho</span>${q ? `<span class="bdg">${q}</span>` : ''}</button>${meu}</nav>`;
    }
    const rodape = staff
      ? `<div class="who"><i>F</i><div><b>Funcionário</b><small>Painel da equipe</small></div></div><button class="nl" data-act="sair">${svg('out')}<span>Sair</span></button>`
      : `<a class="nl ${rota === 'entrar' ? 'on' : ''}" href="#entrar" data-act="fecha">${svg('user')}<span>Área do funcionário</span></a>`;
    return `<div class="brand"><div class="logo">${logo}</div><div><b>${esc(S.rest.nome)}</b><small>DeliverySync</small></div></div>${nav}<div class="side-foot">${rodape}</div>`;
  }

  // botão "Aberta/Fechada" no canto do cardápio; ao tocar abre os horários da semana
  function horarios(){
    const M = DS.M.Loja, st = M.status(), l = DS.S.rest.loja || {}, aberto = !!DS.S.horAberto;
    const det = st.detalhe === 'aberta manualmente' ? 'recebendo pedidos' : st.detalhe === 'fechada manualmente' ? 'sem pedidos no momento' : st.detalhe;
    const lista = l.modo === 'horario' ? `<ul class="hor-l">${M.grade().map(g => `<li class="${g.hoje ? 'hoje' : ''} ${g.aberto ? '' : 'off'}"><span>${g.nome}${g.hoje ? ' <em>hoje</em>' : ''}</span><b>${g.texto}</b></li>`).join('')}</ul>` : '';
    const painel = aberto ? `<div class="hor-pop" role="dialog" aria-label="Horário de funcionamento">
        <p class="hor-st ${st.aberta ? 'on' : 'off'}"><i></i><span><b>${esc(st.texto)}</b>${esc(' · ' + det)}</span></p>${lista}</div>` : '';
    return `<div class="hor-wrap"><button class="hor-b ${st.aberta ? 'on' : 'off'}" data-act="horarios" aria-expanded="${aberto}" aria-label="Horário de funcionamento: ${esc(st.texto)}">${svg('clock')}<span>${st.aberta ? 'Aberta' : 'Fechada'}</span></button>${painel}</div>`;
  }

  function barraTopo(rota, ehCardapio){
    const S = DS.S, staff = S.papel === 'funcionario', q = DS.M.Carrinho.qtd();
    const ham = `<button class="ib only-m" data-act="abreMenu" aria-label="Abrir menu">${svg('menu')}</button>`;
    const tema = `<button class="ib" data-act="tema" aria-label="Alternar tema claro e escuro">${svg('moon')}</button>`;
    let meio, dir;
    if(rota === 'acompanhar'){
      const d = S.acomp && S.acomp.dados;
      return `<h1 class="top-title">${esc(d ? d.restaurante.nome : S.rest.nome)}</h1><span class="top-sp"></span>` + tema + `<a class="btn" href="${location.pathname}#cardapio">Voltar ao cardápio</a>`;
    }
    if(ehCardapio){
      meio = `<label class="search">${svg('search')}<input id="busca" type="search" placeholder="Buscar no cardápio" aria-label="Buscar no cardápio" autocomplete="off"></label><span class="top-sp"></span>`;
      dir = (staff ? '' : horarios()) + tema + `<button class="ib" data-act="abreCarrinho" aria-label="Abrir carrinho">${svg('bag')}${q ? `<span class="bdg">${q}</span>` : ''}</button>`;
    } else {
      meio = `<h1 class="top-title">${TITULOS[rota] || ''}</h1><span class="top-sp"></span>`;
      dir = staff
        ? `<button class="ib" data-act="som" aria-label="Alerta sonoro de novo pedido" aria-pressed="${S.som}" style="${S.som ? 'background:var(--brand);color:var(--brand-ink);border-color:var(--brand)' : ''}">${svg('bell')}</button>${tema}<a class="btn pri hide-s" href="#novo">${svg('plus')}Novo pedido</a>`
        : tema + `<a class="btn" href="#cardapio">Voltar ao cardápio</a>`;
    }
    return ham + meio + dir;
  }

  // cor da marca: ajusta o texto para ficar legível sobre ela
  const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
  const escurece = (h, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
  function aplicaMarca(){
    const c = /^#[0-9a-f]{6}$/i.test(DS.S.rest.cor) ? DS.S.rest.cor : '#FF6B00', st = document.documentElement.style;
    st.setProperty('--brand', c); st.setProperty('--brand-dark', escurece(c, .85));
    st.setProperty('--brand-ink', lum(c) > .3 ? '#1A1109' : '#FFFFFF');
  }

  let tT;
  function aviso(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), 2600); }

  return { menuLateral, barraTopo, aplicaMarca, aviso };
})();