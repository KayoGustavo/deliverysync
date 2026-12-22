/* MODEL · Pix (manual)
   Gera o "Pix copia e cola" e o QR Code no próprio navegador (padrão BR Code do Banco Central), sem gateway e sem servidor.
   O dinheiro cai direto na conta do restaurante; quem confirma que o Pix chegou é a equipe, no painel. */
DS.M.Pix = (function(){
  const TIPOS = [['cpf', 'CPF'], ['cnpj', 'CNPJ'], ['cel', 'Celular'], ['email', 'E-mail'], ['evp', 'Chave aleatória']];
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
  const so = s => String(s == null ? '' : s).replace(/\D/g, '');

  // dígitos verificadores: pegam a maioria dos erros de digitação
  function cpfOk(d){
    if(d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    for(const n of [9, 10]){
      let s = 0; for(let i = 0; i < n; i++) s += +d[i] * (n + 1 - i);
      if((s * 10 % 11) % 10 !== +d[n]) return false;
    }
    return true;
  }
  function cnpjOk(d){
    if(d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
    for(const n of [12, 13]){
      const pesos = n === 12 ? [5,4,3,2,9,8,7,6,5,4,3,2] : [6,5,4,3,2,9,8,7,6,5,4,3,2];
      let s = 0; for(let i = 0; i < n; i++) s += +d[i] * pesos[i];
      const r = s % 11; if((r < 2 ? 0 : 11 - r) !== +d[n]) return false;
    }
    return true;
  }

  // confere e padroniza a chave digitada. Devolve {chave} ou {erro}
  function normaliza(tipo, texto){
    const t = String(texto || '').trim();
    if(!t) return {erro:'Digite a chave Pix.'};
    if(tipo === 'cpf'){ const d = so(t); return cpfOk(d) ? {chave:d} : {erro:'CPF inválido. Confira os números.'}; }
    if(tipo === 'cnpj'){ const d = so(t); return cnpjOk(d) ? {chave:d} : {erro:'CNPJ inválido. Confira os números.'}; }
    if(tipo === 'cel'){
      let d = so(t); if((d.length === 12 || d.length === 13) && d.startsWith('55')) d = d.slice(2);
      return d.length === 10 || d.length === 11 ? {chave:'+55' + d} : {erro:'Celular inválido. Digite o DDD e o número.'};
    }
    if(tipo === 'email'){ const e = t.toLowerCase(); return EMAIL.test(e) && e.length <= 77 ? {chave:e} : {erro:'E-mail inválido.'}; }
    if(tipo === 'evp'){ const u = t.toLowerCase(); return UUID.test(u) ? {chave:u} : {erro:'Chave aleatória inválida. Copie a chave inteira do app do banco.'}; }
    return {erro:'Escolha o tipo da chave.'};
  }

  // o contrário: a chave guardada no banco -> tipo (para a tela de ajustes)
  function tipoDe(chave){
    const c = String(chave || '');
    if(!c) return 'cpf';
    if(c.includes('@')) return 'email';
    if(c.startsWith('+')) return 'cel';
    if(UUID.test(c)) return 'evp';
    return c.length === 14 ? 'cnpj' : 'cpf';
  }
  // como mostrar a chave guardada
  function mostra(chave){
    const c = String(chave || '');
    if(/^\d{11}$/.test(c)) return c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    if(/^\d{14}$/.test(c)) return c.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
    if(/^\+55\d{10,11}$/.test(c)) return c.replace(/^\+55(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
    return c;
  }

  // nome e cidade no padrão do BR Code: maiúsculas, sem acento nem símbolo
  const limpa = (s, max) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

  const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;

  // CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no fim do código
  function crc16(s){
    let c = 0xFFFF;
    for(let i = 0; i < s.length; i++){
      c ^= s.charCodeAt(i) << 8;
      for(let b = 0; b < 8; b++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
    }
    return c.toString(16).toUpperCase().padStart(4, '0');
  }

  // monta o "Pix copia e cola". valor em reais (opcional); sem valor, quem paga digita
  function payload(o){
    const nome = limpa(o.nome, 25), cidade = limpa(o.cidade, 15);
    if(!o.chave || !nome || !cidade) throw new Error('Pix não configurado.');
    const conta = tlv('00', 'br.gov.bcb.pix') + tlv('01', o.chave);
    let p = tlv('00', '01') + tlv('01', '11') + tlv('26', conta) + tlv('52', '0000') + tlv('53', '986');
    if(o.valor != null){
      const v = Math.round(Number(o.valor) * 100) / 100;
      if(!(v > 0) || v > 999999.99) throw new Error('Valor do Pix inválido.');
      p += tlv('54', v.toFixed(2));
    }
    p += tlv('58', 'BR') + tlv('59', nome) + tlv('60', cidade) + tlv('62', tlv('05', '***')) + '6304';
    return p + crc16(p);
  }

  // QR Code em SVG (preto sobre branco, com a margem exigida pelos leitores, mesmo no tema escuro)
  function qrSvg(texto){
    const q = qrcode(0, 'M'); q.addData(texto); q.make();
    const n = q.getModuleCount(), m = 4; let d = '';
    for(let r = 0; r < n; r++) for(let c = 0; c < n; c++) if(q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
    const t = n + m * 2;
    return `<svg class="pix-qr" viewBox="0 0 ${t} ${t}" role="img" aria-label="QR Code do Pix" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }

  const cfg = () => DS.S.rest.pix || {chave:'', nome:'', cidade:''};
  const ativo = () => !!cfg().chave;
  const doRest = (pix, valor) => payload({chave:pix.chave, nome:pix.nome, cidade:pix.cidade, valor});

  return { TIPOS, normaliza, tipoDe, mostra, limpa, crc16, payload, qrSvg, cfg, ativo, doRest, cpfOk, cnpjOk };
})();