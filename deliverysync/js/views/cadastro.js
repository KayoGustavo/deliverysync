/* VIEW · cadastro: itens do cardápio e ajustes do restaurante */
DS.V.Cadastro = (function(){
  const H = DS.V.H, { esc, svg } = H;
  const CORES = ['#FF6B00', '#E53935', '#D81B60', '#8E24AA', '#1E88E5', '#00897B', '#43A047', '#F9A825'];

  // ---- itens do cardápio: lista por categoria, com editor (criar, editar, excluir, foto) ----
  const ED = () => DS.Ed || {catAberto:false, f:null};

  function linhaItem(p, ix, total){
    return `<div class="it-row ${p.disp ? '' : 'off'}">
      <div class="ic sm">${H.imgProd(p)}</div>
      <div class="it-t"><b>${esc(p.nome)}</b><small>${esc(p.desc) || 'Sem descrição'}${p.ops && p.ops.length ? ` · <span class="op-tag">${p.ops.length} ${p.ops.length === 1 ? 'grupo' : 'grupos'} de opções</span>` : ''}</small></div>
      <input class="in it-preco" type="number" step="0.10" min="0" value="${p.preco.toFixed(2)}" data-chg="preco" data-id="${p.id}" aria-label="Preço de ${esc(p.nome)}">
      <label class="switch"><input type="checkbox" data-chg="disp" data-id="${p.id}" ${p.disp ? 'checked' : ''} aria-label="Disponível: ${esc(p.nome)}"><i></i></label>
      <div class="it-ac">
        <button class="btn sm" data-act="itemMove" data-id="${p.id}" data-d="-1" ${ix === 0 ? 'disabled' : ''} aria-label="Subir ${esc(p.nome)}">↑</button>
        <button class="btn sm" data-act="itemMove" data-id="${p.id}" data-d="1" ${ix === total - 1 ? 'disabled' : ''} aria-label="Descer ${esc(p.nome)}">↓</button>
        <button class="btn sm" data-act="editaItem" data-id="${p.id}">Editar</button>
      </div></div>`;
  }

  function painelCategorias(){
    const S = DS.S, n = S.categorias.length;
    return `<section class="card pad cat-box"><div class="sec-h"><h2>Categorias</h2><span>Nome, ordem no cardápio e exclusão</span></div>
      ${S.categorias.map((c, i) => `<div class="cat-row">
        <input class="in" value="${esc(c.nome)}" maxlength="40" data-chg="catNome" data-id="${c.id}" aria-label="Nome da categoria">
        <button class="btn sm" data-act="catMove" data-id="${c.id}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir categoria">↑</button>
        <button class="btn sm" data-act="catMove" data-id="${c.id}" data-d="1" ${i === n - 1 ? 'disabled' : ''} aria-label="Descer categoria">↓</button>
        <button class="btn sm dng" data-act="catExcluir" data-id="${c.id}">Excluir</button></div>`).join('')}
      <div class="cat-row"><input class="in" id="nova-cat" maxlength="40" placeholder="Nova categoria (ex.: Sobremesas)" aria-label="Nova categoria">
        <button class="btn pri sm" data-act="catNova">Adicionar</button></div></section>`;
  }

  function itens(){
    const S = DS.S, e = ED();
    const grupos = S.categorias.map(c => ({nome:c.nome, lista:S.produtos.filter(p => p.cat === c.id)}));
    const solto = S.produtos.filter(p => !S.categorias.some(c => c.id === p.cat));
    if(solto.length) grupos.push({nome:'Sem categoria', lista:solto});
    return `<div class="it-bar"><button class="btn pri" data-act="novoItem">${svg('plus')}Novo item</button>
        <button class="btn" data-act="catPainel" aria-expanded="${!!e.catAberto}">Categorias</button></div>
      ${e.catAberto ? painelCategorias() : ''}
      ${S.produtos.length ? '' : '<p class="hint" style="margin:10px 0">Nenhum item ainda. Toque em <b>Novo item</b>.</p>'}
      ${grupos.filter(g => g.lista.length).map(g => `<section class="card it-grp"><div class="it-gh"><h2>${esc(g.nome)}</h2><span>${g.lista.length} ${g.lista.length === 1 ? 'item' : 'itens'}</span></div>
        ${g.lista.map((p, i) => linhaItem(p, i, g.lista.length)).join('')}</section>`).join('')}`;
  }

  // opções do item: grupos (Tamanho, Borda, Extras...) e, em cada um, as opções com preço a mais
  function opcoesEditor(f){
    const O = DS.M.Opcoes, gs = f.ops || [];
    return `<div class="op-ed"><div class="op-ed-h"><b>Opções do item</b><small>Tamanho, borda, extras... cada opção pode custar a mais. Deixe sem nada se o item não tem opções.</small></div>
      ${gs.map((g, gi) => `<div class="op-gr">
        <div class="op-gr-h"><input class="in" id="opg-${gi}" data-bind="Ed.f.ops.${gi}.nome" value="${esc(g.nome)}" maxlength="40" placeholder="Nome do grupo (ex.: Tamanho)" aria-label="Nome do grupo">
          <button class="btn sm dng" data-act="opGrupoRm" data-g="${gi}" aria-label="Remover o grupo ${esc(g.nome)}">Remover</button></div>
        <select class="in" data-bind="Ed.f.ops.${gi}.tipo" aria-label="Como o cliente escolhe">${O.TIPOS.map(t => `<option value="${t[0]}" ${g.tipo === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select>
        ${g.itens.map((o, oi) => `<div class="op-ln"><input class="in" id="opn-${gi}-${oi}" data-bind="Ed.f.ops.${gi}.itens.${oi}.nome" value="${esc(o.nome)}" maxlength="60" placeholder="Opção (ex.: Grande)" aria-label="Nome da opção">
          <input class="in op-pr" inputmode="decimal" data-bind="Ed.f.ops.${gi}.itens.${oi}.preco" value="${esc(o.preco)}" placeholder="+ R$ 0,00" aria-label="Preço a mais da opção">
          <button class="btn sm" data-act="opOpcaoRm" data-g="${gi}" data-o="${oi}" aria-label="Remover a opção ${esc(o.nome)}">✕</button></div>`).join('')}
        <button class="btn sm" data-act="opOpcaoNova" data-g="${gi}" ${g.itens.length >= 20 ? 'disabled' : ''}>+ Opção</button></div>`).join('')}
      <button class="btn" data-act="opGrupoNovo" ${gs.length >= 8 ? 'disabled' : ''}>+ Grupo de opções</button></div>`;
  }

  // janela de criar/editar item (desenhada pelo controller dentro de #modal-itens)
  function editor(){
    const e = ED(), f = e.f; if(!f) return '';
    const S = DS.S, I = DS.M.Imagem, novo = !f.id;
    const prev = H.imgProd({img:f.img, cat:f.cat});
    return `<div class="mdl-bg" data-act="fechaEditor"></div>
      <div class="mdl-box" role="dialog" aria-modal="true" aria-label="${novo ? 'Novo item' : 'Editar item'}">
        <div class="mdl-h"><h2>${novo ? 'Novo item' : 'Editar item'}</h2><button class="btn sm" data-act="fechaEditor">Fechar</button></div>
        <div class="mdl-b">
          <div class="ed-img"><div class="ic big">${prev}</div>
            <div class="ed-img-ac"><label class="btn sm ${f.enviando ? 'dis' : ''}">${f.enviando ? 'Enviando…' : 'Enviar foto'}
                <input type="file" accept="image/jpeg,image/png,image/webp" data-chg="imgFoto" ${f.enviando ? 'disabled' : ''} hidden></label>
              ${f.img ? '<button class="btn sm" data-act="imgAuto">Tirar imagem</button>' : ''}
              <small class="hint">${I.foto(f.img) ? 'Foto enviada.' : I.padrao(f.img) ? 'Imagem padrão.' : 'Sem imagem: usa o desenho da categoria.'}</small></div></div>
          <div class="ed-pad" role="group" aria-label="Imagens padrão">${H.PADROES.map(([k, nome]) =>
            `<button type="button" class="pad-b ${f.img === 'p:' + k ? 'on' : ''}" data-act="imgPadrao" data-k="${k}" title="${nome}" aria-label="${nome}" aria-pressed="${f.img === 'p:' + k}">${H.arte(k)}<span>${nome}</span></button>`).join('')}</div>
          <label class="fld"><span>Nome</span><input class="in" id="ed-nome" data-bind="Ed.f.nome" maxlength="80" value="${esc(f.nome)}"></label>
          <label class="fld"><span>Descrição <em>(opcional)</em></span><textarea class="in" rows="3" maxlength="300" data-bind="Ed.f.desc">${esc(f.desc)}</textarea></label>
          <div class="two2"><label class="fld"><span>Preço (R$)</span><input class="in" id="ed-preco" inputmode="decimal" placeholder="0,00" data-bind="Ed.f.preco" value="${esc(f.preco)}"></label>
            <label class="fld"><span>Categoria</span><select class="in" data-bind="Ed.f.cat">${S.categorias.map(c => `<option value="${c.id}" ${f.cat === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label></div>
          <label class="ed-disp"><span class="switch"><input type="checkbox" data-chg="edDisp" ${f.disp ? 'checked' : ''}><i></i></span><span>Disponível no cardápio</span></label>
          ${opcoesEditor(f)}
          ${f.erro ? `<p class="err" role="alert">${esc(f.erro)}</p>` : ''}
        </div>
        <div class="mdl-f">${novo ? '<span></span>' : '<button class="btn dng" data-act="excluiItem">Excluir item</button>'}
          <div><button class="btn" data-act="fechaEditor">Cancelar</button>
          <button class="btn pri" data-act="salvaItem" ${f.salvando || f.enviando ? 'disabled' : ''}>${f.salvando ? 'Salvando…' : 'Salvar'}</button></div></div>
      </div>`;
  }

  // Pix manual: cadastro da chave. O estado do formulário fica em DS.S.pixf (só vale até salvar).
  function pixForm(){
    const S = DS.S, P = DS.M.Pix, px = S.rest.pix, ativo = P.ativo();
    if(!S.pixf) S.pixf = {tipo:P.tipoDe(px.chave), chave:P.mostra(px.chave), nome:px.nome || P.limpa(S.rest.nome, 25), cidade:px.cidade || P.limpa(S.rest.end.cidade, 15), erro:'', teste:false};
    const f = S.pixf, dica = {cpf:'000.000.000-00', cnpj:'00.000.000/0000-00', cel:'(00) 90000-0000', email:'voce@exemplo.com', evp:'Cole a chave aleatória inteira'}[f.tipo];
    let teste = '';
    if(f.teste && ativo){
      try{ const code = P.doRest(px, 1); teste = `<div class="pix-box" style="margin-top:12px"><p class="hint">QR Code de teste de <b>R$ 1,00</b>. Leia com o app do seu banco e confira o nome do recebedor. Se pagar, o dinheiro vai para a sua própria conta.</p>${P.qrSvg(code)}
        <input class="in pix-code" readonly value="${esc(code)}" onfocus="this.select()" aria-label="Pix copia e cola de teste"></div>`; }catch(e){}
    }
    return `<section class="card pad"><div class="sec-h"><h2>Pix</h2></div>
      ${ativo ? `<p class="pix-st">Pix ativo: <b>${esc(P.mostra(px.chave))}</b><br><small class="hint">${esc(px.nome)} · ${esc(px.cidade)}</small></p>`
        : '<p class="hint" style="margin-bottom:12px">Sem chave cadastrada, o cliente que escolhe Pix paga na entrega. Com a chave, ele recebe o QR Code logo após enviar o pedido e você confirma o pagamento no painel.</p>'}
      <div class="two2" style="grid-template-columns:1fr 1.6fr"><label class="fld"><span>Tipo da chave</span><select class="in" data-bind="S.pixf.tipo" data-chg="pixTipo">${P.TIPOS.map(t => `<option value="${t[0]}" ${f.tipo === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select></label>
        <label class="fld"><span>Chave Pix</span><input class="in" id="pix-chave" data-bind="S.pixf.chave" value="${esc(f.chave)}" placeholder="${dica}" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>
      <div class="two2"><label class="fld"><span>Nome do recebedor <em>(até 25)</em></span><input class="in" data-bind="S.pixf.nome" value="${esc(f.nome)}" maxlength="25" autocomplete="off"></label>
        <label class="fld"><span>Cidade <em>(até 15)</em></span><input class="in" data-bind="S.pixf.cidade" value="${esc(f.cidade)}" maxlength="15" autocomplete="off"></label></div>
      <p class="hint" style="margin:-4px 0 12px">O nome e a cidade aparecem no app do banco de quem vai pagar. Acentos e símbolos são tirados automaticamente.</p>
      ${f.erro ? `<p class="err" role="alert">${esc(f.erro)}</p>` : ''}
      <div class="acts"><button class="btn pri" data-act="pixSalva">Salvar Pix</button>
        ${ativo ? `<button class="btn" data-act="pixTeste">${f.teste ? 'Esconder QR de teste' : 'Ver QR de teste'}</button><button class="btn dng" data-act="pixRemove">Remover Pix</button>` : ''}</div>
      ${teste}</section>`;
  }

  // Horário de funcionamento: grade da semana + o mesmo seletor aberta/fechada/seguir horário da tela de Pedidos
  function horarioForm(){
    const l = DS.S.rest.loja, M = DS.M.Loja, st = M.status();
    const b = (m, t) => `<button class="chip ${l.modo === m ? 'on' : ''}" data-act="lojaModo" data-m="${m}">${t}</button>`;
    const lin = M.DIAS.map((nome, d) => { const h = l.horarios[d];
      return `<div class="hr-row ${h ? '' : 'off'}"><label class="hr-dia"><input type="checkbox" data-chg="diaAberto" data-d="${d}" ${h ? 'checked' : ''}><span>${nome}</span></label>
        ${h ? `<input class="in" type="time" data-chg="hora" data-d="${d}" data-k="ab" value="${h.ab}" aria-label="${nome}: abre às"><span>às</span><input class="in" type="time" data-chg="hora" data-d="${d}" data-k="fe" value="${h.fe}" aria-label="${nome}: fecha às">` : '<em class="hint" style="grid-column:2/5">Fechado</em>'}</div>`; }).join('');
    return `<section class="card pad"><div class="sec-h"><h2>Horário de funcionamento</h2></div>
      <p class="hint" style="margin-bottom:10px">Agora: <b>${esc(st.texto)}</b>, ${esc(st.detalhe)}. Fora do horário o cliente vê o cardápio, mas não consegue enviar pedido.</p>
      <div class="chips" role="group" aria-label="Situação da loja">${b('aberta', 'Aberta')}${b('fechada', 'Fechada')}${b('horario', 'Seguir horário')}</div>
      <p class="hint" style="margin:-6px 0 12px"><b>Seguir horário</b> abre e fecha a loja sozinha pela grade abaixo, e o cliente vê os horários no botão do cardápio. <b>Aberta</b> e <b>Fechada</b> valem na hora, ignoram a grade e escondem os horários do cliente.</p>
      ${lin}
      <div class="acts" style="margin-top:12px"><button class="btn sm" data-act="horarioTodos">Copiar a segunda para todos os dias</button></div>
      <p class="hint" style="margin-top:10px">Para fechar depois da meia-noite, use um fechamento menor que a abertura (ex.: 18:00 às 02:00). Horário de Brasília.</p></section>`;
  }

  // ---- Ajustes: quatro abas (Geral, Horário, Entrega, Pagamento). A aba aberta fica em DS.S.ajTab. ----
  const ABAS = [['geral', 'Geral'], ['horario', 'Horário'], ['entrega', 'Entrega'], ['pagamento', 'Pagamento']];

  function abaGeral(){
    const r = DS.S.rest;
    return `<section class="card pad"><div class="sec-h"><h2>Restaurante</h2><span>Como o cardápio aparece para o cliente</span></div>
        <label class="fld"><span>Nome</span><input class="in" data-bind="S.rest.nome" value="${esc(r.nome)}"></label>
        <label class="fld"><span>Frase do banner</span><input class="in" data-bind="S.rest.banner" value="${esc(r.banner)}"></label>
        <div class="fld"><span>Cor da marca</span><div class="sw">${CORES.map(c => `<button style="background:${c}" class="${r.cor.toLowerCase() === c.toLowerCase() ? 'on' : ''}" data-act="cor" data-c="${c}" aria-label="Cor ${c}"></button>`).join('')}</div></div>
        <label class="fld"><span>Logo <em>(imagem até 500 KB)</em></span><input class="in" type="file" accept="image/*" data-chg="logo"></label>
        ${r.logo ? '<button class="btn sm" data-act="tiraLogo">Remover logo</button>' : ''}</section>
      <section class="card pad"><div class="sec-h"><h2>Contato e preparo</h2></div>
        <label class="fld"><span>WhatsApp do restaurante <em>(com DDD)</em></span><input class="in" id="ajWhats" data-bind="S.rest.whats" value="${esc(r.whats)}" inputmode="tel"></label>
        <p class="hint" style="margin:-4px 0 14px">O número padrão é fictício. Troque pelo do seu restaurante: é para ele que o cliente pode avisar do pedido e pedir ajuda.</p>
        <label class="fld"><span>Preparo médio (min)</span><input class="in" type="number" step="5" min="0" data-bind="S.rest.preparo" data-num="1" value="${r.preparo}"></label></section>`;
  }

  function abaEntrega(){
    const S = DS.S, r = S.rest, e = r.end, F = DS.M.Frete, dist = r.freteModo === 'distancia', bai = r.freteModo === 'bairro';
    // situação do local no mapa: salvo, desatualizado (o endereço mudou) ou ainda não definido
    const osm = r.lat != null ? `https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=17/${r.lat}/${r.lon}` : '';
    let localizado = 'Local ainda não definido: sem ele o frete por distância fica desligado.';
    if(r.lat != null){
      const velho = F.norm(DS.M.Cep.compor(e)) !== e.loc;
      localizado = velho
        ? '⚠️ O endereço mudou desde a última vez. Toque em <b>Localizar no mapa</b> de novo.'
        : `Local salvo: <b>${esc(e.rotulo || 'ok')}</b> · <a href="${osm}" target="_blank" rel="noopener">conferir no mapa</a>`;
    }
    if(!F.temChave()) localizado += '<br>A chave do mapa ainda não foi colocada em <code>js/models/frete.js</code>.';
    const frete = `<section class="card pad"><div class="sec-h"><h2>Taxa de entrega</h2></div>
        <label class="fld"><span>Como cobrar</span><select class="in" data-bind="S.rest.freteModo" data-chg="freteModo">
          <option value="fixo" ${!dist && !bai ? 'selected' : ''}>Taxa fixa</option>
          <option value="bairro" ${bai ? 'selected' : ''}>Por bairro</option>
          <option value="distancia" ${dist ? 'selected' : ''}>Por distância</option></select></label>
        ${bai ? '' : `<label class="fld"><span>${dist ? 'Taxa base (R$)' : 'Taxa de entrega (R$)'}</span><input class="in" type="number" step="0.5" min="0" data-bind="S.rest.taxa" data-num="1" value="${r.taxa}"></label>`}
        ${dist ? `<p class="hint" style="margin:-4px 0 12px">A taxa base cobre os primeiros km. Depois, cada km a mais soma o valor abaixo.</p>
        <div class="two2"><label class="fld"><span>Km incluídos na taxa</span><input class="in" type="number" step="0.5" min="0" data-bind="S.rest.kmIncluso" data-num="1" value="${r.kmIncluso}"></label>
        <label class="fld"><span>Cada km a mais (R$)</span><input class="in" type="number" step="0.5" min="0" data-bind="S.rest.porKm" data-num="1" value="${r.porKm}"></label></div>
        <label class="fld"><span>Distância máxima de entrega (km)</span><input class="in" type="number" step="1" min="1" data-bind="S.rest.raioMax" data-num="1" value="${r.raioMax}"></label>` : bai ? '<p class="hint">O cliente escolhe o bairro e paga a taxa dele. Cadastre os bairros no cartão abaixo.</p>' : '<p class="hint">Todo pedido de entrega paga o mesmo valor. Para cobrar por bairro ou pela distância, mude em <b>Como cobrar</b>.</p>'}</section>`;
    const bairros = bai ? `<section class="card pad"><div class="sec-h"><h2>Bairros atendidos</h2><span>O cliente escolhe um da lista</span></div>
        ${r.bairros.map((b, i) => `<div class="op-ln" style="margin-bottom:8px"><input class="in" id="br-${i}" data-bind="S.rest.bairros.${i}.nome" value="${esc(b.nome)}" maxlength="60" placeholder="Nome do bairro" aria-label="Nome do bairro">
          <input class="in op-pr" type="number" step="0.5" min="0" data-bind="S.rest.bairros.${i}.taxa" data-num="1" value="${b.taxa}" aria-label="Taxa de entrega de ${esc(b.nome) || 'este bairro'} em reais">
          <button class="btn sm" data-act="bairroRm" data-i="${i}" aria-label="Remover ${esc(b.nome) || 'bairro'}">✕</button></div>`).join('') || '<p class="hint" style="margin-bottom:10px">Nenhum bairro ainda. Sem bairros, ninguém consegue pedir entrega.</p>'}
        <button class="btn" data-act="bairroNovo" ${r.bairros.length >= 200 ? 'disabled' : ''}>+ Bairro</button>
        <p class="hint" style="margin-top:10px">Cada linha é um bairro e a taxa em R$ (0 = entrega grátis). Linhas sem nome e nomes repetidos são ignorados.</p></section>` : '';
    const local = dist ? `<section class="card pad"><div class="sec-h"><h2>Endereço do restaurante</h2><span>A distância é medida a partir dele</span></div>
        <div class="fld"><span>CEP</span><div class="cep-row"><input class="in" id="r-cep" data-bind="S.rest.end.cep" data-chg="cepRest" value="${esc(e.cep)}" inputmode="numeric" maxlength="9" placeholder="00000-000" autocomplete="off"><button class="btn" data-act="buscaCepRest">Buscar</button></div></div>
        <label class="fld"><span>Rua</span><input class="in" id="r-rua" data-bind="S.rest.end.rua" value="${esc(e.rua)}" autocomplete="off"></label>
        <div class="two2" style="grid-template-columns:1fr 1.4fr"><label class="fld"><span>Número</span><input class="in" id="r-num" data-bind="S.rest.end.num" value="${esc(e.num)}" inputmode="numeric" autocomplete="off"></label>
          <label class="fld"><span>Bairro</span><input class="in" id="r-bairro" data-bind="S.rest.end.bairro" value="${esc(e.bairro)}" autocomplete="off"></label></div>
        <div class="two2" style="grid-template-columns:2.2fr 1fr"><label class="fld"><span>Cidade</span><input class="in" id="r-cidade" data-bind="S.rest.end.cidade" value="${esc(e.cidade)}" autocomplete="off"></label>
          <label class="fld"><span>UF</span><input class="in" id="r-uf" data-bind="S.rest.end.uf" value="${esc(e.uf)}" maxlength="2" style="text-transform:uppercase" autocomplete="off"></label></div>
        <button class="btn" data-act="localizar">Localizar no mapa</button>
        <p class="hint" style="margin-top:10px">${localizado}</p></section>` : '';
    const ents = `<section class="card pad"><div class="sec-h"><h2>Entregadores</h2></div>
        ${S.entregadores.map(x => `<div class="ln"><span>${esc(x.nome)}</span><button class="btn sm dng" data-act="rmEnt" data-id="${x.id}" aria-label="Remover ${esc(x.nome)}">Remover</button></div>`).join('') || '<p class="hint">Nenhum entregador.</p>'}
        <div style="display:flex;gap:8px;margin-top:12px"><input class="in" id="novoEnt" placeholder="Nome do entregador" aria-label="Nome do novo entregador"><button class="btn" data-act="addEnt">Adicionar</button></div></section>`;
    return frete + bairros + local + ents;
  }

  function ajustes(){
    const aba = ABAS.some(a => a[0] === DS.S.ajTab) ? DS.S.ajTab : 'geral';
    const corpo = aba === 'horario' ? horarioForm() : aba === 'entrega' ? abaEntrega() : aba === 'pagamento' ? pixForm() : abaGeral();
    return `<div class="tabs" role="tablist" aria-label="Seções dos ajustes">${ABAS.map(a => `<button class="tab ${aba === a[0] ? 'on' : ''}" role="tab" aria-selected="${aba === a[0]}" data-act="ajTab" data-t="${a[0]}">${a[1]}</button>`).join('')}</div>
      <div class="aj">${corpo}</div>`;
  }

  return { itens, editor, ajustes };
})();