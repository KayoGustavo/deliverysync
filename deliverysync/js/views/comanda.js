/* VIEW · comanda
   Monta a página impressa para impressora térmica de 80 mm (também sai bem em A4).
   Só preto e branco, letras grandes, tudo o que a cozinha e o entregador precisam. */
DS.V.Comanda = (function(){
  const { esc, brl } = DS.V.H;
  const dois = n => String(n).padStart(2, '0');
  const quando = t => { const d = new Date(t); return dois(d.getDate()) + '/' + dois(d.getMonth() + 1) + ' ' + dois(d.getHours()) + ':' + dois(d.getMinutes()); };

  const CSS = `
    @page{size:80mm auto;margin:0}
    *{box-sizing:border-box}
    html,body{margin:0;background:#fff}
    body{width:80mm;padding:4mm 4mm 10mm;color:#000;font:13px/1.35 "Courier New",ui-monospace,Menlo,monospace;
      -webkit-print-color-adjust:exact;print-color-adjust:exact}
    .nome{text-align:center;font-size:15px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
    .num{text-align:center;font-size:44px;line-height:1.05;font-weight:800;margin:4px 0 2px}
    .tipo{background:#000;color:#fff;text-align:center;font-size:20px;font-weight:800;letter-spacing:.14em;padding:5px 0;margin:4px 0 6px}
    .meta{text-align:center;font-size:11.5px}
    .hr{border-top:2px dashed #000;margin:8px 0}
    .tt{font-size:11.5px;font-weight:700;letter-spacing:.16em;margin:0 0 5px}
    .ln{display:flex;justify-content:space-between;gap:8px}
    .ln b{font-weight:700}
    .big{font-size:15px;font-weight:700}
    .end{font-size:16px;font-weight:800;line-height:1.25;margin:3px 0}
    .it{display:flex;gap:8px;align-items:flex-start;margin:5px 0 0;font-size:15px;font-weight:700}
    .it .q{width:34px;flex:none;font-size:18px;font-weight:800}
    .it .n{flex:1}
    .it .v{white-space:nowrap;font-weight:400;font-size:13px;padding-top:2px}
    .ob{margin:1px 0 0 42px;font-size:14px;font-weight:800}
    .tot{font-size:22px;font-weight:800;margin-top:4px}
    .rod{text-align:center;font-size:11px;margin-top:10px}
  `;

  function html(p){
    const S = DS.S, ent = p.tipo === 'Delivery';
    const mesa = !ent ? DS.M.Mesa.porId(p.mesaId) : null;
    const nomeEnt = p.entId ? ((S.entregadores.find(e => e.id === p.entId) || {}).nome || '') : '';
    const sub = p.itens.reduce((s, i) => s + i.qtd * i.preco, 0), taxa = ent ? Number(p.taxa) : 0;
    const linha = (a, b) => `<div class="ln"><span>${a}</span><span>${b}</span></div>`;

    const itens = p.itens.map(i => `<div class="it"><span class="q">${i.qtd}x</span><span class="n">${esc(i.nome)}</span><span class="v">${brl(i.qtd * i.preco)}</span></div>`
      + (i.opcoes && i.opcoes.length ? `<div class="ob">+ ${esc(i.opcoes.join(', '))}</div>` : '')
      + (i.obs ? `<div class="ob">&gt;&gt; ${esc(i.obs)}</div>` : '')).join('');

    const quem = [
      p.cliente ? `<div class="ln"><span>Cliente</span><b>${esc(p.cliente)}</b></div>` : '',
      p.tel ? `<div class="ln"><span>Tel.</span><b>${esc(p.tel)}</b></div>` : ''
    ].join('');

    const entrega = ent ? `<div class="hr"></div><div class="tt">ENTREGAR EM</div>
      <div class="end">${esc(p.end || '—')}</div>
      ${p.km != null ? linha('Distância', '<b>' + String(p.km).replace('.', ',') + ' km</b>') : ''}
      ${nomeEnt ? linha('Entregador', '<b>' + esc(nomeEnt) + '</b>') : ''}` : '';

    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Comanda #${p.numero}</title><style>${CSS}</style></head><body>
      <div class="nome">${esc(S.rest.nome)}</div>
      <div class="num">#${p.numero}</div>
      <div class="tipo">${ent ? 'ENTREGA' : 'MESA ' + esc(mesa ? mesa.numero : '?')}</div>
      <div class="meta">Pedido ${quando(p.criado)}<br>Impresso ${quando(Date.now())}</div>
      ${quem ? '<div class="hr"></div>' + quem : ''}
      ${entrega}
      <div class="hr"></div><div class="tt">ITENS</div>${itens}
      <div class="hr"></div>
      ${linha('Subtotal', brl(sub))}
      ${ent ? linha('Taxa de entrega', taxa > 0 ? brl(taxa) : 'Grátis') : ''}
      <div class="ln tot"><span>TOTAL</span><span>${brl(sub + taxa)}</span></div>
      <div class="ln big" style="margin-top:6px"><span>Pagamento</span><span>${esc(p.forma || '')}${p.pago || p.pixPago ? ' · PAGO' : ''}</span></div>
      <div class="rod">${p.origem === 'Balcão' ? 'Pedido de balcão' : 'Pedido pelo cardápio'}</div>
    </body></html>`;
  }

  return { html };
})();