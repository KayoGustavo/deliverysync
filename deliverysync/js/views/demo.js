/* VIEW · Demo (vitrine)
   Só HTML da camada de demonstração; quem decide se aparece é DS.M.Demo. Nunca entra na comanda impressa. */
DS.V.Demo = (function(){
  const { esc, svg } = DS.V.H;
  const on = () => DS.M.Demo.ativo() && DS.S.papel !== 'funcionario';

  // topo das páginas públicas (cardápio e acompanhamento)
  function topo(){
    if(!on()) return '';
    const nav = DS.M.Demo.mostraNav()
      ? `<div class="demo-nav" role="status"><span>Para uma experiência melhor, toque em <b>⋯</b> e escolha <b>"Abrir no navegador"</b>.</span><button class="ib" data-act="demoFechaNav" aria-label="Fechar aviso">${svg('close')}</button></div>` : '';
    return nav + `<div class="demo-faixa" role="note"><b>Site de demonstração</b> — fique à vontade para testar, nenhum pedido real é entregue.</div>`;
  }

  // fim da página do cardápio
  function rodape(){
    if(!on() || !DS.M.Demo.whatsOk()) return '';
    return `<section class="card pad demo-cta"><div><b>Quer um cardápio assim no seu restaurante?</b><p class="hint">Pedidos, painel da equipe e acompanhamento ao vivo, com a sua marca.</p></div>
      <a class="btn wa" target="_blank" rel="noopener" href="${esc(DS.M.Demo.linkVenda())}">Fale comigo</a></section>`;
  }

  // dentro do cartão do Pix, na tela de acompanhamento
  function pix(){
    return DS.M.Demo.ativo() ? `<p class="demo-pix" role="alert"><b>QR Code de demonstração</b> — não faça transferência real.</p>` : '';
  }

  return { topo, rodape, pix };
})();