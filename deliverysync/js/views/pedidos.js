/* VIEW · painel de pedidos (quadro por etapa, indicadores e concluídos) */
DS.V.Pedidos = (function(){
  const { esc, brl, svg, sc } = DS.V.H;
  const P = () => DS.M.Pedido;
  const COLUNAS = [['Pendente', 'Novos'], ['Em Preparo', 'Em preparo'], ['Pronto', 'Prontos'], ['Em Rota', 'Em entrega']];

  function cartao(p){
    const S = DS.S, m = p.tipo === 'Mesa' ? DS.M.Mesa.porId(p.mesaId) : null, t = P().minutos(p);
    const titulo = p.tipo === 'Mesa' ? `Mesa ${m ? m.numero : '?'}` : esc(p.cliente || 'Entrega');
    const ent = p.entId ? (S.entregadores.find(e => e.id === p.entId) || {}).nome : '';
    const sub = (p.tipo === 'Mesa' ? (p.cliente ? esc(p.cliente) : 'Salão') : esc(p.end || '')) + (p.tipo === 'Delivery' && p.km != null ? ' · ' + String(p.km).replace('.', ',') + ' km' : '') + (p.tipo === 'Delivery' && ent ? ' · ' + esc(ent) : '');
    const cls = t > 30 ? 'late' : t > 15 ? 'warn' : '';
    let acoes = '';
    if(p.status === 'Pendente') acoes = `<button class="btn pri sm" data-act="avanca" data-id="${p.id}" data-to="Em Preparo">Iniciar preparo</button>`;
    else if(p.status === 'Em Preparo') acoes = `<button class="btn pri sm" data-act="avanca" data-id="${p.id}" data-to="Pronto">Marcar como pronto</button>`;
    else if(p.status === 'Pronto' && p.tipo === 'Mesa') acoes = `<button class="btn pri sm" data-act="avanca" data-id="${p.id}" data-to="Entregue">Marcar como servido</button>`;
    else if(p.status === 'Pronto') acoes = `<select class="in" style="min-height:34px;padding:4px 8px" data-bind="S.sel.${p.id}" aria-label="Entregador">${S.entregadores.map(e => `<option value="${e.id}" ${(S.sel[p.id] || '') === e.id ? 'selected' : ''}>Entregador: ${esc(e.nome)}</option>`).join('')}</select><button class="btn pri sm" data-act="despacha" data-id="${p.id}">Saiu para entrega</button>`;
    else if(p.status === 'Em Rota') acoes = `<button class="btn pri sm" data-act="avanca" data-id="${p.id}" data-to="Entregue">Confirmar entrega</button>`;
    // Pix manual: entrega paga por Pix pede a confirmação da equipe (o dinheiro cai direto na conta do restaurante)
    const pix = p.tipo === 'Delivery' && p.forma === 'Pix';
    // entrega pelo frete padrão (o mapa não achou a rua e o cliente seguiu assim): o valor final é combinado com ele
    const freteTag = p.tipo === 'Delivery' && p.origem === 'Cardápio' && DS.S.rest.freteModo === 'distancia' && p.km == null
      ? ' <span class="pix-tag aguarda" title="O cliente usou o frete padrão. Confirme o valor final com ele.">Frete a confirmar</span>' : '';
    const pixTag = pix ? ` <span class="pix-tag ${p.pixPago ? 'pago' : 'aguarda'}">${p.pixPago ? 'Pix pago' : 'Pix a confirmar'}</span>` : '';
    const pixBtn = pix ? (p.pixPago
      ? `<button class="btn sm" data-act="pixDesfaz" data-id="${p.id}">Desfazer Pix pago</button>`
      : `<button class="btn sm pixok" data-act="pixConfirma" data-id="${p.id}">Confirmar Pix recebido</button>`) : '';
    const cancela = S.cancel === p.id
      ? `<div class="row"><button class="btn dng sm" data-act="cancela" data-id="${p.id}">Confirmar cancelamento</button><button class="btn sm" data-act="naoCancela">Voltar</button></div>`
      : `<button class="btn sm" data-act="querCancelar" data-id="${p.id}">Cancelar pedido</button>`;
    const W = DS.M.Whats, temTel = W.temZap(p.tel);
    const btn = (href, txt) => `<a class="btn sm" target="_blank" rel="noopener" href="${esc(href)}">${svg('wa')}${txt}</a>`;
    let zap = '';
    if(temTel && (p.status === 'Pendente' || p.status === 'Em Preparo')) zap = btn(W.confirmacao(p), 'Confirmar no WhatsApp');
    else if(temTel && p.status === 'Pronto') zap = btn(W.pronto(p), 'Avisar pronto no WhatsApp');
    else if(temTel && p.status === 'Em Rota') zap = btn(W.saidaParaEntrega(p), 'Avisar saída no WhatsApp');
    return `<article class="oc ${sc(p.status)}"><div class="oc-h"><div><b>#${p.numero} · ${titulo}</b><small>${sub}</small></div><span class="time ${cls}" title="Tempo desde o pedido">${t} min</span></div>
      <ul>${p.itens.map(i => `<li><b>${i.qtd}x</b><span>${esc(i.nome)}${DS.V.H.ops(i)}${i.obs ? `<em>${esc(i.obs)}</em>` : ''}</span></li>`).join('')}</ul>
      <div class="oc-f"><span>${esc(p.forma || '')}${p.origem ? ' · ' + esc(p.origem) : ''}${pixTag}${freteTag}</span><strong>${brl(P().total(p))}</strong></div>
      <div class="acts">${acoes}${pixBtn}${zap}<button class="btn sm" data-act="imprimir" data-id="${p.id}">${svg('print')}Imprimir comanda</button>${cancela}</div></article>`;
  }

  // situação da loja: aberta/fechada na hora, ou seguindo a grade de horários (Ajustes)
  function lojaBarra(){
    const l = DS.S.rest.loja, st = DS.M.Loja.status();
    const b = (m, t) => `<button class="chip ${l.modo === m ? 'on' : ''}" data-act="lojaModo" data-m="${m}">${t}</button>`;
    return `<div class="card loja-bar ${st.aberta ? 'on' : 'off'}"><div><b><i></i>${st.texto}</b><small>${esc(st.detalhe)}</small></div>
      <div class="chips" role="group" aria-label="Situação da loja">${b('aberta', 'Aberta')}${b('fechada', 'Fechada')}${b('horario', 'Seguir horário')}</div></div>`;
  }

  function pagina(){
    const S = DS.S, k = P().indicadores();
    return lojaBarra() + `<div class="kpis">
      <div class="card kpi"><small>Faturamento do dia</small><b>${brl(k.faturamento)}</b></div>
      <div class="card kpi"><small>Pedidos em andamento</small><b>${k.andamento}</b></div>
      <div class="card kpi"><small>Ticket médio</small><b>${brl(k.ticket)}</b></div>
      <div class="card kpi"><small>Mesas ocupadas</small><b>${k.mesasOcupadas}/${S.mesas.length}</b></div></div>
      <div class="chips" role="group" aria-label="Filtrar pedidos">${[['todos', 'Todos'], ['Mesa', 'Salão'], ['Delivery', 'Entrega']].map(a => `<button class="chip ${S.filtro === a[0] ? 'on' : ''}" data-act="filtro" data-f="${a[0]}">${a[1]}</button>`).join('')}</div>
      <div class="board">${COLUNAS.map(c => { const ps = P().doStatus(c[0], S.filtro);
        return `<section class="col ${sc(c[0])}"><h3><i></i>${c[1]}<span>${ps.length}</span></h3>${ps.length ? ps.map(cartao).join('') : '<p class="none">Nenhum pedido</p>'}</section>`; }).join('')}</div>
      <div class="sec-h"><h2>Concluídos</h2><span>últimos pedidos</span></div>
      <div class="card tbl-wrap"><table><thead><tr><th>Pedido</th><th>Tipo</th><th>Cliente</th><th>Total</th><th>Situação</th></tr></thead><tbody>
      ${P().concluidos(8).map(p => `<tr><td>#${p.numero}</td><td>${p.tipo === 'Mesa' ? 'Mesa ' + ((DS.M.Mesa.porId(p.mesaId) || {}).numero || '') : 'Entrega'}</td><td>${esc(p.cliente || '—')}</td><td>${brl(P().total(p))}</td><td><span class="st ${sc(p.status)}">${p.status}</span></td></tr>`).join('') || '<tr><td colspan="5" class="hint">Nada concluído ainda.</td></tr>'}</tbody></table></div>`;
  }

  return { pagina };
})();