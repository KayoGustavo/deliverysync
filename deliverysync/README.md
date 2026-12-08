# DeliverySync

Cardápio digital + painel da equipe + acompanhamento do pedido ao vivo. HTML, CSS e JavaScript puros,
com banco e tempo real no **Supabase** (plano gratuito atende um restaurante pequeno). Sem build, sem servidor próprio.

## Colocar para funcionar

1. Crie um projeto em supabase.com.
2. SQL Editor > cole o `supabase.sql` inteiro > Run. (Cria tabelas, regras de segurança, funções e dados de exemplo.)
3. Authentication > Providers > Email: desligue "Allow new users to sign up". Em Authentication > Users > Add user, crie o usuário da equipe e depois rode no SQL Editor:
   `insert into funcionarios (user_id, nome) select id, 'Equipe' from auth.users where email = 'SEU-EMAIL';`
4. Project Settings > API: copie a Project URL e a chave anon public para `SUPABASE_URL` e `SUPABASE_ANON_KEY` em `js/models/supabase.js`.
5. Abra o `index.html` (Live Server no VS Code). Para o link de acompanhamento funcionar para os clientes, publique a pasta em um endereço público (Netlify, Vercel, GitHub Pages).
6. Em Ajustes (logado como equipe), troque o WhatsApp de exemplo pelo do restaurante.

## Como funciona

- **Cliente**: monta o pedido e toca em "Finalizar pedido". O pedido é gravado no Supabase, cai no painel da equipe na hora e o cliente recebe um link `index.html?pedido=<código>` para acompanhar.
- **Página de acompanhamento** (`?pedido=`): pública, mostra itens, total, pagamento, mesa ou endereço e a linha do tempo (Pendente, Em preparo, Pronto, Em rota, Entregue ou Cancelado). Atualiza sozinha: o banco avisa no canal Realtime `pedido:<código>` e a página também consulta a cada 20 s.
- **Equipe**: pedidos, mesas, itens e ajustes. Em cada cartão há botões de WhatsApp: "Confirmar no WhatsApp" (Pendente ou Em preparo, com tempo de preparo e link) e "Avisar saída no WhatsApp" (Em rota, com entregador e link).

## Segurança (resumo)

- A chave anon fica no navegador por desenho; quem protege os dados são as regras (RLS) do `supabase.sql`.
- Visitantes só leem restaurante, cardápio e mesas. Pedidos e caixa são só da equipe.
- O cliente cria pedido pela função `criar_pedido`, que calcula preço e total no servidor. O link de acompanhamento usa um código aleatório (uuid): quem não tem o link não encontra o pedido, e a página não mostra telefone.
- Não há limite de pedidos por visitante: um mal-intencionado poderia criar pedidos falsos. Se virar problema, o próximo passo é um captcha ou uma Edge Function com limite por IP.

## Estrutura (MVC)

```
index.html
supabase.sql
css/style.css
js/
  app.js                     liga tudo: eventos, carregamento e tempo real
  models/                    dados e regras
    supabase.js              URL e chave do projeto, cliente do Supabase
    store.js                 estado, leitura do banco, login da equipe, tempo real da equipe
    pedido.js                criar pedido, mudar etapa, buscar pedido para acompanhar
    mesa.js                  mesas e fechamento de conta
    carrinho.js              pedido em montagem e validações
    whatsapp.js              links wa.me e link de acompanhamento
  views/                     só geram HTML
    helpers.js, layout.js, cardapio.js, pedidos.js, mesas.js, cadastro.js, entrar.js, acompanhar.js
  controllers/               recebem a ação, chamam o model e mandam a view redesenhar
    router.js, cliente.js, pedidos.js, mesas.js, cadastro.js, auth.js, acompanhar.js
```
