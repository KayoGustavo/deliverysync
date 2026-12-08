/* MODEL · Carrinho
   O pedido que está sendo montado (pelo cliente no cardápio ou pela equipe no "Novo pedido"). */
DS.M.Carrinho = (function(){
  const vazio = () => ({nome:'', tel:'', end:'', forma:'Pix'});
  const C = {
    itens:[], modo:'Mesa', mesaSel:'', form:vazio(), err:'', enviado:null, enviando:false,

    qtd(){ return C.itens.reduce((s, i) => s + i.qtd, 0); },
    subtotal(){ return C.itens.reduce((s, i) => s + i.qtd * i.preco, 0); },
    taxa(){ return C.modo === 'Entrega' ? DS.S.rest.taxa : 0; },
    total(){ return C.subtotal() + C.taxa(); },

    adicionar(prod){
      const e = C.itens.find(i => i.pid === prod.id && !i.obs);
      if(e) e.qtd++; else C.itens.push({pid:prod.id, nome:prod.nome, preco:prod.preco, qtd:1, obs:''});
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
        if(!f.end.trim()) return 'Informe o endereço de entrega.';
      }
      return '';
    },

    // depois de finalizar: limpa os itens, mas mantém nome e telefone para o próximo pedido
    esvaziaItens(){ C.itens = []; C.err = ''; },
    zera(){ C.itens = []; C.modo = 'Mesa'; C.mesaSel = ''; C.form = vazio(); C.err = ''; C.enviado = null; C.enviando = false; }
  };
  return C;
})();
