/* MODEL · Frete por bairro
   O restaurante cadastra os bairros que atende e a taxa de cada um (Ajustes > Entrega > "Por bairro").
   O cliente escolhe o bairro numa lista; a taxa sai dessa lista, sem mapa e sem calcular km.
   O banco (criar_pedido) confere o bairro e usa a taxa dele, então o navegador não consegue mudar o valor. */
window.DS = window.DS || { M:{}, V:{}, C:{} };

DS.M.Bairro = (function(){
  // compara sem acento, sem maiúsculas e sem espaço sobrando ("água  verde" = "Agua Verde")
  const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
  const limpoNome = t => String(t || '').trim().replace(/\s+/g, ' ');
  const ativo = () => DS.S.rest.freteModo === 'bairro';
  const todos = () => DS.S.rest.bairros || [];
  // só os que têm nome (a linha em branco do editor ainda não conta)
  const lista = () => todos().filter(b => limpoNome(b.nome));
  const acha = nome => { const n = norm(nome); return n ? lista().find(b => norm(b.nome) === n) || null : null; };
  const menor = () => lista().reduce((m, b) => Math.min(m, b.taxa), Infinity);
  const maior = () => lista().reduce((m, b) => Math.max(m, b.taxa), 0);

  // o que vai para o banco: sem linhas em branco, sem nome repetido, taxa de 0 a 9999 com centavos
  function paraSalvar(bairros){
    const vistos = new Set(), out = [];
    (bairros || []).forEach(b => {
      const nome = limpoNome(b.nome).slice(0, 60), k = norm(nome);
      if(!nome || vistos.has(k)) return;
      vistos.add(k);
      out.push({nome, taxa:Math.min(9999, Math.max(0, Math.round((Number(b.taxa) || 0) * 100) / 100))});
    });
    return out;
  }
  const doBanco = v => (Array.isArray(v) ? v : []).map(b => ({nome:String(b.nome || ''), taxa:Number(b.taxa) || 0}));

  return { norm, ativo, todos, lista, acha, menor, maior, paraSalvar, doBanco };
})();