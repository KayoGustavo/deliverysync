/* MODEL · WhatsApp
   Links "clique para conversar" (wa.me) e o link de acompanhamento ao vivo do pedido.
   Não usa API: o WhatsApp abre com a mensagem pronta e a pessoa só aperta enviar. */
DS.M.Whats = (function(){
  function numero(raw){
    let d = String(raw || '').replace(/\D/g, '');
    if(d.length && d.length <= 11) d = '55' + d;
    return d;
  }
  const temZap = tel => numero(tel).length >= 12;
  const wa = (num, texto) => 'https://wa.me/' + numero(num) + '?text=' + encodeURIComponent(texto);

  const linkAcompanhamento = id => location.origin + location.pathname + '?pedido=' + encodeURIComponent(id);

  const DIV = '━━━━━━━━━━━━━━━━━━';
  const brl = n => 'R$ ' + Number(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const nomeEntregador = p => p.entId ? ((DS.S.entregadores.find(e => e.id === p.entId) || {}).nome || '') : '';
  const nomeCliente = p => '*' + (p.cliente || 'cliente') + '*';
  const nomeLoja = () => '*' + DS.S.rest.nome + '*';
  const aoVivo = p => '🔗 *Acompanhe seu pedido ao vivo:*\n' + linkAcompanhamento(p.id);

  function dadosPedido(p){
    const ent = p.tipo === 'Delivery';
    const mesa = DS.S.mesas.find(m => m.id === p.mesaId);
    const itens = p.itens.map(i =>
      '• ' + i.qtd + 'x ' + i.nome + ' — ' + brl(i.qtd * i.preco) +
      (i.obs ? '\n   📝 _' + i.obs + '_' : '')
    ).join('\n');
    const sub = p.itens.reduce((s, i) => s + i.qtd * i.preco, 0);
    const taxa = ent ? Number(p.taxa || 0) : 0;
    const pgto = p.forma + (p.forma === 'Dinheiro' ? ' (troco: a combinar)' : '');
    const local = ent
      ? '📍 *Entregar em:* ' + (p.end || '—')
      : '🍽️ *Mesa ' + (mesa ? mesa.numero : '?') + '* (consumo no local)';

    return {
      itens,
      totais: [
        '🛵 *Taxa de entrega:* ' + (taxa > 0 ? brl(taxa) : 'Grátis'),
        '💰 *Total:* ' + brl(sub + taxa),
        '💳 *Pagamento:* ' + pgto,
        local
      ].join('\n')
    };
  }

  // 1) Cliente -> Loja (escrito em 1ª pessoa na visão do cliente)
  function checkout(p){
    const d = dadosPedido(p);
    const msg = [
      'Olá, ' + nomeLoja() + '! 👋',
      'Gostaria de confirmar o meu pedido *#' + p.numero + '*:',
      DIV,
      '*🛒 Meu Pedido*',
      d.itens,
      DIV,
      d.totais,
      '👤 *Nome:* ' + (p.cliente || '—'),
      DIV,
      '🔗 *Link de acompanhamento:*\n' + linkAcompanhamento(p.id)
    ].join('\n');
    return wa(DS.S.rest.whats, msg);
  }

  // 2) Loja -> Cliente: pedido confirmado / em preparo
  function confirmacao(p){
    const d = dadosPedido(p);
    const msg = [
      '✅ *Pedido #' + p.numero + ' confirmado!*',
      '',
      'Olá, ' + nomeCliente(p) + '! Recebemos o seu pedido na ' + nomeLoja() + ' e já começamos a preparar tudo com carinho. 👨‍🍳',
      '⏱️ *Previsão de preparo:* cerca de ' + DS.S.rest.preparo + ' min',
      DIV,
      '*📋 Resumo do seu pedido*',
      d.itens,
      DIV,
      d.totais,
      DIV,
      aoVivo(p)
    ].join('\n');
    return wa(p.tel, msg);
  }

  // 3) Loja -> Cliente: pedido pronto
  function pronto(p){
    const d = dadosPedido(p);
    const aviso = p.tipo === 'Delivery'
      ? '📦 *Seu pedido #' + p.numero + ' está pronto!*\n\nOlá, ' + nomeCliente(p) + '! Seu pedido da ' + nomeLoja() + ' já está embalado e aguardando o entregador para sair. 🚀'
      : '🍽️ *Seu pedido #' + p.numero + ' está pronto!*\n\nOlá, ' + nomeCliente(p) + '! Tudo pronto na ' + nomeLoja() + ' — já estamos levando o seu pedido até a sua mesa! 😋';

    const msg = [
      aviso,
      DIV,
      '*📋 Itens do seu pedido*',
      d.itens,
      DIV,
      d.totais,
      DIV,
      aoVivo(p)
    ].join('\n');
    return wa(p.tel, msg);
  }

  // 4) Loja -> Cliente: saiu para entrega
  function saidaParaEntrega(p){
    const d = dadosPedido(p);
    const ent = nomeEntregador(p);
    const msg = [
      '🛵 *Seu pedido #' + p.numero + ' saiu para entrega!*',
      '',
      'Olá, ' + nomeCliente(p) + '! Boas notícias: seu pedido da ' + nomeLoja() + ' já está a caminho do seu endereço! 🙌',
      ent ? '🧑 *Entregador:* ' + ent : '',
      DIV,
      d.totais,
      DIV,
      '*🛒 Itens do pedido*',
      d.itens,
      DIV,
      aoVivo(p)
    ].filter(Boolean).join('\n');
    return wa(p.tel, msg);
  }

  const contatoRestaurante = () => wa(DS.S.rest.whats, 'Olá, ' + DS.S.rest.nome + '! Tenho uma dúvida sobre o meu pedido.');

  return { numero, temZap, linkAcompanhamento, checkout, confirmacao, pronto, saidaParaEntrega, contatoRestaurante };
})();