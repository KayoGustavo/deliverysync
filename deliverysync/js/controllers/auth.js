/* CONTROLLER · auth
   Só dois perfis: cliente (padrão) e funcionário. O funcionário entra com e-mail e senha do Supabase Auth,
   e o banco só libera pedidos, caixa e cadastro para usuários listados na tabela "funcionarios". */
DS.C.Auth = (function(){
  const A = DS.C.acoes, R = DS.C.Router, St = DS.M.Store;

  A.entrar = async () => {
    const S = DS.S;
    if(S.entrando) return;
    if(!S.email.trim() || !S.senha){ S.loginErr = 'Informe o e-mail e a senha.'; R.conteudo(); return; }
    S.entrando = true; S.loginErr = ''; R.conteudo();
    try{
      await St.entrar(S.email, S.senha);
      S.senha = ''; S.entrando = false; DS.M.Carrinho.zera();
      R.irPara('#pedidos'); R.tudo();
    }catch(e){ S.entrando = false; S.loginErr = e.message; R.conteudo(); }
  };
  A.sair = async () => {
    await St.sair(); DS.M.Carrinho.zera(); R.fecha(); R.irPara('#cardapio'); R.tudo();
  };

  A.tema = () => {
    const r = document.documentElement, escuro = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
    r.dataset.theme = escuro ? 'light' : 'dark';
  };
  A.som = () => { DS.S.som = !DS.S.som; if(DS.S.som) beep(); R.topo(); };

  function beep(){
    try{ const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain();
      o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .08; o.start(); o.stop(a.currentTime + .18); }catch(e){}
  }
  return { beep };
})();
