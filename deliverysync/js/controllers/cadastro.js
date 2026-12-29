/* CONTROLLER · cadastro (itens do cardápio e ajustes) */
(function(){
  const A = DS.C.acoes, G = DS.C.mudancas, R = DS.C.Router, L = DS.V.Layout, St = DS.M.Store;
  const prod = id => DS.S.produtos.find(p => p.id === id);

  G.preco = async el => {
    const p = prod(el.dataset.id), v = parseFloat(el.value);
    if(p && v >= 0){ await St.salvarProduto(p.id, {preco:v}); p.preco = v; L.aviso('Preço atualizado'); }
    else if(p) el.value = p.preco.toFixed(2);
  };
  G.disp = async el => { const p = prod(el.dataset.id); await St.salvarProduto(p.id, {disponivel:el.checked}); p.disp = el.checked; };
  G.logo = el => {
    const f = el.files[0]; if(!f) return;
    if(f.size > 500 * 1024){ L.aviso('Imagem acima de 500 KB'); el.value = ''; return; }
    const rd = new FileReader();
    rd.onload = async () => { DS.S.rest.logo = rd.result; await St.salvarConfig(); R.conteudo(); R.menu(); };
    rd.readAsDataURL(f);
  };

  // ---- itens e categorias do cardápio ----
  DS.Ed = DS.Ed || {catAberto:false, f:null};
  const Ed = DS.Ed, I = DS.M.Imagem;
  const msg = e => (e && e.message) || 'Algo deu errado. Tente de novo.';
  const lista = () => R.conteudo();

  // janela do editor
  const caixa = () => {
    let m = document.getElementById('modal-itens');
    if(!m){ m = document.createElement('div'); m.id = 'modal-itens'; m.className = 'mdl'; document.body.appendChild(m); }
    return m;
  };
  function desenha(foco){
    const m = caixa(), b0 = m.querySelector('.mdl-b'), topo = b0 ? b0.scrollTop : 0;   // não pula para o início ao adicionar/remover opção
    m.innerHTML = DS.V.Cadastro.editor(); m.hidden = false;
    document.body.classList.add('mdl-open');
    const b1 = m.querySelector('.mdl-b'); if(b1) b1.scrollTop = topo;
    if(foco){ const x = document.getElementById(foco); if(x) x.focus(); }
  }
  function fecha(){
    const m = document.getElementById('modal-itens'); if(m){ m.hidden = true; m.innerHTML = ''; }
    document.body.classList.remove('mdl-open'); Ed.f = null;
  }
  // foto enviada nesta janela e não usada: sai do Storage para não deixar lixo
  const descarta = f => { if(f && f.novaFoto) St.apagarImagem(f.novaFoto); };

  A.novoItem = () => {
    if(!DS.S.categorias.length){ L.aviso('Crie uma categoria primeiro (botão Categorias)'); Ed.catAberto = true; lista(); return; }
    Ed.f = {id:null, nome:'', desc:'', preco:'', cat:DS.S.categorias[0].id, disp:true, ops:[], img:'', original:'', novaFoto:'', erro:'', salvando:false, enviando:false};
    desenha('ed-nome');
  };
  A.editaItem = el => {
    const p = prod(el.dataset.id); if(!p) return;
    Ed.f = {id:p.id, nome:p.nome, desc:p.desc, preco:p.preco.toFixed(2).replace('.', ','), cat:p.cat || (DS.S.categorias[0] || {}).id, disp:p.disp, ops:DS.M.Opcoes.paraEditor(p.ops),
      img:p.img, original:p.img, novaFoto:'', erro:'', salvando:false, enviando:false};
    desenha('ed-nome');
  };
  A.fechaEditor = () => { if(Ed.f && Ed.f.salvando) return; descarta(Ed.f); fecha(); };
  document.addEventListener('keydown', ev => { if(ev.key === 'Escape' && Ed.f) A.fechaEditor(); });

  A.imgPadrao = el => { const f = Ed.f; if(!f || f.enviando) return; descarta(f); f.novaFoto = ''; f.img = 'p:' + el.dataset.k; desenha(); };
  A.imgAuto = () => { const f = Ed.f; if(!f || f.enviando) return; descarta(f); f.novaFoto = ''; f.img = ''; desenha(); };
  G.edDisp = el => { if(Ed.f) Ed.f.disp = el.checked; };
  G.imgFoto = async el => {
    const f = Ed.f, arq = el.files && el.files[0]; if(!f || !arq) return;
    f.erro = ''; f.enviando = true; desenha();
    try{
      const blob = await I.reduzir(arq), url = await St.enviarImagem(blob);
      descarta(f); f.novaFoto = url; f.img = url;
    }catch(e){ f.erro = msg(e); }
    f.enviando = false; if(Ed.f === f) desenha();
  };

  // aceita 24,90 / 24.90 / 1.234,50
  const parsePreco = t => { let x = String(t).trim().replace(/\s/g, ''); x = x.indexOf(',') >= 0 ? x.replace(/\./g, '').replace(',', '.') : x; const n = Number(x); return x !== '' && isFinite(n) ? Math.round(n * 100) / 100 : NaN; };
  A.salvaItem = async () => {
    const f = Ed.f; if(!f || f.salvando || f.enviando) return;
    const preco = parsePreco(f.preco);
    f.erro = !f.nome.trim() ? 'Informe o nome do item.' : !(preco >= 0) ? 'Informe um preço válido (ex.: 24,90).' : !f.cat ? 'Escolha a categoria.' : '';
    const op = f.erro ? null : DS.M.Opcoes.doEditor(f.ops, parsePreco);
    if(op && op.erro) f.erro = op.erro;
    if(f.erro){ desenha(); return; }
    f.salvando = true; desenha();
    const dados = {cat:f.cat, nome:f.nome, desc:f.desc, preco, disp:f.disp, img:f.img, ops:op.ops};
    try{
      if(f.id) await St.atualizarProduto(f.id, dados); else await St.criarProduto(dados);
      if(I.foto(f.original) && f.original !== f.img) St.apagarImagem(f.original);   // trocou ou tirou a foto antiga
      f.salvando = false; fecha(); lista(); L.aviso(f.id ? 'Item salvo' : 'Item criado');
    }catch(e){ f.salvando = false; f.erro = msg(e); desenha(); }
  };
  // opções do item: grupos e opções (o que o cliente escolhe ao pedir)
  A.opGrupoNovo = () => { const f = Ed.f; if(!f || f.ops.length >= 8) return; f.ops.push(DS.M.Opcoes.novoGrupo()); desenha('opg-' + (f.ops.length - 1)); };
  A.opGrupoRm = el => { const f = Ed.f; if(!f) return; f.ops.splice(+el.dataset.g, 1); desenha(); };
  A.opOpcaoNova = el => { const f = Ed.f, g = f && f.ops[+el.dataset.g]; if(!g || g.itens.length >= 20) return; g.itens.push(DS.M.Opcoes.novaOpcao()); desenha('opn-' + el.dataset.g + '-' + (g.itens.length - 1)); };
  A.opOpcaoRm = el => {
    const f = Ed.f, g = f && f.ops[+el.dataset.g]; if(!g) return;
    g.itens.splice(+el.dataset.o, 1); desenha();
  };
  A.excluiItem = async () => {
    const f = Ed.f; if(!f || !f.id || f.salvando) return;
    if(!confirm('Excluir "' + f.nome + '"? Pedidos antigos não são afetados.')) return;
    f.salvando = true; desenha();
    try{
      const antiga = f.original; await St.excluirProduto(f.id);
      if(I.foto(antiga)) St.apagarImagem(antiga); descarta(f);
      f.salvando = false; fecha(); lista(); L.aviso('Item excluído');
    }catch(e){ f.salvando = false; f.erro = msg(e); desenha(); }
  };
  A.itemMove = async el => { try{ if(await St.mover('produtos', el.dataset.id, +el.dataset.d)) lista(); }catch(e){ L.aviso(msg(e)); } };

  // categorias
  A.catPainel = () => { Ed.catAberto = !Ed.catAberto; lista(); };
  A.catNova = async () => {
    const i = document.getElementById('nova-cat'), nome = i ? i.value.trim() : '';
    if(!nome){ L.aviso('Escreva o nome da categoria'); return; }
    try{ await St.criarCategoria(nome); lista(); L.aviso('Categoria criada'); const n = document.getElementById('nova-cat'); if(n) n.focus(); }catch(e){ L.aviso(msg(e)); }
  };
  G.catNome = async el => {
    const c = DS.S.categorias.find(x => x.id === el.dataset.id), nome = el.value.trim();
    if(!c) return; if(!nome){ el.value = c.nome; L.aviso('A categoria precisa de um nome'); return; }
    try{ await St.renomearCategoria(c.id, nome); L.aviso('Categoria renomeada'); R.menu(); }catch(e){ el.value = c.nome; L.aviso(msg(e)); }
  };
  A.catMove = async el => { try{ if(await St.mover('categorias', el.dataset.id, +el.dataset.d)){ lista(); R.menu(); } }catch(e){ L.aviso(msg(e)); } };
  A.catExcluir = async el => {
    const c = DS.S.categorias.find(x => x.id === el.dataset.id); if(!c) return;
    if(DS.S.produtos.some(p => p.cat === c.id)){ L.aviso('Mova ou exclua os itens de "' + c.nome + '" antes'); return; }
    if(!confirm('Excluir a categoria "' + c.nome + '"?')) return;
    try{ await St.excluirCategoria(c.id); lista(); R.menu(); L.aviso('Categoria excluída'); }catch(e){ L.aviso(msg(e)); }
  };

  A.cor = async el => { DS.S.rest.cor = el.dataset.c; L.aplicaMarca(); R.conteudo(); R.menu(); await St.salvarConfig(); };
  A.tiraLogo = async () => { DS.S.rest.logo = ''; await St.salvarConfig(); R.conteudo(); R.menu(); };
  // CEP do restaurante: preenche rua, bairro e cidade
  let cepBusca = false, cepUltimo = '';
  async function buscaCepRest(forca){
    const f = DS.S.rest.end, c = DS.M.Cep.so(f.cep);
    if(c.length !== 8 || cepBusca || (!forca && cepUltimo === c)) return;
    cepBusca = true; L.aviso('Buscando o CEP…');
    try{
      const r = await DS.M.Cep.buscar(c);
      Object.assign(f, {rua:r.rua || f.rua, bairro:r.bairro || f.bairro, cidade:r.cidade, uf:r.uf});
      cepUltimo = c; await St.salvarConfig();
    }catch(e){ L.aviso(e.message); }
    cepBusca = false; R.conteudo();
    const n = document.getElementById('r-num'); if(n) n.focus();
  }
  A.buscaCepRest = () => buscaCepRest(true);
  G.cepRest = el => { DS.S.rest.end.cep = DS.M.Cep.fmt(el.value); el.value = DS.S.rest.end.cep; return buscaCepRest(false); };

  // acha o restaurante no mapa e guarda latitude e longitude para o cálculo do frete
  A.localizar = async () => {
    const f = DS.S.rest.end, F = DS.M.Frete;
    if(!(f.rua.trim() && f.num.trim() && f.cidade.trim())){ L.aviso('Preencha rua, número e cidade do restaurante'); return; }
    if(!F.temChave()){ L.aviso('Falta a chave do mapa em js/models/frete.js'); return; }
    L.aviso('Procurando no mapa…');
    const g = await F.geocodeEndereco(DS.M.Cep.paraMapa(f));
    if(!g){ L.aviso('Não encontrei esse endereço. Confira rua, número e cidade.'); return; }
    DS.S.rest.lat = Math.round(g.lat * 1e6) / 1e6; DS.S.rest.lon = Math.round(g.lon * 1e6) / 1e6;
    f.loc = F.norm(DS.M.Cep.compor(f)); f.rotulo = g.label;
    await St.salvarConfig(); R.conteudo(); L.aviso('Local salvo: ' + g.label);
  };
  // ---- abas dos Ajustes ----
  A.ajTab = el => { DS.S.ajTab = el.dataset.t; R.conteudo(); };
  G.freteModo = () => R.conteudo();   // "por distância" mostra km e endereço; "por bairro" mostra a lista; "fixa" esconde
  // lista de bairros do frete por bairro
  A.bairroNovo = () => {
    const r = DS.S.rest; if(r.bairros.length >= 200) return;
    const ult = r.bairros[r.bairros.length - 1];
    r.bairros.push({nome:'', taxa:ult ? ult.taxa : r.taxa});   // começa com o valor da linha de cima
    R.conteudo(); const n = document.getElementById('br-' + (r.bairros.length - 1)); if(n) n.focus();
  };
  A.bairroRm = el => { DS.S.rest.bairros.splice(+el.dataset.i, 1); St.salvarConfigAgendado(); R.conteudo(); };

  // ---- Horário de funcionamento (Ajustes) ----
  async function gravaLoja(){ try{ await St.salvarLoja(); }catch(e){ L.aviso(msg(e)); } R.conteudo(); }
  G.diaAberto = el => { DS.S.rest.loja.horarios[+el.dataset.d] = el.checked ? {ab:'11:00', fe:'23:00'} : null; return gravaLoja(); };
  G.hora = el => {
    const h = DS.S.rest.loja.horarios[+el.dataset.d], novo = {ab:h.ab, fe:h.fe}; novo[el.dataset.k] = el.value;
    if(!DS.M.Loja.valido(novo)){ L.aviso(el.value && novo.ab === novo.fe ? 'Abertura e fechamento não podem ser iguais.' : 'Horário inválido.'); R.conteudo(); return; }
    h[el.dataset.k] = el.value; return gravaLoja();
  };
  A.horarioTodos = () => { const l = DS.S.rest.loja, h = l.horarios[1]; l.horarios = l.horarios.map(() => h ? {ab:h.ab, fe:h.fe} : null); return gravaLoja(); };

  // ---- Pix manual (Ajustes) ----
  G.pixTipo = el => { const f = DS.S.pixf; f.tipo = el.value; f.erro = ''; R.conteudo(); const c = document.getElementById('pix-chave'); if(c) c.focus(); };
  A.pixSalva = async () => {
    const f = DS.S.pixf, P = DS.M.Pix, n = P.normaliza(f.tipo, f.chave), nome = P.limpa(f.nome, 25), cidade = P.limpa(f.cidade, 15);
    f.erro = n.erro || (!nome ? 'Informe o nome do recebedor (letras e números).' : !cidade ? 'Informe a cidade (letras e números).' : '');
    if(f.erro){ R.conteudo(); return; }
    try{ await St.salvarPix({chave:n.chave, nome, cidade}); DS.S.pixf = null; L.aviso('Pix salvo'); }
    catch(e){ f.erro = msg(e); }
    R.conteudo();
  };
  A.pixTeste = () => { DS.S.pixf.teste = !DS.S.pixf.teste; R.conteudo(); };
  A.pixRemove = async () => {
    if(!confirm('Remover o Pix? O cliente que escolher Pix vai pagar na entrega.')) return;
    try{ await St.salvarPix({chave:'', nome:'', cidade:''}); DS.S.pixf = null; L.aviso('Pix removido'); }catch(e){ L.aviso(msg(e)); }
    R.conteudo();
  };

  A.addEnt = async () => {
    const nome = document.getElementById('novoEnt').value.trim(); if(!nome) return;
    await St.adicionarEntregador(nome); R.conteudo();
  };
  A.rmEnt = async el => { await St.removerEntregador(el.dataset.id); R.conteudo(); };
})();