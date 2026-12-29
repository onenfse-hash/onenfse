-- Modelo de acesso: toda empresa pode emitir 1 NFS-e grátis por mês. Pra
-- emitir mais que isso no mesmo mês, precisa resgatar um código de acesso
-- (vendido manualmente, fora do app - o código é gerado via script e
-- enviado pra pessoa após o pagamento).

alter table prestadores add column if not exists plano_liberado boolean not null default false;

create table codigos_acesso (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  prestador_id uuid references prestadores(id) on delete set null,
  ativado_em timestamptz,
  criado_em timestamptz not null default now()
);

alter table codigos_acesso enable row level security;

-- Resgate atômico: só permite UPDATE em código ainda não resgatado
-- (prestador_id is null), e só se o novo valor for um prestador do próprio
-- usuário. Concorrência (dois resgates do mesmo código ao mesmo tempo) é
-- resolvida pelo lock de linha normal do Postgres - o segundo UPDATE reavalia
-- o "using" depois do primeiro commitar e encontra prestador_id já setado.
create policy "codigos_acesso_resgatar" on codigos_acesso
  for update
  using (prestador_id is null)
  with check (
    prestador_id in (select prestador_id from prestador_membros where user_id = auth.uid())
  );

grant select, update on table codigos_acesso to authenticated;
grant select, insert, update, delete on table codigos_acesso to service_role;
