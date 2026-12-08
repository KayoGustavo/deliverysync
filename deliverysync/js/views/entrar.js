/* VIEW · entrada da equipe (login do Supabase Auth: e-mail e senha) */
DS.V.Entrar = (function(){
  const { esc } = DS.V.H;
  function pagina(){
    const S = DS.S;
    return `<section class="card pin"><h2>Área do funcionário</h2><p>Entre com o e-mail e a senha da equipe.</p>
      <label class="fld"><span>E-mail</span><input class="in" id="email" type="email" autocomplete="username" data-bind="S.email" value="${esc(S.email)}"></label>
      <label class="fld"><span>Senha</span><input class="in" id="senha" type="password" autocomplete="current-password" data-bind="S.senha" value="${esc(S.senha)}"></label>
      ${S.loginErr ? `<p class="err" role="alert">${esc(S.loginErr)}</p>` : ''}
      <button class="btn pri blk" data-act="entrar" ${S.entrando ? 'disabled' : ''}>${S.entrando ? 'Entrando…' : 'Entrar'}</button></section>`;
  }
  return { pagina };
})();
