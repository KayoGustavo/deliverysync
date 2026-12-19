# DeliverySync

Sistema leve para restaurante pequeno com entrega e mesas: **cardápio digital, painel da equipe e acompanhamento do pedido ao vivo**.
HTML, CSS e JavaScript puros (sem build, sem servidor próprio), com banco e tempo real no **Supabase**.

> **Status: projeto de estudo e teste.** Funciona do começo ao fim, mas não foi feito para uso comercial sem os ajustes
> listados em [Limites conhecidos](#limites-conhecidos).

## O que ele faz

**Cliente (sem login)**
- Cardápio com categorias, observação por item e carrinho.
- Pedido **na mesa** (QR/escolha da mesa) ou **entrega**, com endereço em campos (CEP, rua, número, complemento, bairro, cidade, UF). O CEP preenche rua, bairro e cidade pelo ViaCEP.
- **Frete**: taxa fixa, ou por distância (taxa base + valor por km acima dos km incluídos, com raio máximo).
- **Tela de revisão** antes de enviar: itens, endereço, km, frete, contato, pagamento e total. Só o botão "Confirmar pedido" grava.
- **Consentimento de privacidade** (LGPD): caixa de aceite e política em texto na própria tela.
- **Meu pedido** (`?pedido=<código>`): página pública que mostra os itens, o total e a linha do tempo (Pendente, Em preparo, Pronto, Em rota, Entregue ou Cancelado), atualizada ao vivo. O cliente pode **cancelar enquanto o pedido estiver Pendente**.

**Equipe (login)**
- **Pedidos**: cartões por etapa, em tempo real, com avanço de status e entregador.
- **Comanda** para impressão (80 mm, preto e branco) com hora, itens, endereço, km, total e pagamento.
- **WhatsApp**: quatro mensagens prontas (novo pedido, confirmado/em preparo, pronto, saiu para entrega) com resumo e link de acompanhamento.
- **Mesas** (abrir, fechar conta), **Itens do cardápio**, **Novo pedido** (balcão, sem tela de revisão) e **Ajustes** (nome, cor, taxa, tempo de preparo, WhatsApp, endereço do restaurante e frete).

## Como colocar para funcionar

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No **SQL Editor**, rode o `supabase.sql` inteiro. Ele já cria tudo (tabelas, regras de segurança, funções, frete, cancelamento, proteção contra spam e dados de exemplo). Em **instalação nova não rode os arquivos `migracao-*.sql`**.
3. **Authentication > Providers > Email**: desligue "Allow new users to sign up". Em **Authentication > Users > Add user**, crie o usuário da equipe e rode no SQL Editor:
   ```sql
   insert into funcionarios (user_id, nome) select id, 'Equipe' from auth.users where email = 'SEU-EMAIL';
   ```
4. **Project Settings > API**: copie a Project URL e a chave `anon public` para `SUPABASE_URL` e `SUPABASE_ANON_KEY` em `js/models/supabase.js`.
5. Abra o `index.html` (Live Server no VS Code). Para o link de acompanhamento funcionar para os clientes, publique a pasta (Vercel, Netlify ou GitHub Pages).
6. Logado como equipe, em **Ajustes**, troque o WhatsApp de exemplo pelo do restaurante.

### Frete por distância (opcional)

1. Crie uma chave grátis em [openrouteservice.org](https://openrouteservice.org) (Dashboard > Request a token) e cole em `ORS_API_KEY`, no topo de `js/models/frete.js`.
2. Em **Ajustes > Frete**, escolha "Por distância" e defina km incluídos, valor por km e raio máximo.
3. Preencha o **endereço do restaurante** e clique em **Localizar no mapa**.

O frete por distância só liga quando as três coisas existem (chave, modo "Por distância" e restaurante localizado). Sem elas, o site cobra a taxa fixa.

A regra é a mesma no navegador e no banco: `taxa = base + (km acima do incluso, arredondado para cima) x valor por km`. O banco recusa entrega acima do raio máximo.

> O ORS usa o endereço `api.heigit.org`. O endereço antigo (`api.openrouteservice.org`) foi desativado.

**Como o endereço do cliente é encontrado** (para na primeira que achar rua/endereço exato):
campos com bairro, campos sem bairro, texto inteiro, outras formas do nome da rua (Quinze, 15 e XV de Novembro), coordenadas do CEP (BrasilAPI e AwesomeAPI) e, por último, o centro do bairro. Resultados que não são exatos aparecem como "(aproximado)". Se nada servir, o cliente vê o aviso e pode usar a taxa padrão. O ponto do centro da cidade é recusado de propósito, para não calcular 0 km.

## Atualizando um banco que já existe

Rode só o que faltar, uma vez cada, no SQL Editor:

| Arquivo | O que adiciona |
|---|---|
| `migracao-frete.sql` | colunas e regras do frete por distância |
| `migracao-cancelar.sql` | cancelamento do pedido pelo cliente (só enquanto Pendente) |
| `migracao-spam.sql` | proteção contra pedido falso ou duplicado |

Também existe a coluna `endereco` (jsonb) em `config_restaurante`, para o endereço do restaurante em campos:
`alter table config_restaurante add column if not exists endereco jsonb;`

## Segurança (resumo)

- A chave `anon` fica no navegador por desenho. Quem protege os dados são as regras (RLS) do `supabase.sql`: visitantes só leem restaurante, cardápio e mesas; pedidos e caixa são só da equipe.
- O cliente cria pedido pela função `criar_pedido`, que calcula **preço, taxa e total no servidor**. A página de acompanhamento usa um código aleatório (uuid) e não mostra telefone.
- **Proteção contra spam** (em `criar_pedido`, só para pedidos do cardápio): telefone válido; no máximo 2 pedidos Pendentes por telefone e 3 por mesa; 8 pedidos por hora por telefone; trava geral em 40 pedidos Pendentes.
- O cancelamento pelo cliente só funciona em pedido Pendente e é feito por função do banco.

## Limites conhecidos

- **Os km do frete vêm do navegador.** O banco confere o raio e recalcula o preço, mas não consegue provar a distância. Um usuário malicioso poderia mandar km menores. A correção é calcular o frete numa Edge Function.
- **A chave do mapa fica no código** e quem abrir o site pode vê-la. Serve para teste; para uso real, mova o cálculo para o servidor.
- **O mapa grátis falha em cidade pequena** (ruas que não estão no OpenStreetMap). Os planos de reserva (CEP, variações do nome) reduzem isso, mas não eliminam. O Google Maps é mais certeiro, mas exige cartão.
- **O ORS grátis tem cota diária**, e cada tentativa de endereço pode usar até 3 consultas.
- **Sem confirmação de pagamento online.** O pagamento (Pix, cartão ou dinheiro) é feito na entrega ou na mesa. Não há integração com gateway.
- **Sem alerta sonoro** de pedido novo no painel.
- **O anti-spam reduz o abuso, mas não elimina**: quem usar vários telefones ainda passa. O próximo passo seria captcha.
- **A política de privacidade é um modelo**, não parecer jurídico. Revise antes de usar com clientes reais.
- **O plano grátis do Supabase pausa o projeto após um período sem uso** e não tem backup automático.
- Não há testes automatizados no repositório.

## Estrutura (MVC)

```
index.html
supabase.sql                 instalação completa (já inclui as migrações)
migracao-*.sql               só para bancos já existentes
css/style.css
js/
  app.js                     liga tudo: eventos, carregamento e tempo real
  models/                    dados e regras
    supabase.js              URL e chave do projeto, cliente do Supabase
    store.js                 estado, leitura do banco, login da equipe, tempo real
    pedido.js                criar, avançar etapa, cancelar, buscar pedido para acompanhar
    mesa.js                  mesas e fechamento de conta
    carrinho.js              pedido em montagem, revisão, aceite e validações
    cep.js                   busca de endereço pelo CEP (ViaCEP)
    frete.js                 mapa, distância e taxa por km
    whatsapp.js              links wa.me, mensagens e link de acompanhamento
  views/                     só geram HTML
    helpers.js, layout.js, cardapio.js, pedidos.js, mesas.js, cadastro.js,
    entrar.js, acompanhar.js, comanda.js
  controllers/               recebem a ação, chamam o model e mandam a view redesenhar
    router.js, cliente.js, pedidos.js, mesas.js, cadastro.js, auth.js, acompanhar.js
```

Tudo vive no objeto global `window.DS = { M, V, C }` (models, views, controllers), com tags `<script>` comuns. Por isso funciona abrindo direto do disco. A ordem dos scripts no `index.html` importa: o `supabase.js` vem primeiro, porque é ele que cria o `DS`.

## Tecnologias

HTML, CSS, JavaScript puro, Supabase (PostgreSQL, Auth, Realtime e funções SQL), ViaCEP, OpenRouteService (`api.heigit.org`), BrasilAPI e AwesomeAPI (coordenadas do CEP), WhatsApp via `wa.me`. Hospedagem estática (Vercel).
