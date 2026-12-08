/* VIEW · cadastro: itens do cardápio e ajustes do restaurante */
DS.V.Cadastro = (function(){
  const { esc } = DS.V.H;
  const CORES = ['#FF6B00', '#E53935', '#D81B60', '#8E24AA', '#1E88E5', '#00897B', '#43A047', '#F9A825'];

  function itens(){
    const S = DS.S;
    return `<div class="card tbl-wrap"><table><thead><tr><th>Item</th><th>Categoria</th><th>Preço (R$)</th><th>Disponível</th></tr></thead><tbody>
      ${S.produtos.map(p => `<tr><td><b>${esc(p.nome)}</b></td><td>${esc((S.categorias.find(c => c.id === p.cat) || {}).nome)}</td>
        <td><input class="in" style="width:110px" type="number" step="0.10" min="0" value="${p.preco.toFixed(2)}" data-chg="preco" data-id="${p.id}" aria-label="Preço de ${esc(p.nome)}"></td>
        <td><label class="switch"><input type="checkbox" data-chg="disp" data-id="${p.id}" ${p.disp ? 'checked' : ''} aria-label="Disponível: ${esc(p.nome)}"><i></i></label></td></tr>`).join('')}</tbody></table></div>`;
  }

  function ajustes(){
    const S = DS.S, r = S.rest;
    return `<div class="two"><section class="card pad"><div class="sec-h"><h2>Restaurante</h2></div>
        <label class="fld"><span>Nome</span><input class="in" data-bind="S.rest.nome" value="${esc(r.nome)}"></label>
        <label class="fld"><span>Frase do banner</span><input class="in" data-bind="S.rest.banner" value="${esc(r.banner)}"></label>
        <div class="fld"><span>Cor da marca</span><div class="sw">${CORES.map(c => `<button style="background:${c}" class="${r.cor.toLowerCase() === c.toLowerCase() ? 'on' : ''}" data-act="cor" data-c="${c}" aria-label="Cor ${c}"></button>`).join('')}</div></div>
        <label class="fld"><span>Logo <em>(imagem até 500 KB)</em></span><input class="in" type="file" accept="image/*" data-chg="logo"></label>
        ${r.logo ? '<button class="btn sm" data-act="tiraLogo">Remover logo</button>' : ''}</section>
      <section class="card pad"><div class="sec-h"><h2>Pedidos pelo WhatsApp</h2></div>
        <label class="fld"><span>WhatsApp do restaurante <em>(com DDD)</em></span><input class="in" id="ajWhats" data-bind="S.rest.whats" value="${esc(r.whats)}" inputmode="tel"></label>
        <p class="hint" style="margin:-4px 0 14px">O número padrão é fictício. Troque pelo do seu restaurante: é para ele que o cliente pode avisar do pedido e pedir ajuda.</p>
        <div class="two2"><label class="fld"><span>Taxa de entrega (R$)</span><input class="in" type="number" step="0.5" min="0" data-bind="S.rest.taxa" data-num="1" value="${r.taxa}"></label>
        <label class="fld"><span>Preparo médio (min)</span><input class="in" type="number" step="5" min="0" data-bind="S.rest.preparo" data-num="1" value="${r.preparo}"></label></div></section>
      <section class="card pad"><div class="sec-h"><h2>Entregadores</h2></div>
        ${S.entregadores.map(e => `<div class="ln"><span>${esc(e.nome)}</span><button class="btn sm dng" data-act="rmEnt" data-id="${e.id}" aria-label="Remover ${esc(e.nome)}">Remover</button></div>`).join('') || '<p class="hint">Nenhum entregador.</p>'}
        <div style="display:flex;gap:8px;margin-top:12px"><input class="in" id="novoEnt" placeholder="Nome do entregador" aria-label="Nome do novo entregador"><button class="btn" data-act="addEnt">Adicionar</button></div></section></div>`;
  }

  return { itens, ajustes };
})();
