/* MODEL · Demo (vitrine)
   Liga/desliga toda a camada de demonstração do site: faixa de aviso, convite de venda, aviso do Pix de teste e
   aviso de navegador interno (Instagram/Facebook). Para entregar a um cliente real, troque  ativo: true  por  ativo: false
   e tudo isso some sem mexer em mais nada. */
window.DS = window.DS || { M:{}, V:{}, C:{} };

DS.DEMO = {
  ativo: true,
  whats: '5542998482368',   // seu número com DDI+DDD, só dígitos
  marca: 'Kayo'
};

DS.M.Demo = (function(){
  const D = DS.DEMO;
  const ativo = () => D.ativo === true;
  const whatsOk = () => /^\d{10,15}$/.test(String(D.whats || ''));
  if(ativo() && !whatsOk()) console.warn('DS.DEMO.whats não está preenchido (só dígitos, com DDI+DDD): o convite de venda fica escondido.');

  // navegador interno (Instagram, Facebook): não dá para forçar abrir no Chrome, só avisar
  const internoApp = () => /Instagram|FBAN|FBAV/i.test(navigator.userAgent || '');
  let fechou = false;
  try{ fechou = sessionStorage.getItem('ds-nav-ok') === '1'; }catch(e){}
  const mostraNav = () => ativo() && internoApp() && !fechou;
  function fechaNav(){ fechou = true; try{ sessionStorage.setItem('ds-nav-ok', '1'); }catch(e){} }

  const linkVenda = () => 'https://wa.me/' + D.whats + '?text=' + encodeURIComponent(
    'Olá' + (D.marca && !/^\[/.test(D.marca) ? ', ' + D.marca : '') + '! Vi o cardápio digital de demonstração e quero um site assim para o meu restaurante. Pode me passar um orçamento?');

  return { ativo, whatsOk, mostraNav, fechaNav, linkVenda };
})();