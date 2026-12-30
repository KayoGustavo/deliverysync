/* VIEW · acompanhar
   Página pública do cliente (?pedido=CÓDIGO): resumo do pedido e linha do tempo das etapas. Sem login. */
DS.V.Acompanhar = (function(){
  const { esc, brl, svg } = DS.V.H;

  const ETAPAS = {
    Pendente:   {titulo:'Pedido recebido',   frase:'O restaurante recebeu o seu pedido e vai confirmar em instantes.'},
    'Em Preparo':{titulo:'Em preparo',        frase:'Seu pedido está sendo preparado agora.'},
    Pronto:     {titulo:'Pronto',            frase:'Seu pedido está pronto.'},
    'Em Rota':  {titulo:'Saiu para entrega', frase:'Seu pedido saiu para entrega e está a caminho.'},
    Entregue:   {titulo:'Entregue',          frase:'Pedido entregue. Bom apetite!'}
  };

  // cancelar: só enquanto o restaurante não aceitou (o banco também confere)
  function cancelavel(d, a){
    if(d.status === 'Pendente'){
      if(!a.confirmando) return `<div class="cc"><button class="btn dng blk" data-act="pedirCancelar">Cancelar pedido</button><p class="hint">Você pode cancelar enquanto o restaurante ainda não aceitou.</p>${a.erroCancel ? `<p class="err" role="alert">${esc(a.erroCancel)}</p>` : ''}</div>`;
      return `<div class="cc cc-sim" role="alertdialog" aria-label="Confirmar cancelamento"><p><b>Cancelar o pedido #${d.numero}?</b></p><p class="hint">Essa ação não pode ser desfeita.</p>
        <div class="acts"><button class="btn dng" data-act="cancelarMeu" ${a.cancelando ? 'disabled' : ''}>${a.cancelando ? 'Cancelando…' : 'Sim, cancelar'}</button><button class="btn" data-act="naoCancelar" ${a.cancelando ? 'disabled' : ''}>Voltar</button></div></div>`;
    }
    if(d.status === 'Cancelado' || d.status === 'Entregue') return '';
    return `<div class="cc"><p class="hint">O restaurante já aceitou o pedido. Para alterar ou cancelar agora, fale com ele pelo WhatsApp.</p>${a.erroCancel ? `<p class="err" role="alert">${esc(a.erroCancel)}</p>` : ''}</div>`;
  }

  // Pix manual: QR Code e "copia e cola" para pagar a entrega; a equipe confirma quando o dinheiro cai
  function pagarPix(d){
    const px = d.restaurante.pix;
    if(d.tipo !== 'Delivery' || d.forma !== 'Pix' || !px || d.status === 'Cancelado') return '';
    if(d.pix_pago) return `<section class="card pad pix-ok" style="margin-top:14px" role="status"><div class="sec-h" style="margin-bottom:2px"><h2>Pix confirmado</h2></div>
      <p class="hint">O restaurante recebeu o seu pagamento. Obrigado!</p></section>`;
    let code;
    try{ code = DS.M.Pix.payload({chave:px.chave, nome:px.nome, cidade:px.cidade, valor:Number(d.total)}); }
    catch(e){ return ''; }
    const whats = DS.M.Whats.numero(d.restaurante.whats).length >= 12
      ? `<a class="btn wa blk" style="margin-top:10px;min-height:44px;font-size:15px" target="_blank" rel="noopener" href="${esc(DS.M.Whats.comprovantePix(d.numero, d.total, d.restaurante.whats))}">${svg('wa')}Enviar comprovante no WhatsApp</a>` : '';
    return `<section class="card pad pix-card" style="margin-top:14px"><div class="sec-h" style="margin-bottom:2px"><h2>Pagar com Pix</h2><span class="pix-valor">${brl(d.total)}</span></div>
      ${DS.V.Demo.pix()}
      <p class="hint">Aguardando o pagamento. O restaurante confirma assim que o Pix chegar.</p>
      ${DS.M.Pix.qrSvg(code)}
      <p class="hint" style="text-align:center;margin:-4px 0 12px">Para: <b>${esc(px.nome)}</b></p>
      <input class="in pix-code" readonly value="${esc(code)}" onfocus="this.select()" aria-label="Pix copia e cola">
      <button class="btn pri blk" style="margin-top:10px" data-act="pixCopiar" data-code="${esc(code)}">Copiar Pix copia e cola</button>
      <ol class="pix-steps"><li>Abra o app do seu banco e escolha <b>Pix</b>.</li><li>Leia o QR Code ou use <b>Pix Copia e Cola</b>.</li><li>Confira o valor e o nome do recebedor, e pague.</li></ol>
      ${whats}</section>`;
  }

  function pagina(){
    const a = DS.S.acomp, d = a.dados;
    if(a.carregando && !d) return `<p class="empty">Carregando o seu pedido…</p>`;
    if(!d) return `<section class="card pad" style="text-align:center"><h2 style="margin-bottom:6px">Pedido não encontrado</h2>
      <p class="hint">${esc(a.erro || 'Confira se o link está completo.')}</p></section>`;

    const mesa = d.tipo === 'Mesa';
    const passos = mesa ? ['Pendente', 'Em Preparo', 'Pronto', 'Entregue'] : ['Pendente', 'Em Preparo', 'Pronto', 'Em Rota', 'Entregue'];
    const cancelado = d.status === 'Cancelado';
    const idx = passos.indexOf(d.status);
    const nomeEtapa = s => s === 'Entregue' && mesa ? 'Servido' : ETAPAS[s].titulo;
    const frase = cancelado ? 'Este pedido foi cancelado. Fale com o restaurante se tiver dúvidas.'
      : d.status === 'Entregue' && mesa ? 'Pedido servido. Bom apetite!'
      : d.status === 'Em Rota' && d.entregador ? 'Seu pedido saiu para entrega com ' + d.entregador + ' e está a caminho.' : ETAPAS[d.status].frase;

    const linha = cancelado
      ? `<div class="cancelado" role="status"><b>Pedido cancelado</b></div>`
      : `<ol class="tl" aria-label="Etapas do pedido">${passos.map((s, i) => {
          const cls = i < idx ? 'feito' : i === idx ? 'feito agora' : 'futuro';
          return `<li class="${cls}"${i === idx ? ' aria-current="step"' : ''}><span class="dot">${i <= idx ? svg('tick') : ''}</span><div><b>${nomeEtapa(s)}</b>${i === idx ? `<small>${esc(frase)}</small>` : ''}</div></li>`;
        }).join('')}</ol>`;

    const local = mesa ? `Mesa ${d.mesa_numero}` : esc(d.endereco || '');
    const whats = DS.M.Whats.numero(d.restaurante.whats);
    return `<section class="card pad">
        <div class="sec-h" style="margin-bottom:4px"><h2>Pedido #${d.numero}</h2><span class="live ${a.aoVivo ? 'on' : ''}">${a.aoVivo ? 'Ao vivo' : 'Atualizando'}</span></div>
        <p class="hint" style="margin-bottom:18px">${esc(d.restaurante.nome)}${!cancelado && d.status === 'Pendente' ? ' · preparo médio de ' + d.restaurante.preparo + ' min' : ''}</p>
        ${linha}
        ${cancelavel(d, a)}
      </section>
      ${pagarPix(d)}
      <section class="card pad" style="margin-top:14px"><div class="sec-h"><h2>Resumo</h2></div>
        ${d.itens.map(i => `<div class="ln"><span>${i.qtd}x ${esc(i.nome)}${DS.V.H.ops(i)}${i.obs ? `<br><small class="hint">${esc(i.obs)}</small>` : ''}</span><span>${brl(i.qtd * i.preco)}</span></div>`).join('')}
        ${Number(d.taxa) > 0 ? `<div class="ln"><span>Taxa de entrega</span><span>${brl(d.taxa)}</span></div>` : ''}
        <div class="ln" style="font-size:18px;font-weight:800;border:0"><span>Total</span><span>${brl(d.total)}</span></div>
        <div class="ln"><span>${mesa ? 'Mesa' : 'Entrega'}</span><span style="text-align:right">${local}</span></div>
        <div class="ln" style="border:0"><span>Pagamento</span><span>${esc(d.forma || '')}</span></div>
      </section>
      ${whats.length >= 12 ? `<a class="btn wa blk" style="margin-top:14px;min-height:46px" target="_blank" rel="noopener" href="${esc(DS.M.Whats.contatoRestaurante())}">${svg('wa')}Falar com o restaurante</a>` : ''}`;
  }

  return { pagina };
})();