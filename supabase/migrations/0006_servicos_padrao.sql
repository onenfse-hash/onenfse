-- Tipos de serviço configuráveis por prestador: cada um empacota o código
-- de tributação (nacional/municipal/NBS), o local de prestação e a
-- retenção de ISS padrão, além de um histórico (descrição) padrão que pode
-- ser sobrescrito por nota na hora de emitir.

create table servicos_padrao (
  id uuid primary key default gen_random_uuid(),
  prestador_id uuid not null references prestadores(id) on delete cascade,
  nome text not null,
  codigo_tributacao_nacional text not null,
  codigo_tributacao_municipal text,
  codigo_nbs text,
  codigo_municipio_prestacao text,
  retido_pelo_tomador boolean not null default false,
  historico_padrao text not null,
  created_at timestamptz not null default now()
);

alter table servicos_padrao enable row level security;

create policy "servicos_padrao_via_prestador" on servicos_padrao
  for all using (
    prestador_id in (select prestador_id from prestador_membros where user_id = auth.uid())
  ) with check (
    prestador_id in (select prestador_id from prestador_membros where user_id = auth.uid())
  );

grant select, insert, update, delete on table servicos_padrao to authenticated, service_role;
