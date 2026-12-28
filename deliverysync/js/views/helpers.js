/* VIEW · helpers
   Funções pequenas de apresentação usadas por todas as views: escape de HTML, moeda, ícones. */
DS.V.H = (function(){
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const brl = n => 'R$ ' + Number(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sc = s => 's-' + String(s).replace(/\s+/g, '-');           // "Em Preparo" -> "s-Em-Preparo" (classe CSS)
  const mins = t => Math.max(0, Math.floor((Date.now() - t) / 60000));

  const P = {
    menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
    book:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    orders:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    table:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>',
    list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    gear:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
    out:'<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    close:'<path d="M6 6l12 12M18 6L6 18"/>',
    wa:'<path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8z"/><path d="M9 9c0 3.5 3 6.5 6 6l1-1.5-2-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-2z"/>',
    tick:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    print:'<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M8 14h8v6H8z"/>'
  };
  const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  const MARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-13.7 5.6M4 12A8 8 0 0 1 17.7 6.4" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M18.5 2.5v4.6h-4.6M5.5 21.5v-4.6h4.6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICO = {
    burger:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 21a16 12 0 0 1 32 0z" fill="var(--brand)" stroke="var(--ico)" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 24h34l-4 4-4-3-5 3-5-3-5 3-5-3z" fill="var(--gold)" stroke="var(--ico)" stroke-width="2" stroke-linejoin="round"/><rect x="8" y="29" width="32" height="6" rx="3" fill="#7A3E1D" stroke="var(--ico)" stroke-width="2.4"/><path d="M8 38h32a4 4 0 0 1-4 5H12a4 4 0 0 1-4-5z" fill="var(--brand)" stroke="var(--ico)" stroke-width="2.4" stroke-linejoin="round"/></svg>',
    pizza:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 43L6 13C16 6 32 6 42 13z" fill="var(--gold)" stroke="var(--ico)" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 14C16 8 32 8 41 14" fill="none" stroke="var(--brand)" stroke-width="5" stroke-linecap="round"/><circle cx="19" cy="20" r="3.2" fill="#C8341C"/><circle cx="29" cy="21" r="3" fill="#C8341C"/><circle cx="24" cy="30" r="3" fill="#C8341C"/></svg>',
    fries:'<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="12" y="9" width="5" height="20" rx="2" fill="var(--gold)" stroke="var(--ico)" stroke-width="2"/><rect x="19" y="5" width="5" height="24" rx="2" fill="var(--gold)" stroke="var(--ico)" stroke-width="2"/><rect x="26" y="8" width="5" height="21" rx="2" fill="var(--gold)" stroke="var(--ico)" stroke-width="2"/><rect x="33" y="11" width="5" height="18" rx="2" fill="var(--gold)" stroke="var(--ico)" stroke-width="2"/><path d="M9 24h30l-3 19H12z" fill="var(--brand)" stroke="var(--ico)" stroke-width="2.4" stroke-linejoin="round"/></svg>',
    drink:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 14h22l-3 29H16z" fill="#fff" stroke="var(--ico)" stroke-width="2.4" stroke-linejoin="round"/><path d="M14.3 25h19.4l-1.7 18H16z" fill="var(--brand)"/><rect x="11" y="10" width="26" height="5" rx="2" fill="var(--gold)" stroke="var(--ico)" stroke-width="2.2"/><path d="M27 10l4-7h6" fill="none" stroke="var(--ico)" stroke-width="2.4" stroke-linecap="round"/></svg>',
    dessert:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 38V24h34v14z" fill="#fff" stroke="var(--ico)" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 24c0-5 5-6 8-4 3-4 8-4 11 0 3-3 9-3 11 1 3-1 4 1 4 3z" fill="var(--brand)" stroke="var(--ico)" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 31h34" stroke="var(--gold)" stroke-width="3"/><circle cx="24" cy="14" r="3.5" fill="#C8341C" stroke="var(--ico)" stroke-width="2"/><path d="M24 10.5c0-3 2-4.5 4-5" fill="none" stroke="var(--ico)" stroke-width="2" stroke-linecap="round"/></svg>',
    salad:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="16" cy="20" r="6" fill="#6BB04F" stroke="var(--ico)" stroke-width="2"/><circle cx="27" cy="16" r="7" fill="#7DC15E" stroke="var(--ico)" stroke-width="2"/><circle cx="34" cy="22" r="4.5" fill="#C8341C" stroke="var(--ico)" stroke-width="2"/><path d="M6 25h36a18 16 0 0 1-36 0z" fill="#fff" stroke="var(--ico)" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 31h24" stroke="var(--brand)" stroke-width="3" stroke-linecap="round"/></svg>',
    hotdog:'<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="18" width="36" height="16" rx="8" fill="var(--gold)" stroke="var(--ico)" stroke-width="2.4"/><rect x="3" y="21" width="42" height="9" rx="4.5" fill="#C8341C" stroke="var(--ico)" stroke-width="2.4"/><path d="M9 25.5l4-3 4 6 4-6 4 6 4-6 4 6 4-3" fill="none" stroke="var(--gold)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plate:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17" fill="#fff" stroke="var(--ico)" stroke-width="2.4"/><circle cx="24" cy="24" r="10" fill="none" stroke="var(--brand)" stroke-width="3"/></svg>'
  };
  function icoFor(catId){
    const n = ((DS.S.categorias.find(c => c.id === catId) || {}).nome || '').toLowerCase();
    return /lanche|burg/.test(n) ? ICO.burger : /pizza/.test(n) ? ICO.pizza : /por[cç]/.test(n) ? ICO.fries : /bebida|suco|refri/.test(n) ? ICO.drink : ICO.plate;
  }

  // imagens padrão que a equipe escolhe ao cadastrar um item
  const PADROES = [['burger', 'Lanche'], ['hotdog', 'Cachorro-quente'], ['pizza', 'Pizza'], ['fries', 'Porção'], ['plate', 'Prato'], ['salad', 'Salada'], ['dessert', 'Sobremesa'], ['drink', 'Bebida']];
  const arte = k => ICO[k] || ICO.plate;
  // o que aparece no quadrado do item: foto enviada, imagem padrão escolhida ou, sem nada, o desenho da categoria
  function imgProd(p){
    const I = DS.M.Imagem;
    if(I.foto(p.img)) return `<img src="${esc(p.img)}" alt="" loading="lazy" decoding="async">`;
    if(I.padrao(p.img)) return arte(I.chave(p.img));
    return icoFor(p.cat);
  }

  // linha pequena com as opções escolhidas do item ("Grande · Bacon"); vazia quando o item não tem
  const ops = i => i.opcoes && i.opcoes.length ? `<small class="ops">${esc(i.opcoes.join(' · '))}</small>` : '';

  return { esc, brl, sc, mins, svg, MARK, icoFor, PADROES, arte, imgProd, ops };
})();