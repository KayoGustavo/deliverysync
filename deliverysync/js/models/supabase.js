/* MODEL · Supabase
   Conexão com o banco. Preencha as duas constantes abaixo com os dados do seu projeto:
   Supabase > Project Settings > API  (Project URL e a chave "anon public").
   A chave anon é feita para ficar no navegador; quem protege os dados são as regras (RLS) do script SQL. */
const SUPABASE_URL = 'https://heexxkmbykgttqenppmf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ijEnOPIjDoWAld1_kWgDoA_WOnLQioX';

window.DS = window.DS || { M:{}, V:{}, C:{} };

DS.M.Supa = (function(){
  let db = null;

  const configurado = () =>
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(SUPABASE_URL) && !/SEU-PROJETO/i.test(SUPABASE_URL) &&
    SUPABASE_ANON_KEY.length > 40 && !/COLE-AQUI/i.test(SUPABASE_ANON_KEY);

  function cliente(){
    if(!db) db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth:{ persistSession:true, autoRefreshToken:true },
      realtime:{ params:{ eventsPerSecond:5 } }
    });
    return db;
  }

  // todas as chamadas passam por aqui: se o Supabase devolveu erro, vira uma Error com texto legível
  function ok(r){
    if(r && r.error){
      const m = String(r.error.message || '');
      throw new Error(/failed to fetch|network|load failed/i.test(m) ? 'Sem conexão com o servidor. Tente de novo.' : (m || 'Erro ao falar com o servidor.'));
    }
    return r;
  }

  return { configurado, cliente, ok };
})();
