/* VIEW · cardápio e gaveta do pedido (o que o cliente vê; a equipe reaproveita em "Novo pedido") */
DS.V.Cardapio = (function(){
  const { esc, brl, svg, imgProd, ops } = DS.V.H;

  function produto(p){
    return `<article class="item ${p.disp ? '' : 'off'}" data-busca="${esc((p.nome + ' ' + p.desc).toLowerCase())}">
      <div class="ic">${imgProd(p)}</div>
      <div><h3>${esc(p.nome)}</h3><p>${esc(p.desc)}</p>
        <div class="row"><span class="price">${DS.M.Opcoes.tem(p) ? '<small>a partir de</small> ' + brl(DS.M.Opcoes.aPartirDe(p)) : brl(p.preco)}</span>
        ${p.disp ? `<button class="btn pri sm" data-act="add" data-id="${p.id}">${svg('plus')}${DS.M.Opcoes.tem(p) ? 'Escolher' : 'Adicionar'}</button>` : `<span class="hint">Indisponível</span>`}</div></div></article>`;
  }

  // janela de escolha das opções de um item (tamanho, borda, extras); DS.S.esc guarda o que já foi marcado
  function escolha(){
    const e = DS.S.esc, p = e && DS.S.produtos.find(x => x.id === e.pid); if(!p) return '';
    const O = DS.M.Opcoes, total = O.precoUnit(p, O.ids(e.sel));
    const grupos = p.ops.map(g => {
      const unico = g.max === 1, sel = e.sel[g.id] || [], cheio = !unico && sel.length >= g.max;
      const regra = unico ? (g.min ? 'Obrigatório · escolha 1' : 'Opcional · escolha até 1') : (g.min ? 'Escolha de ' + g.min + ' a ' + g.max : 'Opcional · até ' + g.max);
      const linha = o => `<label class="op-o"><input type="${unico ? 'radio' : 'checkbox'}" name="og-${g.id}" data-chg="escOp" data-g="${g.id}" data-o="${o.id}" ${sel.indexOf(o.id) >= 0 ? 'checked' : ''} ${cheio && sel.indexOf(o.id) < 0 ? 'disabled' : ''}><span>${esc(o.nome)}</span>${Number(o.preco) > 0 ? `<em>+ ${brl(o.preco)}</em>` : ''}</label>`;
      return `<fieldset class="op-g"><legend><b>${esc(g.nome)}</b><small>${regra}</small></legend>
        ${unico && !g.min ? `<label class="op-o"><input type="radio" name="og-${g.id}" data-chg="escOp" data-g="${g.id}" data-o="" ${sel.length ? '' : 'checked'}><span>Nenhum</span></label>` : ''}
        ${g.itens.map(linha).join('')}</fieldset>`;
    }).join('');
    return `<div class="mdl-bg" data-act="escFecha"></div>
      <div class="mdl-box" role="dialog" aria-modal="true" aria-label="Escolher opções de ${esc(p.nome)}">
        <div class="mdl-h"><h2>${esc(p.nome)}</h2><button class="btn sm" data-act="escFecha">Fechar</button></div>
        <div class="mdl-b">${p.desc ? `<p class="hint" style="margin-bottom:12px">${esc(p.desc)}</p>` : ''}${grupos}
          ${e.erro ? `<p class="err" role="alert">${esc(e.erro)}</p>` : ''}</div>
        <div class="mdl-f"><button class="btn pri blk" data-act="escAdd" style="min-height:48px;font-size:15.5px">Adicionar · ${brl(total)}</button></div>
      </div>`;
  }

  // tela de revisão: tudo o que vai ser enviado, com o frete, antes do "Confirmar pedido"
  // consentimento (LGPD): checkbox + política em texto corrido, sem sair da tela
  function privacidade(C){
    const r = DS.S.rest, nome = esc(r.nome), contato = r.whats ? `pelo WhatsApp ${esc(r.whats)}` : 'diretamente no restaurante';
    return `<label class="priv-ck"><input type="checkbox" data-chg="aceite" ${C.aceite ? 'checked' : ''}>
        <span>Li e concordo com a <b>Política de Privacidade</b> e autorizo o uso dos meus dados para este pedido.</span></label>
      <details class="priv"><summary>Ler a Política de Privacidade</summary>
        <p><b>Quem cuida dos seus dados:</b> ${nome}, que recebe o seu pedido.</p>
        <p><b>O que coletamos:</b> nome, WhatsApp, endereço de entrega (quando for entrega) e os itens e observações do pedido.</p>
        <p><b>Para quê:</b> preparar e entregar o pedido e avisar você sobre cada etapa, inclusive por WhatsApp. Não usamos seus dados para outra finalidade e não os vendemos.</p>
        <p><b>Quem vê:</b> a equipe do restaurante e o entregador, só o necessário para a entrega. Para o sistema funcionar, os dados ficam guardados num serviço de hospedagem de banco de dados. O CEP é consultado no ViaCEP e, quando o frete é por distância, o endereço é enviado a um serviço de mapas para calcular a rota.</p>
        <p><b>Por quanto tempo:</b> pelo tempo necessário para atender o pedido e cumprir obrigações do restaurante.</p>
        <p><b>Seus direitos:</b> você pode pedir acesso, correção ou exclusão dos seus dados, ou saber com quem foram compartilhados, ${contato}.</p>
      </details>`;
  }

  function revisao(C){
    const f = C.form, ent = C.modo === 'Entrega', mesa = DS.S.mesas.find(m => m.id === C.mesaSel), km = C.km();
    const itens = C.itens.map(i => `<div class="rv-it"><b class="q">${i.qtd}x</b><div><span>${esc(i.nome)}</span>${ops(i)}${i.obs ? `<small>${esc(i.obs)}</small>` : ''}</div><span>${brl(i.qtd * i.preco)}</span></div>`).join('');
    const onde = ent
      ? `<div class="rv-bl"><span class="rv-t">Entregar em</span><p>${esc(C.endereco())}</p>${km != null ? `<small>${String(km).replace('.', ',')} km do restaurante</small>` : C.frete.padrao ? '<small>Frete padrão: o restaurante confirma o valor final com você.</small>' : ''}</div>`
      : `<div class="rv-bl"><span class="rv-t">Mesa</span><p>Mesa ${mesa ? mesa.numero : '?'}</p></div>`;
    const contato = [f.nome.trim(), f.tel.trim()].filter(Boolean).map(esc).join(' · ');
    return `<div class="db">
      <p class="hint" style="margin-bottom:14px">Confira tudo antes de enviar. Depois, em <b>Meu pedido</b>, você acompanha cada etapa e pode cancelar enquanto o restaurante não aceitar.</p>
      <div class="rv-bl"><span class="rv-t">Itens</span>${itens}</div>
      ${onde}
      ${contato ? `<div class="rv-bl"><span class="rv-t">Contato</span><p>${contato}</p></div>` : ''}
      <div class="rv-bl"><span class="rv-t">Pagamento</span><p>${esc(f.forma)}</p><small>${ent && f.forma === 'Pix' && DS.M.Pix.ativo() ? 'Depois de enviar o pedido, você recebe o QR Code do Pix para pagar.' : 'O pagamento é feito na ' + (ent ? 'entrega' : 'mesa') + '.'}</small></div>
      ${privacidade(C)}
    </div>
    <div class="df">${C.err ? `<p class="err" role="alert">${esc(C.err)}</p>` : ''}
      <div class="tot"><span>Subtotal</span><span>${brl(C.subtotal())}</span></div>
      ${ent ? `<div class="tot"><span>Taxa de entrega</span><span>${DS.M.Bairro.ativo() && !DS.M.Bairro.acha(C.form.bairro) ? 'escolha o bairro' : C.taxa() > 0 ? brl(C.taxa()) : 'Grátis'}</span></div>` : ''}
      <div class="tot g"><span>Total</span><span>${brl(C.total())}</span></div>
      <button class="btn pri blk" id="btnConfirmar" data-act="finalizar" style="min-height:50px;font-size:16px" ${C.enviando ? 'disabled' : ''}>${C.enviando ? 'Enviando…' : 'Confirmar pedido'}</button>
      <button class="btn blk" data-act="voltar" ${C.enviando ? 'disabled' : ''}>Voltar e editar</button>
    </div>`;
  }

  // frete por bairro: o cliente escolhe numa lista (a taxa de cada um aparece ao lado)
  function campoBairro(f){
    const B = DS.M.Bairro, atual = B.acha(f.bairro);
    return `<label class="fld"><span>Bairro</span><select class="in" id="f-bairro" data-bind="Cart.form.bairro" data-chg="bairroSel">
        <option value="">Escolha o bairro</option>
        ${B.lista().map(b => `<option value="${esc(b.nome)}" ${atual && atual.nome === b.nome ? 'selected' : ''}>${esc(b.nome)} · ${brl(b.taxa)}</option>`).join('')}</select></label>`;
  }
  // caixa do frete por bairro, logo abaixo do endereço
  function bairroBox(C){
    const b = DS.M.Bairro.acha(C.form.bairro), zap = DS.S.rest.whats;
    const corpo = !DS.M.Bairro.lista().length ? '<p class="err" role="alert">A entrega ainda não está configurada. Chame o restaurante.</p>'
      : b ? `<p class="fr-ok">Entrega para <b>${esc(b.nome)}</b> · frete <b>${brl(b.taxa)}</b></p>`
      : '<p class="hint">Escolha o seu bairro para ver o valor do frete.</p>';
    return `<div class="frete"><div class="fr-top"><span>Frete por bairro</span></div>${corpo}
      ${zap ? `<p class="hint">Não achou o seu bairro? <a href="https://wa.me/${esc(zap)}" target="_blank" rel="noopener">Chame o restaurante</a>.</p>` : ''}</div>`;
  }

  // endereço em campos: CEP preenche rua, bairro e cidade
  function enderecoCampos(C){
    const f = C.form, cp = C.cep;
    return `<div class="fld"><span>CEP</span><div class="cep-row">
        <input class="in" id="f-cep" data-bind="Cart.form.cep" data-chg="cep" value="${esc(f.cep)}" inputmode="numeric" maxlength="9" placeholder="00000-000" autocomplete="postal-code">
        <button class="btn" data-act="buscaCep" ${cp.carregando ? 'disabled' : ''}>${cp.carregando ? 'Buscando…' : 'Buscar'}</button></div>
        ${cp.erro ? `<p class="err" role="alert">${esc(cp.erro)}</p>` : ''}</div>
      <label class="fld"><span>Rua</span><input class="in" id="f-rua" data-bind="Cart.form.rua" value="${esc(f.rua)}" autocomplete="address-line1"></label>
      <div class="two2" style="grid-template-columns:1fr 1.4fr"><label class="fld"><span>Número</span><input class="in" id="f-num" data-bind="Cart.form.num" value="${esc(f.num)}" inputmode="numeric" placeholder="ex.: 120" autocomplete="off"></label>
        <label class="fld"><span>Complemento <em>(opcional)</em></span><input class="in" id="f-comp" data-bind="Cart.form.comp" value="${esc(f.comp)}" placeholder="apto, bloco, referência" autocomplete="address-line2"></label></div>
      ${DS.M.Bairro.ativo() ? campoBairro(f) : `<label class="fld"><span>Bairro</span><input class="in" id="f-bairro" data-bind="Cart.form.bairro" value="${esc(f.bairro)}" autocomplete="off"></label>`}
      <div class="two2" style="grid-template-columns:2.2fr 1fr"><label class="fld"><span>Cidade</span><input class="in" id="f-cidade" data-bind="Cart.form.cidade" value="${esc(f.cidade)}" autocomplete="address-level2"></label>
        <label class="fld"><span>UF</span><input class="in" id="f-uf" data-bind="Cart.form.uf" value="${esc(f.uf)}" maxlength="2" style="text-transform:uppercase" autocomplete="address-level1"></label></div>`;
  }

  // caixa do frete por distância, logo abaixo do endereço
  function freteBox(C){
    const f = C.frete, ok = C.freteOk(), kmTxt = n => String(n).replace('.', ',');
    let corpo;
    if(f.calculando) corpo = '<p class="hint">Calculando a distância…</p>';
    else if(ok && f.km != null) corpo = `<p class="fr-ok"><b>${kmTxt(f.km)} km</b> até você · frete <b>${brl(C.taxa())}</b></p><p class="hint">${esc(f.rotulo)}</p>`;
    else if(ok && f.padrao) corpo = `<p class="fr-ok">Frete padrão <b>${brl(C.taxa())}</b></p><p class="hint">O restaurante confirma o valor final com você.</p>`;
    else corpo = '<p class="hint">Preencha o endereço acima e toque em calcular.</p>';
    const erro = f.erro ? `<p class="err" role="alert">${esc(f.erro)}</p>${f.fora ? '' : `<button class="btn sm" data-act="fretePadrao">Usar taxa padrão (${brl(DS.S.rest.taxa)})</button>`}` : '';
    return `<div class="frete"><div class="fr-top"><span>Frete por distância</span>
      <button class="btn sm" data-act="calcFrete" ${f.calculando ? 'disabled' : ''}>${ok ? 'Recalcular' : 'Calcular frete'}</button></div>${corpo}${erro}</div>`;
  }

  function pagina(){
    const S = DS.S, r = S.rest, lj = DS.M.Loja.status(), fechado = !lj.aberta && S.papel !== 'funcionario';
    return `<section class="card hero"><div><h2>${esc(r.nome)}</h2><p>${esc(r.banner)}</p></div>
        <div class="facts"><div class="fact">Preparo médio<b>${r.preparo} min</b></div><div class="fact">Entrega<b>${DS.M.Bairro.ativo() ? (DS.M.Bairro.lista().length ? (DS.M.Bairro.menor() === DS.M.Bairro.maior() ? (DS.M.Bairro.menor() > 0 ? brl(DS.M.Bairro.menor()) : 'Grátis') : (DS.M.Bairro.menor() > 0 ? 'a partir de ' + brl(DS.M.Bairro.menor()) : 'grátis em alguns bairros')) : 'consulte') : DS.M.Frete.ativo() ? (r.taxa > 0 ? 'a partir de ' + brl(r.taxa) : 'por distância') : (r.taxa > 0 ? brl(r.taxa) : 'Grátis')}</b></div></div></section>
      ${fechado ? `<div class="loja-aviso" role="status"><b>Estamos fechados no momento</b><span>${esc(DS.M.Loja.mensagem(lj).replace('Estamos fechados no momento.', '').trim() || 'Você pode olhar o cardápio, mas ainda não dá para enviar pedido.')}</span>${r.loja.modo === 'horario' ? '<button class="btn sm" data-act="horarios">Ver horários</button>' : ''}</div>` : ''}
      <div id="lista">${S.categorias.map(c => {
        const ps = S.produtos.filter(p => p.cat === c.id);
        return ps.length ? `<section class="cat" id="cat-${c.id}"><div class="sec-h"><h2>${esc(c.nome)}</h2><span>${ps.length} ${ps.length === 1 ? 'item' : 'itens'}</span></div><div class="grid">${ps.map(produto).join('')}</div></section>` : '';
      }).join('')}<p class="empty" id="semResultado" hidden>Nada encontrado para essa busca.</p></div>`;
  }

  function gaveta(){
    const S = DS.S, C = DS.M.Carrinho, staff = S.papel === 'funcionario', f = C.form, ent = C.modo === 'Entrega', fechada = !staff && !DS.M.Loja.aberta();
    const cab = t => `<div class="dh"><h2>${t}</h2><button class="ib" data-act="fecha" aria-label="Fechar">${svg('close')}</button></div>`;
    const h = cab(staff ? 'Novo pedido' : C.enviado ? 'Pedido enviado' : 'Seu carrinho');

    // confirmação: o pedido já está no sistema; o cliente recebe o link de acompanhamento ao vivo
    if(C.enviado && !staff){
      const e = C.enviado;
      return h + `<div class="db"><div class="ok-box"><div class="tick">${svg('tick')}</div><h3>Pedido #${e.numero} enviado</h3>
        <p class="hint">O restaurante já recebeu. Guarde o link abaixo para ver cada etapa do pedido, ao vivo.</p>
        <input class="in" readonly value="${esc(e.link)}" aria-label="Link de acompanhamento" onfocus="this.select()" style="margin:14px 0 0;font-size:13px">
        ${e.pedido.tipo === 'Delivery' && e.pedido.forma === 'Pix' && DS.M.Pix.ativo() ? '<p class="hint" style="margin-top:12px"><b>Falta pagar o Pix.</b> Toque no botão abaixo para ver o QR Code.</p>' : ''}
        <a class="btn pri blk" href="${esc(e.link)}" target="_blank" rel="noopener">${e.pedido.tipo === 'Delivery' && e.pedido.forma === 'Pix' && DS.M.Pix.ativo() ? 'Pagar com Pix e acompanhar' : 'Acompanhar meu pedido'}</a>
        <button class="btn blk" data-act="copiaLink" data-link="${esc(e.link)}">Copiar link</button>
        ${DS.M.Whats.numero(S.rest.whats).length >= 12 ? `<a class="btn wa blk" href="${esc(DS.M.Whats.checkout(e.pedido))}" target="_blank" rel="noopener" style="min-height:42px;font-size:14.5px">${svg('wa')}Enviar resumo ao restaurante no WhatsApp</a>` : ''}
        <button class="btn blk" data-act="outro">Fazer outro pedido</button></div></div>`;
    }

    if(!C.itens.length){
      return h + `<div class="db"><div class="empty"><p>${staff ? 'Adicione itens pelo cardápio.' : 'Seu pedido está vazio.'}</p><br><button class="btn pri" data-act="fecha">Ver o cardápio</button></div></div>`;
    }

    if(C.revisando && !staff) return cab('Confirme seu pedido') + revisao(C);

    return h + `<div class="db">
      ${C.itens.map((i, ix) => `<div class="ci"><div class="ci-top"><span>${esc(i.nome)}${ops(i)}</span><span>${brl(i.qtd * i.preco)}</span></div>
        <div class="ci-bot"><div class="qty"><button data-act="menos" data-i="${ix}" aria-label="Diminuir">−</button><b>${i.qtd}</b><button data-act="mais" data-i="${ix}" aria-label="Aumentar">+</button></div>
        <input class="in" data-obs="${ix}" value="${esc(i.obs)}" placeholder="Observação (ex.: sem cebola)" aria-label="Observação de ${esc(i.nome)}"></div></div>`).join('')}
      <div class="seg" style="margin-top:16px"><button class="${!ent ? 'on' : ''}" data-act="modo" data-m="Mesa">Na mesa</button><button class="${ent ? 'on' : ''}" data-act="modo" data-m="Entrega">Entrega</button></div>
      ${!ent ? `<label class="fld"><span>Número da mesa</span><select class="in" id="f-mesa" data-bind="Cart.mesaSel"><option value="">Escolha a mesa</option>${S.mesas.map(m => `<option value="${m.id}" ${C.mesaSel === m.id ? 'selected' : ''}>Mesa ${m.numero}</option>`).join('')}</select></label>` : ''}
      <label class="fld"><span>${staff ? 'Nome do cliente' : 'Seu nome'}${staff && !ent ? ' <em>(opcional)</em>' : ''}</span><input class="in" id="f-nome" data-bind="Cart.form.nome" value="${esc(f.nome)}" autocomplete="name"></label>
      <label class="fld"><span>WhatsApp ${!ent || staff ? '<em>(opcional)</em>' : '<em>(o restaurante avisa por ele)</em>'}</span><input class="in" id="f-tel" data-bind="Cart.form.tel" value="${esc(f.tel)}" inputmode="tel" placeholder="(00) 90000-0000" autocomplete="tel"></label>
      ${ent ? enderecoCampos(C) + (DS.M.Bairro.ativo() ? bairroBox(C) : DS.M.Frete.ativo() ? freteBox(C) : '') : ''}
      <div class="fld"><span>Pagamento</span>
        <div class="pay">${['Pix', 'Cartão', 'Dinheiro'].map(x => `<button class="${f.forma === x ? 'on' : ''}" data-act="forma" data-f="${x}">${x}</button>`).join('')}</div>
        ${staff ? '' : ent && f.forma === 'Pix' && DS.M.Pix.ativo() ? '<p class="hint">Depois de enviar o pedido, você recebe o QR Code do Pix para pagar.</p>' : '<p class="hint">O pagamento é feito na entrega ou na mesa.</p>'}</div>
    </div>
    <div class="df">${C.err ? `<p class="err" role="alert">${esc(C.err)}</p>` : fechada ? `<p class="err" role="alert">${esc(DS.M.Loja.mensagem())}</p>` : ''}
      <div class="tot"><span>Subtotal</span><span>${brl(C.subtotal())}</span></div>
      ${ent ? `<div class="tot"><span>Taxa de entrega</span><span>${DS.M.Bairro.ativo() && !DS.M.Bairro.acha(C.form.bairro) ? 'escolha o bairro' : (DS.M.Frete.ativo() && !C.freteOk() ? 'a partir de ' : '') + brl(C.taxa())}</span></div>` : ''}
      <div class="tot g"><span>Total</span><span>${brl(C.total())}</span></div>
      <button class="btn ${staff ? 'pri' : 'pri'} blk" id="btnFinalizar" data-act="${staff ? 'registrar' : 'revisar'}" style="min-height:50px;font-size:16px" ${C.enviando || fechada ? 'disabled' : ''}>${C.enviando ? 'Enviando…' : fechada ? 'Loja fechada' : staff ? 'Registrar pedido' : 'Revisar pedido'}</button>
      ${staff ? '' : '<p class="note">Você confere tudo antes de enviar.</p>'}
    </div>`;
  }

  return { pagina, gaveta, escolha };
})();