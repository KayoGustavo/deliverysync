/* MODEL · Frete
   Distância entre o restaurante e o endereço do cliente (OpenRouteService, plano gratuito) e o preço do frete.
   Chave grátis em openrouteservice.org (Dashboard > Request a token). Sem chave, o site usa a taxa fixa. */
const ORS_API_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6ImRmZjhmYzAzOWY2ZTRkYTQ5OWIyN2Q2ZmM1ZGRiZTI4IiwiaCI6Im11cm11cjY0In0=';

window.DS = window.DS || { M:{}, V:{}, C:{} };

DS.M.Frete = (function(){
  const BASE = 'https://api.heigit.org';
  const temChave = () => ORS_API_KEY.length > 20 && !/COLE-AQUI/i.test(ORS_API_KEY);
  const norm = t => String(t || '').trim().toLowerCase().replace(/\s+/g, ' ');

  // frete por distância só vale com chave, regra ligada e o local do restaurante já achado no mapa
  const ativo = () => { const r = DS.S.rest; return temChave() && r.freteModo === 'distancia' && r.lat != null && r.lon != null; };

  // mesma conta do banco (criar_pedido): taxa + km que passam do incluso, contados por km iniciado
  function taxa(km, r){
    r = r || DS.S.rest;
    const dec = Math.round(km * 10), inc = Math.round(r.kmIncluso * 10);   // em décimos: sem erro de ponto flutuante
    const extra = Math.max(0, Math.ceil((dec - inc) / 10));
    return Math.round((r.taxa + extra * r.porKm) * 100) / 100;
  }

  async function pede(url){
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    let res;
    try{ res = await fetch(url, {signal:ctl.signal}); }
    catch(e){ throw new Error('Sem conexão com o serviço de mapas. Tente de novo.'); }
    finally{ clearTimeout(t); }
    if(res.status === 401 || res.status === 403) throw new Error('A chave do mapa não foi aceita. Avise o restaurante.');
    if(res.status === 429) throw new Error('Muitas consultas agora. Tente de novo em instantes.');
    if(!res.ok) throw new Error('Não consegui calcular a rota até esse endereço.');
    return res.json();
  }

  // O mapa às vezes não acha a rua e devolve só o bairro ou o centro da cidade. Isso não serve para medir frete:
  // 'exato' = rua/endereço, 'aprox' = bairro (aceito, mas avisado), 'cidade' = centro da cidade ou maior (recusado)
  const EXATO = ['address', 'street', 'venue'], APROX = ['neighbourhood', 'borough', 'macrohood'];
  function nivel(f){ const L = f.properties && f.properties.layer; return !L || EXATO.includes(L) ? 'exato' : APROX.includes(L) ? 'aprox' : 'cidade'; }
  function melhor(j, texto){
    const fs = (j.features || []).map(f => ({lon:f.geometry.coordinates[0], lat:f.geometry.coordinates[1],
      label:(f.properties && f.properties.label) || texto, nivel:nivel(f)}));
    return fs.find(x => x.nivel === 'exato') || fs.find(x => x.nivel === 'aprox') || null;
  }
  const rotular = g => g.nivel === 'exato' ? g.label : g.label + ' (aproximado)';

  // Plano C: coordenadas do CEP (BrasilAPI, depois AwesomeAPI; grátis, sem chave). Falhou ou veio vazio = null.
  async function coordCep(cep){
    if(!cep || cep.length !== 8) return null;
    const tenta = async (url, pega) => {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
      try{
        const res = await fetch(url, {signal:ctl.signal}); if(!res.ok) return null;
        const p = pega(await res.json());
        return p && p.lat > -34 && p.lat < 6 && p.lon > -74 && p.lon < -34 ? p : null;   // precisa cair dentro do Brasil
      }catch(e){ return null; } finally{ clearTimeout(t); }
    };
    return await tenta('https://brasilapi.com.br/api/cep/v2/' + cep, j => { const c = j && j.location && j.location.coordinates;
              return c && {lat:parseFloat(c.latitude), lon:parseFloat(c.longitude)}; })
        || await tenta('https://cep.awesomeapi.com.br/json/' + cep, j => j && {lat:parseFloat(j.lat), lon:parseFloat(j.lng)});
  }

  // texto -> {lat, lon, label, nivel}  (ou null quando não acha um lugar útil)
  async function geocode(texto, foco){
    const q = new URLSearchParams({api_key:ORS_API_KEY, text:texto, 'boundary.country':'BR', size:'5'});
    if(foco && foco.lat != null){ q.set('focus.point.lat', foco.lat); q.set('focus.point.lon', foco.lon); }
    return melhor(await pede(BASE + '/pelias/v1/search?' + q), texto);
  }

  // "Rua Quinze de Novembro" costuma estar no mapa como "Rua XV de Novembro" ou "15 de Novembro" (e o inverso).
  // Devolve o nome original + as outras formas de escrever a mesma data.
  const EXT = ['primeiro','dois','tres','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','catorze','quinze','dezesseis','dezessete','dezoito','dezenove','vinte','vinte e um','vinte e dois','vinte e tres','vinte e quatro','vinte e cinco','vinte e seis','vinte e sete','vinte e oito','vinte e nove','trinta','trinta e um'];
  const sa = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const romano = n => { let r = '', v = [[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]; v.forEach(([x, l]) => { while(n >= x){ r += l; n -= x; } }); return r; };
  const deRomano = t => { const m = {i:1, v:5, x:10}; let n = 0; for(let i = 0; i < t.length; i++){ const c = m[t[i]], d = m[t[i + 1]]; n += d > c ? -c : c; } return n; };
  function variantes(rua){
    const base = String(rua || '').trim(), t = sa(base);
    const ext = EXT.slice().sort((a, b) => b.length - a.length).join('|');
    const re = new RegExp('\\b(' + ext + '|\\d{1,2}|[ivx]{1,4})\\s+de\\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\\b');
    const m = t.match(re); if(!m) return [base];
    const tok = m[1];
    const n = /^\d+$/.test(tok) ? +tok : /^[ivx]+$/.test(tok) ? deRomano(tok) : (EXT.indexOf(tok) + 1);
    if(!(n >= 1 && n <= 31)) return [base];
    const formas = [String(n), romano(n), EXT[n - 1]].filter(f => sa(f) !== tok);
    return [base].concat(formas.map(f => t.replace(re, f + ' de ' + m[2])));
  }

  // endereço em campos separados -> ponto no mapa. Tenta, nesta ordem, até achar rua/endereço exato:
  // campos (com e sem bairro) -> texto inteiro -> outras formas do nome da rua -> coordenadas do CEP -> bairro
  async function geocodeEndereco(e, foco){
    const estr = async (rua, comBairro) => {
      const q = new URLSearchParams({api_key:ORS_API_KEY, address:rua + ', ' + e.num, locality:e.cidade, country:'BR', size:'5'});
      if(comBairro && e.bairro) q.set('neighbourhood', e.bairro);
      if(e.uf) q.set('region', e.uf);
      if(foco && foco.lat != null){ q.set('focus.point.lat', foco.lat); q.set('focus.point.lon', foco.lon); }
      return melhor(await pede(BASE + '/pelias/v1/search/structured?' + q), e.texto);
    };
    const texto = rua => e.texto.replace(e.rua, rua);
    const vs = variantes(e.rua);
    let g = null;
    const guarda = x => { if(x && (!g || (x.nivel === 'exato' && g.nivel !== 'exato'))) g = x; return g && g.nivel === 'exato'; };
    if(guarda(await estr(vs[0], true))) return g;
    if(guarda(await estr(vs[0], false))) return g;
    if(guarda(await geocode(e.texto, foco))) return g;
    for(const v of vs.slice(1)){
      if(guarda(await estr(v, false))) return g;
      if(guarda(await geocode(texto(v), foco))) return g;
    }
    if(!g || g.nivel !== 'exato'){
      const c = await coordCep(e.cep);
      if(c) g = {lat:c.lat, lon:c.lon, label:e.rua + ', ' + e.num + ' - ' + e.cidade + ' (pelo CEP)', nivel:'cep'};
    }
    if(g) g.label = rotular(g);
    return g;
  }

  // metros por ruas entre dois pontos
  async function rota(de, para){
    const q = new URLSearchParams({api_key:ORS_API_KEY, start:de.lon + ',' + de.lat, end:para.lon + ',' + para.lat});
    const j = await pede(BASE + '/openrouteservice/v2/directions/driving-car?' + q);
    const f = j.features && j.features[0];
    if(!f) throw new Error('Não achei um caminho até esse endereço.');
    return f.properties.summary.distance;
  }

  // endereço (campos + texto) -> {km (1 casa), rotulo}
  async function calcular(e){
    const r = DS.S.rest;
    const g = await geocodeEndereco(e, r);
    if(!g) throw new Error('Não achei essa rua no mapa. Confira rua, número e cidade, ou use o frete padrão.');
    const m = await rota(r, g);
    return {km:Math.round(m / 100) / 10, rotulo:g.label};
  }

  return { temChave, norm, ativo, taxa, geocode, geocodeEndereco, calcular, variantes };
})();