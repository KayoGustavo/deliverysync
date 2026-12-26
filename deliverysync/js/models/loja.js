/* MODEL · Loja (aberta ou fechada)
   A mesma regra do banco (função loja_aberta no supabase.sql): o cardápio avisa o cliente, e o banco é quem recusa o pedido.
   Modos: 'aberta' e 'fechada' valem na hora (manual); 'horario' segue a grade de 7 dias (0 = domingo ... 6 = sábado).
   Cada dia é null (fechado) ou {ab:'11:00', fe:'23:00'}. Se "fe" for menor que "ab", fecha depois da meia-noite. */
DS.M.Loja = (function(){
  const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
  const SEMANA = {Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6};
  const padrao = () => Array.from({length:7}, () => ({ab:'11:00', fe:'23:00'}));
  const min = s => +s.slice(0, 2) * 60 + +s.slice(3);
  const valido = h => !!h && typeof h === 'object' && HM.test(h.ab) && HM.test(h.fe) && h.ab !== h.fe;

  // dia da semana e minutos do dia, no fuso do restaurante
  function agoraNoFuso(fuso, quando){
    try{
      const p = {};
      new Intl.DateTimeFormat('en-US', {timeZone:fuso, weekday:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).formatToParts(quando).forEach(x => { p[x.type] = x.value; });
      return {dia:SEMANA[p.weekday], min:(+p.hour % 24) * 60 + +p.minute};
    }catch(e){ return {dia:quando.getDay(), min:quando.getHours() * 60 + quando.getMinutes()}; }
  }

  // situação agora: {aberta, texto, detalhe}. cfg = DS.S.rest.loja. "quando" existe para os testes.
  function status(cfg, quando){
    cfg = cfg || DS.S.rest.loja || {modo:'aberta'};
    if(cfg.modo === 'aberta') return {aberta:true, texto:'Loja aberta', detalhe:'aberta manualmente'};
    if(cfg.modo === 'fechada') return {aberta:false, texto:'Loja fechada', detalhe:'fechada manualmente'};
    const hs = Array.isArray(cfg.horarios) && cfg.horarios.length === 7 ? cfg.horarios : padrao();
    const n = agoraNoFuso(cfg.fuso || 'America/Sao_Paulo', quando || new Date()), d = n.dia, m = n.min;
    const hoje = hs[d], ontem = hs[(d + 6) % 7];
    if(valido(hoje)){
      const a = min(hoje.ab), f = min(hoje.fe);
      if(a < f && m >= a && m < f) return {aberta:true, texto:'Loja aberta', detalhe:'fecha às ' + hoje.fe};
      if(a > f && m >= a) return {aberta:true, texto:'Loja aberta', detalhe:'fecha às ' + hoje.fe};
    }
    if(valido(ontem) && min(ontem.ab) > min(ontem.fe) && m < min(ontem.fe)) return {aberta:true, texto:'Loja aberta', detalhe:'fecha às ' + ontem.fe};
    // fechada: quando abre de novo?
    for(let i = 0; i < 7; i++){
      const h = hs[(d + i) % 7];
      if(valido(h) && (i > 0 || min(h.ab) > m)) return {aberta:false, texto:'Loja fechada', detalhe:'abre ' + (i === 0 ? 'hoje' : i === 1 ? 'amanhã' : CURTOS[(d + i) % 7]) + ' às ' + h.ab};
    }
    return {aberta:false, texto:'Loja fechada', detalhe:'sem horário de funcionamento cadastrado'};
  }
  // a semana para mostrar ao cliente (segunda a domingo), com o dia de hoje marcado
  function grade(cfg, quando){
    cfg = cfg || DS.S.rest.loja || {};
    const hs = Array.isArray(cfg.horarios) && cfg.horarios.length === 7 ? cfg.horarios : padrao();
    const hoje = agoraNoFuso(cfg.fuso || 'America/Sao_Paulo', quando || new Date()).dia;
    return [1, 2, 3, 4, 5, 6, 0].map(d => ({dia:d, nome:DIAS[d], hoje:d === hoje, aberto:valido(hs[d]), texto:valido(hs[d]) ? hs[d].ab + ' às ' + hs[d].fe : 'Fechado'}));
  }
  const aberta = () => status().aberta;
  // frase para o cliente quando está fechado ("" se estiver aberto)
  function mensagem(st){
    st = st || status(); if(st.aberta) return '';
    return 'Estamos fechados no momento.' + (st.detalhe.startsWith('abre ') ? ' Abrimos ' + st.detalhe.slice(5) + '.' : '');
  }

  return { DIAS, CURTOS, padrao, valido, status, grade, aberta, mensagem };
})();