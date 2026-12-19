/* MODEL · CEP
   Busca rua, bairro e cidade pelo CEP no ViaCEP (serviço público e gratuito, sem chave). */
window.DS = window.DS || { M:{}, V:{}, C:{} };

DS.M.Cep = (function(){
  const so = t => String(t || '').replace(/\D/g, '').slice(0, 8);
  const fmt = t => { const d = so(t); return d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d; };

  async function buscar(cep){
    const d = so(cep);
    if(d.length !== 8) throw new Error('O CEP tem 8 números.');
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
    let res;
    try{ res = await fetch('https://viacep.com.br/ws/' + d + '/json/', {signal:ctl.signal}); }
    catch(e){ throw new Error('Sem conexão para buscar o CEP. Preencha o endereço à mão.'); }
    finally{ clearTimeout(t); }
    if(!res.ok) throw new Error('Não consegui buscar o CEP. Preencha o endereço à mão.');
    const j = await res.json();
    if(j.erro) throw new Error('CEP não encontrado. Confira os números ou preencha à mão.');
    return {rua:j.logradouro || '', bairro:j.bairro || '', cidade:j.localidade || '', uf:j.uf || ''};
  }

  const t = s => String(s || '').trim();
  // campos -> um texto só: "Rua X, 123 (apto 4) - Bairro - Cidade/UF - CEP 00000-000"
  function compor(f){
    const cep = so(f.cep);
    const rua = [t(f.rua), t(f.num)].filter(Boolean).join(', ') + (t(f.comp) ? ' (' + t(f.comp) + ')' : '');
    const cid = [t(f.cidade), t(f.uf).toUpperCase()].filter(Boolean).join('/');
    return [rua, t(f.bairro), cid, cep.length === 8 ? 'CEP ' + fmt(cep) : ''].filter(Boolean).join(' - ');
  }
  // só o que o mapa precisa (sem complemento)
  function paraMapa(f){
    const uf = t(f.uf).toUpperCase();
    return {rua:t(f.rua), num:t(f.num), bairro:t(f.bairro), cidade:t(f.cidade), uf, cep:so(f.cep),
      texto:[t(f.rua) + ', ' + t(f.num), t(f.bairro), t(f.cidade), uf, 'Brasil'].filter(Boolean).join(', ')};
  }

  return { so, fmt, buscar, compor, paraMapa };
})();