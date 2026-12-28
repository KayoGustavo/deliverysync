/* MODEL · Opções dos itens (tamanho, borda, extras)
   Cada item pode ter grupos de opções: {id, nome, min, max, itens:[{id, nome, preco}]}.
   min/max = quantas opções a pessoa precisa/pode escolher no grupo. O preço da opção é um valor a mais.
   O preço final é sempre recalculado pelo banco (criar_pedido); aqui é só a prévia na tela e a montagem do cadastro. */
DS.M.Opcoes = (function(){
  const TIPOS = [['u1', 'Escolher 1 (obrigatório)'], ['u0', 'Escolher 1 (opcional)'], ['m0', 'Escolher vários (opcional)'], ['m1', 'Escolher vários (pelo menos 1)']];
  const novoId = () => 'x' + Math.random().toString(36).slice(2, 9);
  const tem = p => !!(p && Array.isArray(p.ops) && p.ops.length);
  const tipoDe = g => g.max === 1 ? (g.min >= 1 ? 'u1' : 'u0') : (g.min >= 1 ? 'm1' : 'm0');
  const minMax = (tipo, n) => tipo === 'u1' ? [1, 1] : tipo === 'u0' ? [0, 1] : tipo === 'm1' ? [1, n] : [0, n];
  const dinheiro = n => Number(n).toFixed(2).replace('.', ',');

  // ---- cadastro (equipe) ----
  // do formato do banco para o que o editor mexe (preço em texto, tipo em uma palavra só)
  const paraEditor = ops => (ops || []).map(g => ({id:g.id, nome:g.nome, tipo:tipoDe(g),
    itens:g.itens.map(o => ({id:o.id, nome:o.nome, preco:Number(o.preco) ? dinheiro(o.preco) : ''}))}));
  // do editor para o formato do banco; devolve {ops} ou {erro}
  function doEditor(grupos, parsePreco){
    const ops = [];
    for(const g of grupos || []){
      const nome = (g.nome || '').trim();
      if(!nome) return {erro:'Dê um nome a cada grupo de opções (ex.: Tamanho).'};
      if(!g.itens.length) return {erro:'O grupo "' + nome + '" precisa de ao menos uma opção.'};
      const itens = [];
      for(const o of g.itens){
        const on = (o.nome || '').trim();
        if(!on) return {erro:'Dê um nome a todas as opções do grupo "' + nome + '".'};
        const pr = String(o.preco || '').trim() === '' ? 0 : parsePreco(o.preco);
        if(!(pr >= 0 && pr <= 9999)) return {erro:'Preço inválido em "' + on + '" (ex.: 3,50).'};
        itens.push({id:o.id, nome:on, preco:pr});
      }
      const mm = minMax(g.tipo, itens.length);
      ops.push({id:g.id, nome, min:mm[0], max:mm[1], itens});
    }
    return {ops};
  }
  const novoGrupo = () => ({id:novoId(), nome:'', tipo:'u1', itens:[novaOpcao()]});
  const novaOpcao = () => ({id:novoId(), nome:'', preco:''});

  // ---- escolha do cliente: sel = {idDoGrupo: [idDaOpcao, ...]} ----
  const ids = sel => [].concat(...Object.keys(sel || {}).map(k => sel[k]));
  function achadas(p, lista){
    const out = [];
    p.ops.forEach(g => g.itens.forEach(o => { if(lista.indexOf(o.id) >= 0) out.push(o); }));   // na ordem do cadastro, igual ao banco
    return out;
  }
  const nomes = (p, lista) => achadas(p, lista).map(o => o.nome);
  const precoUnit = (p, lista) => Math.round((p.preco + achadas(p, lista).reduce((s, o) => s + Number(o.preco), 0)) * 100) / 100;
  // texto do problema, ou '' quando a escolha está completa
  function faltando(p, sel){
    for(const g of p.ops){
      const n = ((sel || {})[g.id] || []).length;
      if(n < g.min) return 'Escolha ' + (g.min === 1 ? 'uma opção' : g.min + ' opções') + ' em "' + g.nome + '".';
      if(n > g.max) return 'Escolha no máximo ' + g.max + ' em "' + g.nome + '".';
    }
    return '';
  }
  // "a partir de": preço base mais o mais barato de cada grupo obrigatório
  function aPartirDe(p){
    return Math.round(p.ops.reduce((t, g) => t + (g.min > 0 ? g.itens.map(o => Number(o.preco)).sort((a, b) => a - b).slice(0, g.min).reduce((s, x) => s + x, 0) : 0), p.preco) * 100) / 100;
  }

  return { TIPOS, tem, paraEditor, doEditor, novoGrupo, novaOpcao, ids, nomes, precoUnit, faltando, aPartirDe };
})();