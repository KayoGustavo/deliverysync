/* VIEW · cardápio e gaveta do pedido (o que o cliente vê; a equipe reaproveita em "Novo pedido") */
DS.V.Cardapio = (function(){
  const { esc, brl, svg, icoFor } = DS.V.H;

  function produto(p){
    return `<article class="item ${p.disp ? '' : 'off'}" data-busca="${esc((p.nome + ' ' + p.desc).toLowerCase())}">
      <div class="ic">${icoFor(p.cat)}</div>
      <div><h3>${esc(p.nome)}</h3><p>${esc(p.desc)}</p>
        <div class="row"><span class="price">${brl(p.preco)}</span>
        ${p.disp ? `<button class="btn pri sm" data-act="add" data-id="${p.id}">${svg('plus')}Adicionar</button>` : `<span class="hint">Indisponível</span>`}</div></div></article>`;
  }

  function pagina(){
    const S = DS.S, r = S.rest;
    return `<section class="card hero"><div><h2>${esc(r.nome)}</h2><p>${esc(r.banner)}</p></div>
        <div class="facts"><div class="fact">Preparo médio<b>${r.preparo} min</b></div><div class="fact">Entrega<b>${r.taxa > 0 ? brl(r.taxa) : 'Grátis'}</b></div></div></section>
      <div id="lista">${S.categorias.map(c => {
        const ps = S.produtos.filter(p => p.cat === c.id);
        return ps.length ? `<section class="cat" id="cat-${c.id}"><div class="sec-h"><h2>${esc(c.nome)}</h2><span>${ps.length} ${ps.length === 1 ? 'item' : 'itens'}</span></div><div class="grid">${ps.map(produto).join('')}</div></section>` : '';
      }).join('')}<p class="empty" id="semResultado" hidden>Nada encontrado para essa busca.</p></div>`;
  }

  function gaveta(){
    const S = DS.S, C = DS.M.Carrinho, staff = S.papel === 'funcionario', f = C.form, ent = C.modo === 'Entrega';
    const h = `<div class="dh"><h2>${staff ? 'Novo pedido' : 'Seu pedido'}</h2><button class="ib" data-act="fecha" aria-label="Fechar">${svg('close')}</button></div>`;

    // confirmação: o pedido já está no sistema; o cliente recebe o link de acompanhamento ao vivo
    if(C.enviado && !staff){
      const e = C.enviado;
      return h + `<div class="db"><div class="ok-box"><div class="tick">${svg('tick')}</div><h3>Pedido #${e.numero} enviado</h3>
        <p class="hint">O restaurante já recebeu. Guarde o link abaixo para ver cada etapa do pedido, ao vivo.</p>
        <input class="in" readonly value="${esc(e.link)}" aria-label="Link de acompanhamento" onfocus="this.select()" style="margin:14px 0 0;font-size:13px">
        <a class="btn pri blk" href="${esc(e.link)}" target="_blank" rel="noopener">Acompanhar meu pedido</a>
        <button class="btn blk" data-act="copiaLink" data-link="${esc(e.link)}">Copiar link</button>
        ${DS.M.Whats.numero(S.rest.whats).length >= 12 ? `<a class="btn wa blk" href="${esc(DS.M.Whats.avisoAoRestaurante(e.numero, e.id))}" target="_blank" rel="noopener" style="min-height:42px;font-size:14.5px">${svg('wa')}Avisar o restaurante no WhatsApp</a>` : ''}
        <button class="btn blk" data-act="outro">Fazer outro pedido</button></div></div>`;
    }

    if(!C.itens.length){
      return h + `<div class="db"><div class="empty"><p>${staff ? 'Adicione itens pelo cardápio.' : 'Seu pedido está vazio.'}</p><br><button class="btn pri" data-act="fecha">Ver o cardápio</button></div></div>`;
    }

    return h + `<div class="db">
      ${C.itens.map((i, ix) => `<div class="ci"><div class="ci-top"><span>${esc(i.nome)}</span><span>${brl(i.qtd * i.preco)}</span></div>
        <div class="ci-bot"><div class="qty"><button data-act="menos" data-i="${ix}" aria-label="Diminuir">−</button><b>${i.qtd}</b><button data-act="mais" data-i="${ix}" aria-label="Aumentar">+</button></div>
        <input class="in" data-obs="${ix}" value="${esc(i.obs)}" placeholder="Observação (ex.: sem cebola)" aria-label="Observação de ${esc(i.nome)}"></div></div>`).join('')}
      <div class="seg" style="margin-top:16px"><button class="${!ent ? 'on' : ''}" data-act="modo" data-m="Mesa">Na mesa</button><button class="${ent ? 'on' : ''}" data-act="modo" data-m="Entrega">Entrega</button></div>
      ${!ent ? `<label class="fld"><span>Número da mesa</span><select class="in" id="f-mesa" data-bind="Cart.mesaSel"><option value="">Escolha a mesa</option>${S.mesas.map(m => `<option value="${m.id}" ${C.mesaSel === m.id ? 'selected' : ''}>Mesa ${m.numero}</option>`).join('')}</select></label>` : ''}
      <label class="fld"><span>${staff ? 'Nome do cliente' : 'Seu nome'}${staff && !ent ? ' <em>(opcional)</em>' : ''}</span><input class="in" id="f-nome" data-bind="Cart.form.nome" value="${esc(f.nome)}" autocomplete="name"></label>
      <label class="fld"><span>WhatsApp ${!ent || staff ? '<em>(opcional)</em>' : '<em>(o restaurante avisa por ele)</em>'}</span><input class="in" id="f-tel" data-bind="Cart.form.tel" value="${esc(f.tel)}" inputmode="tel" placeholder="(00) 90000-0000" autocomplete="tel"></label>
      ${ent ? `<label class="fld"><span>Endereço de entrega</span><textarea class="in" id="f-end" data-bind="Cart.form.end" rows="2" autocomplete="street-address">${esc(f.end)}</textarea></label>` : ''}
      <div class="fld"><span>Pagamento</span>
        <div class="pay">${['Pix', 'Cartão', 'Dinheiro'].map(x => `<button class="${f.forma === x ? 'on' : ''}" data-act="forma" data-f="${x}">${x}</button>`).join('')}</div>
        ${staff ? '' : '<p class="hint">O pagamento é feito na entrega ou na mesa.</p>'}</div>
    </div>
    <div class="df">${C.err ? `<p class="err" role="alert">${esc(C.err)}</p>` : ''}
      <div class="tot"><span>Subtotal</span><span>${brl(C.subtotal())}</span></div>
      ${ent ? `<div class="tot"><span>Taxa de entrega</span><span>${brl(C.taxa())}</span></div>` : ''}
      <div class="tot g"><span>Total</span><span>${brl(C.total())}</span></div>
      <button class="btn ${staff ? 'pri' : 'pri'} blk" id="btnFinalizar" data-act="${staff ? 'registrar' : 'finalizar'}" style="min-height:50px;font-size:16px" ${C.enviando ? 'disabled' : ''}>${C.enviando ? 'Enviando…' : staff ? 'Registrar pedido' : 'Finalizar pedido'}</button>
      ${staff ? '' : '<p class="note">Você recebe um link para acompanhar o pedido ao vivo.</p>'}
    </div>`;
  }

  return { pagina, gaveta };
})();
