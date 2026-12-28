-- Permite que uma empresa (prestador) seja acessada por até 2 contas de
-- login diferentes (ex: dois sócios, ou o cliente + o contador), em vez de
-- um único user_id fixo. prestadores.user_id é mantido só como "quem criou
-- o cadastro" - a autorização de acesso passa a vir de prestador_membros.

create table prestador_membros (
  prestador_id uuid not null references prestadores(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (prestador_id, user_id)
);

alter table prestador_membros enable row level security;

-- Cada usuário só enxerga as próprias linhas de membership (não enxerga
-- quem mais tem acesso à mesma empresa). O insert/delete só acontece via
-- a função abaixo (security definer) - não há policy de insert direto.
create policy "prestador_membros_select_own" on prestador_membros
  for select using (user_id = auth.uid());

-- Backfill: dono atual de cada prestador já existente vira o primeiro membro.
insert into prestador_membros (prestador_id, user_id)
  select id, user_id from prestadores
  on conflict do nothing;

-- Troca a checagem de acesso de "user_id = auth.uid()" direto na linha de
-- prestadores por "é membro" (via prestador_membros), nas 4 tabelas.
drop policy if exists "prestadores_own" on prestadores;
create policy "prestadores_membros" on prestadores
  for all using (
    id in (select prestador_id from prestador_membros where user_id = auth.uid())
  ) with check (
    id in (select prestador_id from prestador_membros where user_id = auth.uid())
  );

drop policy if exists "tomadores_via_prestador" on tomadores;
create policy "tomadores_via_prestador" on tomadores
  for all using (
    prestador_id in (select prestador_id from prestador_membros where user_id = auth.uid())
  ) with check (
    prestador_id in (select prestador_id from prestador_membros where user_id = auth.uid())
  );

drop policy if exists "notas_fiscais_via_prestador" on notas_fiscais;
create policy "notas_fiscais_via_prestador" on notas_fiscais
  for all using (
    prestador_id in (select prestador_id from prestador_membros where user_id = auth.uid())
  ) with check (
    prestador_id in (select prestador_id from prestador_membros where user_id = auth.uid())
  );

drop policy if exists "eventos_via_nota" on eventos_nfse;
create policy "eventos_via_nota" on eventos_nfse
  for all using (
    nota_fiscal_id in (
      select nf.id from notas_fiscais nf
      where nf.prestador_id in (
        select prestador_id from prestador_membros where user_id = auth.uid()
      )
    )
  );

grant select on table prestador_membros to authenticated, service_role;

-- Cria a empresa (se o CNPJ ainda não existe) ou entra nela como segundo
-- membro (se já existe e tem menos de 2 membros). security definer porque,
-- ao entrar numa empresa existente, o usuário ainda não é membro dela e
-- portanto não enxergaria a linha via RLS normal - a trava do limite de 2
-- contas é feita aqui dentro, não pelo cliente.
create or replace function criar_ou_entrar_prestador(
  p_cnpj text,
  p_razao_social text,
  p_codigo_municipio text,
  p_regime_tributario text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prestador_id uuid;
  v_ja_membro boolean;
  v_membros_count int;
begin
  select id into v_prestador_id from prestadores where cnpj = p_cnpj for update;

  if v_prestador_id is not null then
    select exists(
      select 1 from prestador_membros
      where prestador_id = v_prestador_id and user_id = auth.uid()
    ) into v_ja_membro;

    if v_ja_membro then
      return v_prestador_id;
    end if;

    select count(*) into v_membros_count from prestador_membros where prestador_id = v_prestador_id;

    if v_membros_count >= 2 then
      raise exception 'limite_contas_atingido' using errcode = 'P0001';
    end if;

    insert into prestador_membros (prestador_id, user_id) values (v_prestador_id, auth.uid());
    return v_prestador_id;
  end if;

  insert into prestadores (user_id, cnpj, razao_social, codigo_municipio, regime_tributario)
  values (auth.uid(), p_cnpj, p_razao_social, p_codigo_municipio, p_regime_tributario)
  returning id into v_prestador_id;

  insert into prestador_membros (prestador_id, user_id) values (v_prestador_id, auth.uid());

  return v_prestador_id;
end;
$$;

grant execute on function criar_ou_entrar_prestador(text, text, text, text) to authenticated;
