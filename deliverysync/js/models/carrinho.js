/* MODEL · Carrinho
   O pedido que está sendo montado (pelo cliente no cardápio ou pela equipe no "Novo pedido"). */
DS.M.Carrinho = (function(){
  const vazio = () => ({nome:'', tel:'', cep:'', rua:'', num:'', comp:'', bairro:'', cidade:'', uf:'', forma:'Pix'});
  const freteVazio = () => ({km:null, rotulo:'', endCalc:'', calculando:false, erro:'', fora:false, padrao:false});
  const C = {
    itens:[], modo:'Mesa', mesaSel:'', form:vazio(), frete:freteVazio(), revisando:false, aceite:false, cep:{carregando:false, erro:'', ultimo:''}, err:'', enviado:null, enviando:false,

    qtd(){ return C.itens.reduce((s, i) => s + i.qtd, 0); },
    subtotal(){ return C.itens.reduce((s, i) => s + i.qtd * i.preco, 0); },
    // frete: o cálculo por distância vale só enquanto o endereço for o mesmo que foi calculado
    // endereço em um texto só (é o que vai para o pedido, a comanda e o WhatsApp)
    endereco(){ return DS.M.Cep.compor(C.form); },
    enderecoOk(){ const f = C.form; return !!(f.rua.trim() && f.num.trim() && f.bairro.trim() && f.cidade.trim()); },
    // só o que o mapa precisa (sem complemento)
    paraMapa(){ return DS.M.Cep.paraMapa(C.form); },
    freteOk(){ return C.frete.endCalc !== '' && C.frete.endCalc === DS.M.Frete.norm(C.endereco()); },
    km(){ return C.modo === 'Entrega' && DS.M.Frete.ativo() && C.freteOk() ? C.frete.km : null; },
    taxa(){
      if(C.modo !== 'Entrega') return 0;
      if(DS.M.Bairro.ativo()){ const b = DS.M.Bairro.acha(C.form.bairro); return b ? b.taxa : 0; }   // sem bairro escolhido ainda: nada a cobrar
      const km = C.km();
      return km != null ? DS.M.Frete.taxa(km) : DS.S.rest.taxa;
    },
    total(){ return C.subtotal() + C.taxa(); },

    // ids = opções escolhidas (tamanho, borda, extras). Mesma escolha soma na mesma linha; escolha diferente abre outra linha.
    adicionar(prod, ids){
      const O = DS.M.Opcoes; ids = (ids || []).slice().sort(); const chave = ids.join(',');
      const e = C.itens.find(i => i.pid === prod.id && (i.chave || '') === chave && !i.obs);
      if(e) e.qtd++;
      else C.itens.push({pid:prod.id, nome:prod.nome, preco:ids.length ? O.precoUnit(prod, ids) : prod.preco, qtd:1, obs:'', ops:ids, opcoes:ids.length ? O.nomes(prod, ids) : [], chave});
      C.err = ''; C.enviado = null;
    },
    mais(ix){ C.itens[ix].qtd++; C.err = ''; },
    menos(ix){ if(--C.itens[ix].qtd <= 0) C.itens.splice(ix, 1); C.err = ''; },

    // devolve o texto do erro, ou '' quando o pedido pode seguir
    valida(equipe){
      const f = C.form;
      if(!C.itens.length) return 'Adicione ao menos um item.';
      if(C.modo === 'Mesa' && !C.mesaSel) return 'Escolha o número da mesa.';
      if(!equipe && !f.nome.trim()) return 'Informe seu nome.';
      if(C.modo === 'Entrega'){
        if(!f.nome.trim()) return 'Informe o nome do cliente.';
        if(!equipe && f.tel.replace(/\D/g, '').length < 10) return 'Informe um WhatsApp com DDD (o restaurante avisa por lá).';
        if(!C.enderecoOk()) return 'Informe rua, número, bairro e cidade do endereço de entrega.';
        if(DS.M.Bairro.ativo()){
          if(!DS.M.Bairro.lista().length) return 'A entrega ainda não está configurada. Chame o restaurante.';
          if(!DS.M.Bairro.acha(f.bairro)) return 'Escolha o seu bairro na lista de entrega.';
        }
        if(DS.M.Frete.ativo() && !C.freteOk()) return 'Toque em "Calcular frete" para ver o valor da entrega.';
      }
      return '';
    },

    // depois de finalizar: limpa os itens, mas mantém nome e telefone para o próximo pedido
    esvaziaItens(){ C.itens = []; C.err = ''; },
    zera(){ C.itens = []; C.modo = 'Mesa'; C.mesaSel = ''; C.form = vazio(); C.frete = freteVazio(); C.revisando = false; C.aceite = false; C.cep = {carregando:false, erro:'', ultimo:''}; C.err = ''; C.enviado = null; C.enviando = false; }
  };
  return C;
})();