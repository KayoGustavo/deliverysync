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

  // cliente -> restaurante, depois de finalizar o pedido
  const avisoAoRestaurante = (numeroPedido, id) => wa(DS.S.rest.whats,
    'Olá! Acabei de fazer o pedido #' + numeroPedido + ' pelo cardápio. Acompanhe: ' + linkAcompanhamento(id));

  // equipe -> cliente (botões do painel)
  const confirmacao = p => wa(p.tel,
    'Olá, ' + (p.cliente || 'tudo bem') + '! Recebemos o seu pedido #' + p.numero + ' no ' + DS.S.rest.nome +
    '. O tempo médio de preparo é de ' + DS.S.rest.preparo + ' minutos.\nAcompanhe ao vivo: ' + linkAcompanhamento(p.id));

  function saidaParaEntrega(p){
    const ent = p.entId ? (DS.S.entregadores.find(e => e.id === p.entId) || {}).nome : '';
    return wa(p.tel,
      'Olá, ' + (p.cliente || 'tudo bem') + '! Seu pedido #' + p.numero + ' saiu para entrega' + (ent ? ' com o ' + ent : '') +
      '.\nAcompanhe ao vivo: ' + linkAcompanhamento(p.id));
  }
  const contatoRestaurante = () => wa(DS.S.rest.whats, 'Olá! Tenho uma dúvida sobre o meu pedido.');

  return { numero, temZap, linkAcompanhamento, avisoAoRestaurante, confirmacao, saidaParaEntrega, contatoRestaurante };
})();
