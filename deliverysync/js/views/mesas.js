/* VIEW · mesas e comanda */
DS.V.Mesas = (function(){
  const { esc, brl, sc, mins } = DS.V.H;

  // QR Code do Pix com o valor da conta, para a equipe mostrar ao cliente na mesa
  function pixConta(tot){
    let code; try{ code = DS.M.Pix.doRest(DS.M.Pix.cfg(), tot); }catch(e){ return ''; }
    return `<div class="pix-box"><p class="hint">Mostre o QR Code ao cliente. Valor: <b>${brl(tot)}</b></p>${DS.M.Pix.qrSvg(code)}
      <input class="in pix-code" readonly value="${esc(code)}" onfocus="this.select()" aria-label="Pix copia e cola">
      <button class="btn sm" style="margin-top:8px" data-act="pixCopiar" data-code="${esc(code)}">Copiar Pix copia e cola</button>
      <p class="hint" style="margin-top:8px">Confira no app do banco que o Pix chegou antes de fechar a conta.</p></div>`;
  }

  function pagina(){
    const S = DS.S, P = DS.M.Pedido;
    const cartoes = S.mesas.map(m => {
      let acoes = '';
      if(m.status === 'Livre') acoes = `<button class="btn pri sm" data-act="abreMesa" data-id="${m.id}">Abrir mesa</button>`;
      else {
        acoes = `<button class="btn sm" data-act="comanda" data-id="${m.id}">Ver comanda</button>`;
        if(m.status === 'Ocupada') acoes += `<button class="btn sm" data-act="pedeConta" data-id="${m.id}">Pedir conta</button>`;
        if(!P.daMesa(m).length) acoes += `<button class="btn sm" data-act="liberaMesa" data-id="${m.id}">Liberar mesa</button>`;
      }
      return `<article class="card mesa ${sc(m.status)}"><div class="tb">${m.numero}</div><span class="st ${sc(m.status)}">${m.status}</span>
        <p>${m.status === 'Livre' ? 'Disponível' : `Aberta há ${mins(m.desde)} min · ${brl(P.totalDaMesa(m))}`}</p><div class="acts">${acoes}</div></article>`;
    }).join('');

    let comanda = '';
    const m = S.comanda ? DS.M.Mesa.porId(S.comanda) : null;
    if(m && m.status !== 'Livre'){
      const ps = P.daMesa(m), sub = P.totalDaMesa(m), aberto = ps.some(p => p.status !== 'Entregue');
      // em centavos, com o mesmo arredondamento do banco (fechar_conta), para o total na tela e no Pix baterem
      const cents = Math.round(sub * 100), totC = S.servico ? Math.floor((cents * 110 + 50) / 100) : cents, serv = (totC - cents) / 100, tot = totC / 100;
      comanda = `<section class="card comanda" id="comanda"><h2>Comanda da mesa ${m.numero}</h2>
        ${ps.length ? ps.map(p => p.itens.map(i => `<div class="ln"><span>${i.qtd}x ${esc(i.nome)}${DS.V.H.ops(i)}</span><span>${brl(i.qtd * i.preco)}</span></div>`).join('')).join('') : '<p class="hint">Nenhum pedido nesta mesa.</p>'}
        <div class="ln"><span>Subtotal</span><b>${brl(sub)}</b></div>
        <label class="ln" style="cursor:pointer"><span><input type="checkbox" data-chg="servico" ${S.servico ? 'checked' : ''}> Serviço de 10%</span><span>${brl(serv)}</span></label>
        <div class="ln" style="font-size:18px;font-weight:800;border:0"><span>Total</span><span>${brl(tot)}</span></div>
        <label class="fld"><span>Forma de pagamento</span><select class="in" data-bind="S.formaConta" data-chg="formaConta">${['Cartão', 'Pix', 'Dinheiro'].map(x => `<option ${S.formaConta === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        ${S.formaConta === 'Pix' && ps.length && DS.M.Pix.ativo() ? pixConta(tot) : ''}
        ${aberto ? '<p class="err">Ainda há itens na cozinha. Marque como servidos antes de fechar.</p>' : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="fechaConta" data-id="${m.id}" ${aberto || !ps.length ? 'disabled' : ''}>Fechar conta</button><button class="btn" data-act="comanda" data-id="">Fechar painel</button></div></section>`;
    }
    return `<div class="mesas">${cartoes}</div>${comanda}`;
  }

  return { pagina };
})();