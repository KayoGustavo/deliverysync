/* MODEL · WhatsApp
   Links "clique para conversar" (wa.me) e o link de acompanhamento ao vivo do pedido.
   Não usa API: o WhatsApp abre com a mensagem pronta e a pessoa só aperta enviar. */
DS.M.Whats = (function(){
  // só dígitos, com 55 na frente quando o número vem sem código do país
  function numero(raw){
    let d = String(raw || '').replace(/\D/g, '');
    if(d.length && d.length <= 11) d = '55' + d;
    return d;
  }
  const temZap = tel => numero(tel).length >= 12;
  const wa = (num, texto) => 'https://wa.me/' + numero(num) + '?text=' + encodeURIComponent(texto);

  // ex.: https://seusite.com/index.html?pedido=<código do pedido>
  const linkAcompanhamento = id => location.origin + location.pathname + '?pedido=' + encodeURIComponent(id);

  const DIV = '━━━━━━━━━━━━━━━━━━';
  const brl = n => 'R$ ' + Number(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const nomeEntregador = p => p.entId ? ((DS.S.entregadores.find(e => e.id === p.entId) || {}).nome || '') : '';
  const aoVivo = p => '🔗 *Acompanhe ao vivo:*\n' + linkAcompanhamento(p.id);

  // resumo usado por todas as mensagens
  function resumo(p){
    const ent = p.tipo === 'Delivery', mesa = DS.S.mesas.find(m => m.id === p.mesaId);
    const itens = p.itens.map(i => '• ' + i.qtd + 'x ' + i.nome + (i.opcoes && i.opcoes.length ? ' (' + i.opcoes.join(', ') + ')' : '') + ' — ' + brl(i.qtd * i.preco) + (i.obs ? '\n   📝 _' + i.obs + '_' : '')).join('\n');
    const sub = p.itens.reduce((s, i) => s + i.qtd * i.preco, 0), taxa = ent ? Number(p.taxa) : 0;
    return [
      '🏪 *' + DS.S.rest.nome + '*',
      '👤 *Cliente:* ' + (p.cliente || '—'),
      '🧾 *Pedido:* #' + p.numero,
      DIV, '*🛒 Itens*', itens, DIV,
      '🛵 *Taxa de entrega:* ' + (taxa > 0 ? brl(taxa) : 'Grátis'),
      '💰 *Total:* ' + brl(sub + taxa),
      '💳 *Pagamento:* ' + p.forma + (p.forma === 'Dinheiro' ? ' (troco: a combinar)' : '') + (p.forma === 'Pix' && p.pixPago ? ' ✅ pago' : ''),
      ent ? '📍 *Endereço:* ' + (p.end || '—') : '🍽️ *Mesa ' + (mesa ? mesa.numero : '?') + '* (consumo no local)'
    ].join('\n');
  }
  const montar = (cabecalho, p) => cabecalho + '\n' + DIV + '\n' + resumo(p) + '\n' + DIV + '\n' + aoVivo(p);
  const nome = p => '*' + (p.cliente || 'cliente') + '*';

  // 1) Cliente -> Loja (depois de finalizar)
  const checkout = p => wa(DS.S.rest.whats, montar('🆕 *NOVO PEDIDO*', p));

  // 2) Equipe -> Cliente: confirmado / em preparo
  const confirmacao = p => wa(p.tel, montar(
    '✅ *Pedido confirmado!*\nOlá, ' + nome(p) + '! Já estamos preparando o seu pedido.\n⏱️ *Previsão:* cerca de ' + DS.S.rest.preparo + ' min', p));

  // 3) Equipe -> Cliente: pronto (entrega: aguardando entregador; mesa: indo para a mesa)
  const pronto = p => wa(p.tel, montar(p.tipo === 'Delivery'
    ? '📦 *Pedido pronto e embalado!*\nOlá, ' + nome(p) + '! Seu pedido está pronto e aguardando o entregador.'
    : '🍽️ *Pedido pronto!*\nOlá, ' + nome(p) + '! Seu pedido está pronto e já vai para a sua mesa.', p));

  // 4) Equipe -> Cliente: saiu para entrega
  function saidaParaEntrega(p){
    const ent = nomeEntregador(p);
    return wa(p.tel, montar('🛵 *Saiu para entrega!*\nOlá, ' + nome(p) + '! Seu pedido está a caminho.' + (ent ? '\n🧑 *Entregador:* ' + ent : ''), p));
  }
  // cliente -> loja: avisa que pagou o Pix (para mandar o comprovante)
  const comprovantePix = (numero, total, num) => wa(num, '💸 *Paguei o Pix do pedido #' + numero + '*\n💰 *Valor:* ' + brl(total) + '\nSegue o comprovante:');
  const contatoRestaurante = () => wa(DS.S.rest.whats, 'Olá! Tenho uma dúvida sobre o meu pedido.');

  return { numero, temZap, linkAcompanhamento, checkout, confirmacao, pronto, saidaParaEntrega, contatoRestaurante, comprovantePix };
})();