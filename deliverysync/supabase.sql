-- =====================================================================
-- DeliverySync, banco no Supabase (um projeto = um restaurante)
--
-- Como usar:
--   1. Supabase > SQL Editor > New query, cole este arquivo inteiro e clique em Run.
--   2. Authentication > Providers > Email: deixe o login por e-mail ligado e DESLIGUE "Allow new users to sign up"
--      (a equipe é criada por você, em Authentication > Users > Add user).
--   3. Depois de criar o usuário da equipe, rode no SQL Editor (troque o e-mail):
--        insert into funcionarios (user_id, nome)
--        select id, 'Equipe' from auth.users where email = 'equipe@seurestaurante.com';
--   4. Preencha SUPABASE_URL e SUPABASE_ANON_KEY em js/models/supabase.js.
--
-- Quem pode o quê (RLS):
--   visitante (anon)  lê restaurante, cardápio e mesas; cria pedido SÓ pela função criar_pedido();
--                     vê um pedido SÓ pela função acompanhar_pedido(), e só quem tem o código (uuid) do pedido.
--   funcionário       (usuário listado em "funcionarios") lê e altera tudo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
-- Horário de funcionamento: 7 posições (0 = domingo ... 6 = sábado). Cada uma é null (fechado)
-- ou {"ab":"11:00","fe":"23:00"}. Se "fe" for menor que "ab", a loja fecha depois da meia-noite.
create function horarios_ok(h jsonb) returns boolean
language plpgsql immutable as $$
declare i int; e jsonb;
begin
    if jsonb_typeof(h) <> 'array' or jsonb_array_length(h) <> 7 then return false; end if;
    for i in 0..6 loop
        e := h -> i;
        if jsonb_typeof(e) = 'null' then continue; end if;
        if jsonb_typeof(e) <> 'object' then return false; end if;
        if coalesce(e->>'ab', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
           or coalesce(e->>'fe', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
           or e->>'ab' = e->>'fe' then return false; end if;
    end loop;
    return true;
end $$;

-- Frete por bairro: lista [{"nome":"Centro","taxa":5}]. Nomes não se repetem (sem diferenciar maiúsculas) e a taxa vai de 0 a 9999.
create or replace function bairros_ok(p jsonb) returns boolean
language plpgsql immutable as $$
declare b jsonb; nomes text[] := '{}'; n text;
begin
    if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 200 then return false; end if;
    for b in select * from jsonb_array_elements(p) loop
        if jsonb_typeof(b) <> 'object' or jsonb_typeof(b->'nome') <> 'string' or jsonb_typeof(b->'taxa') <> 'number' then return false; end if;
        n := translate(lower(btrim(b->>'nome')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc');
        if char_length(n) not between 1 and 60 or n = any(nomes) then return false; end if;
        if (b->>'taxa')::numeric not between 0 and 9999 then return false; end if;
        nomes := nomes || n;
    end loop;
    return true;
exception when others then return false;
end $$;

create table config_restaurante (
    id       int primary key default 1 check (id = 1),          -- sempre uma única linha
    nome     text not null default 'Seu Restaurante',
    cor      text not null default '#FF6B00' check (cor ~ '^#[0-9A-Fa-f]{6}$'),
    banner   text not null default '',
    logo     text not null default '',                            -- imagem em data URL (até ~500 KB)
    whats    text not null default '' check (whats ~ '^[0-9]*$'), -- só dígitos, com 55 + DDD
    taxa     numeric(10,2) not null default 5 check (taxa >= 0),
    preparo  int not null default 30 check (preparo > 0),
    -- frete: 'fixo' = sempre a taxa acima; 'distancia' = taxa + (km acima do incluso) x valor por km;
    --        'bairro' = a taxa do bairro escolhido na lista frete_bairros
    frete_modo       text not null default 'fixo' check (frete_modo in ('fixo','distancia','bairro')),
    frete_bairros    jsonb not null default '[]' check (bairros_ok(frete_bairros)),
    frete_km_incluso numeric(5,2) not null default 2  check (frete_km_incluso >= 0),
    frete_por_km     numeric(10,2) not null default 1.5 check (frete_por_km >= 0),
    frete_raio_max   numeric(5,2) not null default 10 check (frete_raio_max > 0),
    lat              numeric(9,6),                                -- local do restaurante
    lon              numeric(9,6),
    endereco         jsonb,                                       -- endereço do restaurante em campos (CEP, rua, número...)
    -- Loja aberta ou fechada: 'aberta' / 'fechada' valem na hora (manual); 'horario' segue a grade abaixo
    loja_modo        text not null default 'aberta' check (loja_modo in ('aberta','fechada','horario')),
    horarios         jsonb not null default '[{"ab":"11:00","fe":"23:00"},{"ab":"11:00","fe":"23:00"},{"ab":"11:00","fe":"23:00"},{"ab":"11:00","fe":"23:00"},{"ab":"11:00","fe":"23:00"},{"ab":"11:00","fe":"23:00"},{"ab":"11:00","fe":"23:00"}]' check (horarios_ok(horarios)),
    fuso             text not null default 'America/Sao_Paulo',
    -- Pix manual: a chave e o nome/cidade do recebedor; o QR Code é gerado no navegador, sem gateway
    pix_chave        text not null default '',
    pix_nome         text not null default '',
    pix_cidade       text not null default '',
    constraint config_pix_ok check (
        char_length(pix_chave) <= 77 and char_length(pix_nome) <= 25 and char_length(pix_cidade) <= 15
        and (pix_chave = '' or (
            pix_chave ~ '^(\d{11}|\d{14}|\+55\d{10,11}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})$'
            and btrim(pix_nome) <> '' and btrim(pix_cidade) <> ''))
    )
);

create table categorias (
    id     text primary key default gen_random_uuid()::text,
    nome   text not null,
    ordem  int not null default 0,
    constraint categorias_nome_ok check (char_length(btrim(nome)) between 1 and 40)
);

-- Opções do item (tamanho, borda, extras). Lista de grupos:
--   [{"id":"g1","nome":"Tamanho","min":1,"max":1,"itens":[{"id":"o1","nome":"Grande","preco":10}]}]
-- min/max = quantas opções o cliente precisa/pode escolher no grupo. Os ids não se repetem dentro do item.
create or replace function opcoes_ok(p jsonb) returns boolean
language plpgsql immutable as $$
declare g jsonb; o jsonb; ids text[] := '{}'; n int; mn int; mx int;
begin
    if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 8 then return false; end if;
    for g in select * from jsonb_array_elements(p) loop
        if jsonb_typeof(g) <> 'object'
           or jsonb_typeof(g->'id') <> 'string' or jsonb_typeof(g->'nome') <> 'string' or jsonb_typeof(g->'itens') <> 'array'
           or jsonb_typeof(g->'min') <> 'number' or jsonb_typeof(g->'max') <> 'number' then return false; end if;
        if char_length(g->>'id') not between 1 and 20 or char_length(btrim(g->>'nome')) not between 1 and 40 then return false; end if;
        if (g->>'id') = any(ids) then return false; end if;
        ids := ids || (g->>'id');
        n := jsonb_array_length(g->'itens');
        mn := (g->>'min')::numeric; mx := (g->>'max')::numeric;
        if (g->>'min')::numeric <> mn or (g->>'max')::numeric <> mx then return false; end if;
        if n not between 1 and 20 or mn not between 0 and n or mx not between greatest(mn, 1) and n then return false; end if;
        for o in select * from jsonb_array_elements(g->'itens') loop
            if jsonb_typeof(o) <> 'object' or jsonb_typeof(o->'id') <> 'string' or jsonb_typeof(o->'nome') <> 'string'
               or jsonb_typeof(o->'preco') <> 'number' then return false; end if;
            if char_length(o->>'id') not between 1 and 20 or char_length(btrim(o->>'nome')) not between 1 and 60 then return false; end if;
            if (o->>'preco')::numeric not between 0 and 9999 then return false; end if;
            if (o->>'id') = any(ids) then return false; end if;
            ids := ids || (o->>'id');
        end loop;
    end loop;
    return true;
exception when others then return false;
end $$;

create table produtos (
    id            text primary key default gen_random_uuid()::text,
    categoria_id  text references categorias(id) on delete set null,
    nome          text not null,
    descricao     text not null default '',
    preco         numeric(10,2) not null check (preco >= 0),
    disponivel    boolean not null default true,
    ordem         int not null default 0,
    imagem        text,                                       -- 'p:burger' (imagem padrão) ou https da foto enviada; vazio = automática
    opcoes        jsonb not null default '[]',                -- grupos de opções do item (tamanho, borda, extras), veja opcoes_ok()
    constraint produtos_opcoes_ok check (opcoes_ok(opcoes)),
    constraint produtos_imagem_ok check (imagem is null or (length(imagem) <= 500 and imagem ~ '^(p:[a-z]+|https://.+)$')),
    constraint produtos_texto_ok  check (char_length(btrim(nome)) between 1 and 80 and char_length(descricao) <= 300)
);

create table mesas (
    id         text primary key default gen_random_uuid()::text,
    numero     int not null unique check (numero > 0),
    status     text not null default 'Livre' check (status in ('Livre','Ocupada','Aguardando Conta')),
    aberta_em  timestamptz
);

create table entregadores (
    id    text primary key default gen_random_uuid()::text,
    nome  text not null
);

-- Quem é da equipe: usuários do Supabase Auth listados aqui
create table funcionarios (
    user_id  uuid primary key references auth.users(id) on delete cascade,
    nome     text
);

create sequence pedidos_numero_seq start 106;   -- número curto mostrado na tela (#106)

create table pedidos (
    id               uuid primary key default gen_random_uuid(),    -- código secreto usado no link de acompanhamento
    numero           int not null unique default nextval('pedidos_numero_seq'),
    tipo             text not null check (tipo in ('Mesa','Delivery')),
    mesa_id          text references mesas(id),
    cliente_nome     text not null default '',
    cliente_tel      text not null default '',
    endereco         text,
    status           text not null default 'Pendente'
                     check (status in ('Pendente','Em Preparo','Pronto','Em Rota','Entregue','Cancelado')),
    forma_pagamento  text check (forma_pagamento in ('Pix','Cartão','Dinheiro')),
    taxa_entrega     numeric(10,2) not null default 0,
    distancia_km     numeric(6,2),
    itens            jsonb not null default '[]',        -- [{pid, nome, qtd, preco, opcoes, obs}]: preço do momento (já com as opções) e nomes das opções
    total            numeric(10,2) not null default 0,
    entregador_id    text references entregadores(id) on delete set null,
    origem           text not null default 'Cardápio' check (origem in ('Cardápio','Balcão')),
    fechado          boolean not null default false,     -- conta da mesa já paga
    pago             boolean not null default false,     -- entrega já lançada no caixa
    pix_pago_em      timestamptz,                        -- quando a equipe confirmou o Pix (vazio = ainda não)
    criado_em        timestamptz not null default now(),
    check ((tipo = 'Mesa' and mesa_id is not null) or (tipo = 'Delivery' and endereco is not null))
);
create index pedidos_painel on pedidos (status, criado_em);

create table caixa (
    id     bigint generated always as identity primary key,
    valor  numeric(10,2) not null,
    forma  text,
    quando timestamptz not null default now(),
    ref    text
);
create index caixa_quando on caixa (quando);

-- ---------------------------------------------------------------------
-- Funções
-- ---------------------------------------------------------------------
create function sou_funcionario() returns boolean
language sql stable security definer set search_path = public as $$
    select exists (select 1 from funcionarios where user_id = auth.uid())
$$;

-- A loja está aberta? (só vale para pedidos do cardápio; a equipe no balcão não é barrada)
-- Se algo estiver estranho na configuração, não trava a loja: responde "aberta".
create function loja_aberta(p_quando timestamptz default now()) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare c config_restaurante%rowtype; t timestamp; d int; m int; h jsonb; a int; f int;
begin
    select * into c from config_restaurante where id = 1;
    if not found or c.loja_modo = 'aberta' then return true; end if;
    if c.loja_modo = 'fechada' then return false; end if;
    t := p_quando at time zone c.fuso;
    m := extract(hour from t)::int * 60 + extract(minute from t)::int;
    d := extract(dow from t)::int;
    h := c.horarios -> d;                                   -- o horário de hoje
    if jsonb_typeof(h) = 'object' then
        a := split_part(h->>'ab', ':', 1)::int * 60 + split_part(h->>'ab', ':', 2)::int;
        f := split_part(h->>'fe', ':', 1)::int * 60 + split_part(h->>'fe', ':', 2)::int;
        if a < f and m >= a and m < f then return true; end if;
        if a > f and m >= a then return true; end if;       -- fecha depois da meia-noite: a parte de hoje
    end if;
    h := c.horarios -> ((d + 6) % 7);                       -- o horário de ontem que passou da meia-noite
    if jsonb_typeof(h) = 'object' then
        a := split_part(h->>'ab', ':', 1)::int * 60 + split_part(h->>'ab', ':', 2)::int;
        f := split_part(h->>'fe', ':', 1)::int * 60 + split_part(h->>'fe', ':', 2)::int;
        if a > f and m < f then return true; end if;
    end if;
    return false;
exception when others then return true;
end $$;

-- Cria um pedido. Preço, taxa e total vêm do banco, nunca do navegador.
-- p_itens: [{"pid":"p1","qtd":2,"obs":"sem cebola"}]   Devolve {id, numero, total}
create function criar_pedido(
    p_tipo text, p_mesa_id text, p_nome text, p_tel text, p_endereco text,
    p_forma text, p_origem text, p_itens jsonb, p_distancia_km numeric default null, p_bairro text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_cfg config_restaurante%rowtype; v_it jsonb; v_prod produtos%rowtype; v_qtd int;
    v_lista jsonb := '[]'; v_sub numeric(10,2) := 0; v_taxa numeric(10,2) := 0;
    v_origem text; v_id uuid; v_num int; v_km numeric(6,2);
    v_dig text; v_pend int; v_hora int; v_b jsonb; v_aviso text := '';
    v_extra numeric; v_nomes jsonb; v_g jsonb; v_o jsonb; v_ops jsonb; v_n int; v_tot int;
begin
    if p_tipo not in ('Mesa','Delivery') then raise exception 'Tipo de pedido inválido.'; end if;
    if p_forma not in ('Pix','Cartão','Dinheiro') then raise exception 'Forma de pagamento inválida.'; end if;
    if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) not between 1 and 50 then
        raise exception 'Pedido sem itens.'; end if;
    if length(coalesce(p_nome,'')) > 100 or length(coalesce(p_tel,'')) > 20 or length(coalesce(p_endereco,'')) > 300 then
        raise exception 'Texto longo demais.'; end if;

    -- "Balcão" só vale para a equipe
    v_origem := case when p_origem = 'Balcão' and sou_funcionario() then 'Balcão' else 'Cardápio' end;
    if v_origem = 'Cardápio' and btrim(coalesce(p_nome,'')) = '' then raise exception 'Informe o seu nome.'; end if;
    if v_origem = 'Cardápio' and not loja_aberta() then
        raise exception 'Estamos fechados no momento. Tente de novo no horário de funcionamento.'; end if;

    select * into v_cfg from config_restaurante where id = 1;

    -- Anti-spam (só para pedidos do cardápio público; a equipe no balcão não tem limite)
    if v_origem = 'Cardápio' then
        v_dig := regexp_replace(coalesce(p_tel,''), '\D', '', 'g');
        v_dig := regexp_replace(v_dig, '^55(\d{10,11})$', '\1');   -- (42) 99999-9999 e 5542999999999 são o mesmo telefone
        if p_tipo = 'Delivery' and (length(v_dig) > 13 or v_dig ~ '^(\d)\1*$') then
            raise exception 'Informe um WhatsApp válido.'; end if;
        -- um pedido por vez de cada telefone ou mesa (evita duplo clique e briga de pedidos)
        perform pg_advisory_xact_lock(hashtext(case when p_tipo = 'Mesa' then 'mesa:' || p_mesa_id else 'tel:' || v_dig end));
        if p_tipo = 'Delivery' then
            select count(*) filter (where status = 'Pendente'),
                   count(*) filter (where criado_em > now() - interval '1 hour')
              into v_pend, v_hora
              from pedidos
             where origem = 'Cardápio' and regexp_replace(regexp_replace(cliente_tel, '\D', '', 'g'), '^55(\d{10,11})$', '\1') = v_dig;
            if v_pend >= 2 then
                raise exception 'Você já tem 2 pedidos aguardando confirmação. Espere o restaurante aceitar, cancele o último em "Meu pedido" ou chame no WhatsApp.'; end if;
            if v_hora >= 8 then
                raise exception 'Muitos pedidos em pouco tempo. Tente de novo mais tarde ou chame o restaurante.'; end if;
        else
            select count(*) into v_pend from pedidos
             where origem = 'Cardápio' and mesa_id = p_mesa_id and status = 'Pendente';
            if v_pend >= 3 then
                raise exception 'Esta mesa já tem pedidos aguardando. Chame o atendente.'; end if;
        end if;
        -- trava geral: restaurante já tem pedido demais esperando = algo estranho
        if (select count(*) from pedidos where origem = 'Cardápio' and status = 'Pendente') >= 40 then
            raise exception 'O restaurante está com muitos pedidos aguardando. Tente de novo em instantes.'; end if;
    end if;

    if p_tipo = 'Mesa' then
        if not exists (select 1 from mesas where id = p_mesa_id) then raise exception 'Mesa não encontrada.'; end if;
    else
        if btrim(coalesce(p_endereco,'')) = '' then raise exception 'Informe o endereço de entrega.'; end if;
        if v_origem = 'Cardápio' and length(regexp_replace(coalesce(p_tel,''), '\D', '', 'g')) < 10 then
            raise exception 'Informe um WhatsApp com DDD.'; end if;
        v_taxa := v_cfg.taxa;
        -- frete por distância: o navegador manda os km, o preço sai da regra do banco
        if v_cfg.frete_modo = 'distancia' and p_distancia_km is not null then
            if p_distancia_km < 0 or p_distancia_km > 500 then raise exception 'Distância inválida.'; end if;
            if p_distancia_km > v_cfg.frete_raio_max then
                raise exception 'Endereço fora da área de entrega (máximo % km).', v_cfg.frete_raio_max; end if;
            v_km := round(p_distancia_km, 1);
            v_taxa := v_cfg.taxa + greatest(0, ceil(v_km - v_cfg.frete_km_incluso)) * v_cfg.frete_por_km;
        elsif v_cfg.frete_modo = 'distancia' and v_origem = 'Cardápio' then
            -- sem km (mapa fora do ar ou endereço não localizado): vale a taxa padrão, mas o pedido avisa a equipe para confirmar o frete
            v_aviso := ' · FRETE PADRÃO: confirmar valor';
        end if;
        -- frete por bairro: a taxa sai da lista cadastrada, nunca do navegador.
        if v_cfg.frete_modo = 'bairro' then
            select b into v_b from jsonb_array_elements(v_cfg.frete_bairros) b
             where lower(btrim(b->>'nome')) = lower(btrim(coalesce(p_bairro,''))) limit 1;
            if v_b is null then raise exception 'Escolha um bairro da lista de entrega.'; end if;
            if position(lower(btrim(v_b->>'nome')) in lower(p_endereco)) = 0 then
                raise exception 'O endereço não confere com o bairro escolhido.'; end if;
            v_taxa := (v_b->>'taxa')::numeric;
        end if;
    end if;

    for v_it in select * from jsonb_array_elements(p_itens) loop
        select * into v_prod from produtos where id = v_it->>'pid' and disponivel;
        if not found then raise exception 'Um dos itens não está mais disponível.'; end if;
        v_qtd := coalesce((v_it->>'qtd')::int, 0);
        if v_qtd not between 1 and 50 then raise exception 'Quantidade inválida.'; end if;

        -- opções (tamanho, borda, extras): confere grupo a grupo e soma o preço delas, sempre pelo cadastro do banco
        v_ops := coalesce(v_it->'ops', '[]'::jsonb);
        if jsonb_typeof(v_ops) <> 'array' or jsonb_array_length(v_ops) > 40 then raise exception 'Opções inválidas.'; end if;
        v_extra := 0; v_nomes := '[]'; v_tot := 0;
        for v_g in select * from jsonb_array_elements(v_prod.opcoes) loop
            v_n := 0;
            for v_o in select * from jsonb_array_elements(v_g->'itens') loop
                if v_ops @> to_jsonb(v_o->>'id') then
                    v_n := v_n + 1;
                    v_extra := v_extra + (v_o->>'preco')::numeric;
                    v_nomes := v_nomes || to_jsonb(v_o->>'nome');
                end if;
            end loop;
            if v_n < (v_g->>'min')::int then raise exception 'Escolha uma opção em "%" (%).', v_g->>'nome', v_prod.nome; end if;
            if v_n > (v_g->>'max')::int then raise exception 'Opções demais em "%" (%).', v_g->>'nome', v_prod.nome; end if;
            v_tot := v_tot + v_n;
        end loop;
        if v_tot <> jsonb_array_length(v_ops) then raise exception 'Opções inválidas.'; end if;   -- id que não existe ou repetido

        v_lista := v_lista || jsonb_build_object('pid', v_prod.id, 'nome', v_prod.nome, 'qtd', v_qtd,
                       'preco', v_prod.preco + v_extra, 'opcoes', v_nomes, 'obs', left(coalesce(v_it->>'obs',''), 200));
        v_sub := v_sub + (v_prod.preco + v_extra) * v_qtd;
    end loop;

    insert into pedidos (tipo, mesa_id, cliente_nome, cliente_tel, endereco, forma_pagamento, taxa_entrega, distancia_km, itens, total, origem)
    values (p_tipo, case when p_tipo = 'Mesa' then p_mesa_id end, btrim(coalesce(p_nome,'')), btrim(coalesce(p_tel,'')),
            case when p_tipo = 'Delivery' then left(btrim(p_endereco), 300 - length(v_aviso)) || v_aviso end, p_forma, v_taxa, v_km, v_lista, v_sub + v_taxa, v_origem)
    returning id, numero into v_id, v_num;

    if p_tipo = 'Mesa' then
        update mesas set status = 'Ocupada', aberta_em = now() where id = p_mesa_id and status = 'Livre';
    end if;
    return jsonb_build_object('id', v_id, 'numero', v_num, 'total', v_sub + v_taxa);
end $$;

-- Página pública de acompanhamento: devolve um pedido pelo código. Não devolve telefone.
create function acompanhar_pedido(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object(
        'numero', p.numero, 'tipo', p.tipo, 'status', p.status, 'mesa_numero', m.numero,
        'endereco', p.endereco, 'forma', p.forma_pagamento, 'itens', p.itens, 'taxa', p.taxa_entrega,
        'total', p.total, 'criado', p.criado_em, 'entregador', e.nome, 'pix_pago', p.pix_pago_em is not null,
        'restaurante', jsonb_build_object('nome', c.nome, 'whats', c.whats, 'preparo', c.preparo, 'cor', c.cor,
            'pix', case when c.pix_chave <> '' then jsonb_build_object('chave', c.pix_chave, 'nome', c.pix_nome, 'cidade', c.pix_cidade) end))
    from pedidos p
    left join mesas m on m.id = p.mesa_id
    left join entregadores e on e.id = p.entregador_id
    cross join config_restaurante c
    where p.id = p_id
$$;

-- Cliente cancela o próprio pedido (pelo código do pedido), mas só enquanto o restaurante ainda não aceitou.
create function cancelar_pedido_cliente(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
    select status into v_status from pedidos where id = p_id for update;
    if not found then raise exception 'Pedido não encontrado.'; end if;
    if v_status = 'Cancelado' then return jsonb_build_object('status', v_status); end if;
    if v_status <> 'Pendente' then
        raise exception 'O restaurante já aceitou este pedido e ele não pode mais ser cancelado por aqui. Fale com o restaurante.'; end if;
    update pedidos set status = 'Cancelado' where id = p_id;
    return jsonb_build_object('status', 'Cancelado');
end $$;
revoke all on function cancelar_pedido_cliente(uuid) from public;
grant execute on function cancelar_pedido_cliente(uuid) to anon, authenticated;

-- Fecha a conta de uma mesa: soma os pedidos entregues, lança no caixa e libera a mesa. Só equipe.
create function fechar_conta(p_mesa_id text, p_servico boolean, p_forma text) returns numeric
language plpgsql security definer set search_path = public as $$
declare v_sub numeric(10,2); v_tot numeric(10,2); v_num int;
begin
    if not sou_funcionario() then raise exception 'Apenas a equipe pode fechar contas.'; end if;
    if p_forma not in ('Pix','Cartão','Dinheiro') then raise exception 'Forma de pagamento inválida.'; end if;
    select numero into v_num from mesas where id = p_mesa_id for update;
    if not found then raise exception 'Mesa não encontrada.'; end if;
    if exists (select 1 from pedidos where mesa_id = p_mesa_id and not fechado and status in ('Pendente','Em Preparo','Pronto')) then
        raise exception 'Ainda há itens na cozinha. Marque como servidos antes de fechar.'; end if;
    select coalesce(sum(total), 0) into v_sub from pedidos
     where mesa_id = p_mesa_id and not fechado and status <> 'Cancelado';
    if v_sub = 0 then raise exception 'Nenhum pedido nesta mesa.'; end if;
    v_tot := round(v_sub * case when p_servico then 1.10 else 1 end, 2);
    update pedidos set fechado = true where mesa_id = p_mesa_id and not fechado;
    insert into caixa (valor, forma, ref) values (v_tot, p_forma, 'Mesa ' || v_num);
    update mesas set status = 'Livre', aberta_em = null where id = p_mesa_id;
    return v_tot;
end $$;

-- Entrega confirmada: lança no caixa uma única vez
create function pedidos_antes_atualizar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if new.status = 'Entregue' and old.status <> 'Entregue' and new.tipo = 'Delivery' and not new.pago then
        insert into caixa (valor, forma, ref) values (new.total, new.forma_pagamento, 'Delivery #' || new.numero);
        new.pago := true;
    end if;
    return new;
end $$;
create trigger pedidos_antes_atualizar before update on pedidos
    for each row execute function pedidos_antes_atualizar();

-- Quando a etapa muda, avisa a tela de acompanhamento daquele pedido (canal público "pedido:<código>").
-- (também avisa quando a equipe confirma o Pix.) O canal só leva a etapa; os dados do pedido a página busca por acompanhar_pedido().
create function pedidos_avisar_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    begin
        perform realtime.send(jsonb_build_object('status', new.status), 'status', 'pedido:' || new.id::text, false);
    exception when others then null;   -- se o Realtime falhar, o pedido não pode falhar; a página também consulta de tempos em tempos
    end;
    return null;
end $$;
create trigger pedidos_avisar_status after update of status, pix_pago_em on pedidos
    for each row when (old.status is distinct from new.status or old.pix_pago_em is distinct from new.pix_pago_em)
    execute function pedidos_avisar_status();

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table config_restaurante enable row level security;
alter table categorias         enable row level security;
alter table produtos           enable row level security;
alter table mesas              enable row level security;
alter table entregadores       enable row level security;
alter table funcionarios       enable row level security;
alter table pedidos            enable row level security;
alter table caixa              enable row level security;

-- Público: vitrine
create policy publico_le_config     on config_restaurante for select to anon, authenticated using (true);
create policy publico_le_categorias on categorias         for select to anon, authenticated using (true);
create policy publico_le_produtos   on produtos           for select to anon, authenticated using (true);
create policy publico_le_mesas      on mesas              for select to anon, authenticated using (true);

-- Equipe: tudo
create policy equipe_config       on config_restaurante for update to authenticated using (sou_funcionario()) with check (sou_funcionario());
create policy equipe_categorias   on categorias         for all    to authenticated using (sou_funcionario()) with check (sou_funcionario());
create policy equipe_produtos     on produtos           for all    to authenticated using (sou_funcionario()) with check (sou_funcionario());
create policy equipe_mesas        on mesas              for all    to authenticated using (sou_funcionario()) with check (sou_funcionario());
create policy equipe_entregadores on entregadores       for all    to authenticated using (sou_funcionario()) with check (sou_funcionario());
create policy equipe_pedidos      on pedidos            for all    to authenticated using (sou_funcionario()) with check (sou_funcionario());
create policy equipe_caixa        on caixa              for all    to authenticated using (sou_funcionario()) with check (sou_funcionario());
create policy equipe_se_ve        on funcionarios       for select to authenticated using (user_id = auth.uid());
-- (pedidos e caixa não têm política para "anon": o visitante não lê nem escreve neles diretamente)

revoke all on function loja_aberta, criar_pedido, acompanhar_pedido, fechar_conta, sou_funcionario from public;
grant execute on function criar_pedido, acompanhar_pedido, sou_funcionario to anon, authenticated;
grant execute on function fechar_conta to authenticated;

-- ---------------------------------------------------------------------
-- Tempo real: o painel da equipe recebe pedidos e mesas na hora
-- (as regras de RLS valem: só a equipe recebe os eventos)
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table pedidos, mesas;

-- ---------------------------------------------------------------------
-- Fotos do cardápio (Storage)
-- ---------------------------------------------------------------------
-- pasta pública das fotos (qualquer um vê; só a equipe envia e apaga; até 1 MB, só imagem)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cardapio', 'cardapio', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 1048576,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists equipe_envia_fotos   on storage.objects;
drop policy if exists equipe_troca_fotos   on storage.objects;
drop policy if exists equipe_apaga_fotos   on storage.objects;
create policy equipe_envia_fotos on storage.objects for insert to authenticated
    with check (bucket_id = 'cardapio' and public.sou_funcionario());
create policy equipe_troca_fotos on storage.objects for update to authenticated
    using (bucket_id = 'cardapio' and public.sou_funcionario())
    with check (bucket_id = 'cardapio' and public.sou_funcionario());
create policy equipe_apaga_fotos on storage.objects for delete to authenticated
    using (bucket_id = 'cardapio' and public.sou_funcionario());

-- ---------------------------------------------------------------------
-- Dados de exemplo (apague se quiser começar do zero)
-- ---------------------------------------------------------------------
insert into config_restaurante (id, nome, cor, banner, whats, taxa, preparo)
values (1, 'Seu Restaurante', '#FF6B00', 'Pizza grande + Guaraná 2L por R$ 59,90', '5500900000000', 5, 30);

insert into categorias (id, nome, ordem) values ('c1','Lanches',1), ('c2','Pizzas',2), ('c3','Porções',3), ('c4','Bebidas',4);

insert into produtos (id, categoria_id, nome, descricao, preco, ordem) values
 ('p1','c1','Hambúrguer Artesanal','Pão brioche, blend 180 g, queijo e maionese da casa',32.90,1),
 ('p2','c1','X-Frango','Frango desfiado, queijo, alface e tomate',27.50,2),
 ('p3','c1','Hot Dog Completo','Duas salsichas, purê, vinagrete e batata palha',19.90,3),
 ('p4','c2','Pizza Calabresa','Grande, 8 fatias, calabresa e cebola',49.90,4),
 ('p5','c2','Pizza Margherita','Grande, 8 fatias, tomate, mussarela e manjericão',46.90,5),
 ('p6','c2','Pizza Frango com Catupiry','Grande, 8 fatias',52.90,6),
 ('p7','c3','Batata Frita','Porção de 400 g',24.90,7),
 ('p8','c3','Onion Rings','Porção com 12 anéis',22.90,8),
 ('p9','c4','Guaraná 2L','Garrafa de 2 litros',12.00,9),
 ('p10','c4','Suco de Laranja','400 ml, natural',9.50,10),
 ('p11','c4','Água Mineral','500 ml',5.00,11);

insert into mesas (id, numero) select 'm' || n, n from generate_series(1, 8) n;
update mesas set status = 'Ocupada',          aberta_em = now() - interval '26 minutes' where id = 'm3';
update mesas set status = 'Ocupada',          aberta_em = now() - interval '36 minutes' where id = 'm5';
update mesas set status = 'Aguardando Conta', aberta_em = now() - interval '71 minutes' where id = 'm7';

insert into entregadores (id, nome) values ('b1','João'), ('b2','Marcos'), ('b3','Ana');

insert into pedidos (numero, tipo, mesa_id, cliente_nome, cliente_tel, endereco, status, forma_pagamento, taxa_entrega, itens, total, entregador_id, criado_em) values
 (100,'Mesa','m7','Lucas','',null,'Entregue','Cartão',0,
   '[{"pid":"p4","nome":"Pizza Calabresa","qtd":1,"preco":49.90,"obs":""},{"pid":"p9","nome":"Guaraná 2L","qtd":1,"preco":12.00,"obs":""},{"pid":"p7","nome":"Batata Frita","qtd":1,"preco":24.90,"obs":""}]', 86.80, null, now() - interval '63 minutes'),
 (101,'Mesa','m3','Rafael','',null,'Em Preparo','Cartão',0,
   '[{"pid":"p1","nome":"Hambúrguer Artesanal","qtd":2,"preco":32.90,"obs":"Um sem cebola"},{"pid":"p7","nome":"Batata Frita","qtd":1,"preco":24.90,"obs":""}]', 90.70, null, now() - interval '12 minutes'),
 (102,'Delivery',null,'Carlos Silva','(00) 90000-1102','Rua das Acácias, 120 — Centro','Pendente','Pix',5,
   '[{"pid":"p4","nome":"Pizza Calabresa","qtd":1,"preco":49.90,"obs":""},{"pid":"p9","nome":"Guaraná 2L","qtd":1,"preco":12.00,"obs":""}]', 66.90, null, now() - interval '17 minutes'),
 (103,'Mesa','m5','Beatriz','',null,'Pendente','Pix',0,
   '[{"pid":"p5","nome":"Pizza Margherita","qtd":1,"preco":46.90,"obs":""},{"pid":"p10","nome":"Suco de Laranja","qtd":2,"preco":9.50,"obs":""}]', 65.90, null, now() - interval '34 minutes'),
 (104,'Delivery',null,'Marina Souza','(00) 90000-1104','Av. Brasil, 845, apto 32','Pronto','Cartão',5,
   '[{"pid":"p2","nome":"X-Frango","qtd":2,"preco":27.50,"obs":""},{"pid":"p8","nome":"Onion Rings","qtd":1,"preco":22.90,"obs":""}]', 82.90, null, now() - interval '22 minutes'),
 (105,'Delivery',null,'Pedro Alves','(00) 90000-1105','Rua XV de Novembro, 77','Em Rota','Dinheiro',5,
   '[{"pid":"p6","nome":"Pizza Frango com Catupiry","qtd":1,"preco":52.90,"obs":""},{"pid":"p9","nome":"Guaraná 2L","qtd":1,"preco":12.00,"obs":""}]', 69.90, 'b2', now() - interval '41 minutes');

insert into caixa (valor, forma, quando, ref) values
 (86.40, 'Pix',    now() - interval '150 minutes', 'Mesa 2'),
 (112.00,'Cartão', now() - interval '95 minutes',  'Mesa 6'),
 (54.90, 'Pix',    now() - interval '40 minutes',  'Delivery #99');