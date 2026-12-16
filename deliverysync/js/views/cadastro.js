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
    const S = DS.S, r = S.rest, e = r.end, F = DS.M.Frete;
    // situação do local no mapa: salvo, desatualizado (o endereço mudou) ou ainda não definido
    const osm = r.lat != null ? `https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=17/${r.lat}/${r.lon}` : '';
    let localizado = 'Local ainda não definido: sem ele o frete por distância fica desligado.';
    if(r.lat != null){
      const velho = F.norm(DS.M.Cep.compor(e)) !== e.loc;
      localizado = velho
        ? '⚠️ O endereço mudou desde a última vez. Toque em <b>Localizar no mapa</b> de novo.'
        : `Local salvo: <b>${esc(e.rotulo || 'ok')}</b> · <a href="${osm}" target="_blank" rel="noopener">conferir no mapa</a>`;
    }
    if(!F.temChave()) localizado += '<br>A chave do mapa ainda não foi colocada em <code>js/models/frete.js</code>.';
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
      <section class="card pad"><div class="sec-h"><h2>Frete</h2></div>
        <label class="fld"><span>Como cobrar a entrega</span><select class="in" data-bind="S.rest.freteModo">
          <option value="fixo" ${r.freteModo === 'fixo' ? 'selected' : ''}>Taxa fixa (a taxa de entrega acima)</option>
          <option value="distancia" ${r.freteModo === 'distancia' ? 'selected' : ''}>Por distância</option></select></label>
        <div class="two2"><label class="fld"><span>Km incluídos na taxa</span><input class="in" type="number" step="0.5" min="0" data-bind="S.rest.kmIncluso" data-num="1" value="${r.kmIncluso}"></label>
        <label class="fld"><span>Cada km a mais (R$)</span><input class="in" type="number" step="0.5" min="0" data-bind="S.rest.porKm" data-num="1" value="${r.porKm}"></label></div>
        <label class="fld"><span>Distância máxima de entrega (km)</span><input class="in" type="number" step="1" min="1" data-bind="S.rest.raioMax" data-num="1" value="${r.raioMax}"></label>
        <p class="hint" style="margin:4px 0 10px"><b>Endereço do restaurante</b>: é a partir dele que a distância é medida.</p>
        <div class="fld"><span>CEP</span><div class="cep-row"><input class="in" id="r-cep" data-bind="S.rest.end.cep" data-chg="cepRest" value="${esc(e.cep)}" inputmode="numeric" maxlength="9" placeholder="00000-000" autocomplete="off"><button class="btn" data-act="buscaCepRest">Buscar</button></div></div>
        <label class="fld"><span>Rua</span><input class="in" id="r-rua" data-bind="S.rest.end.rua" value="${esc(e.rua)}" autocomplete="off"></label>
        <div class="two2" style="grid-template-columns:1fr 1.4fr"><label class="fld"><span>Número</span><input class="in" id="r-num" data-bind="S.rest.end.num" value="${esc(e.num)}" inputmode="numeric" autocomplete="off"></label>
          <label class="fld"><span>Bairro</span><input class="in" id="r-bairro" data-bind="S.rest.end.bairro" value="${esc(e.bairro)}" autocomplete="off"></label></div>
        <div class="two2" style="grid-template-columns:2.2fr 1fr"><label class="fld"><span>Cidade</span><input class="in" id="r-cidade" data-bind="S.rest.end.cidade" value="${esc(e.cidade)}" autocomplete="off"></label>
          <label class="fld"><span>UF</span><input class="in" id="r-uf" data-bind="S.rest.end.uf" value="${esc(e.uf)}" maxlength="2" style="text-transform:uppercase" autocomplete="off"></label></div>
        <button class="btn" data-act="localizar">Localizar no mapa</button>
        <p class="hint" style="margin-top:10px">${localizado}</p></section>
      <section class="card pad"><div class="sec-h"><h2>Entregadores</h2></div>
        ${S.entregadores.map(e => `<div class="ln"><span>${esc(e.nome)}</span><button class="btn sm dng" data-act="rmEnt" data-id="${e.id}" aria-label="Remover ${esc(e.nome)}">Remover</button></div>`).join('') || '<p class="hint">Nenhum entregador.</p>'}
        <div style="display:flex;gap:8px;margin-top:12px"><input class="in" id="novoEnt" placeholder="Nome do entregador" aria-label="Nome do novo entregador"><button class="btn" data-act="addEnt">Adicionar</button></div></section></div>`;
  }

  return { itens, ajustes };
})();