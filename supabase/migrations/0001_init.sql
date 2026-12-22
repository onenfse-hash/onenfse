-- Prestadores: tenant raiz, um por empresa emitente
create table prestadores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cnpj text not null unique,
  inscricao_municipal text not null,
  razao_social text not null,
  codigo_municipio text not null,
  regime_tributario text not null check (regime_tributario in ('simples_nacional', 'lucro_presumido', 'lucro_real', 'autonomo')),
  codigo_servico_padrao text,
  aliquota_iss_padrao numeric(6, 4),
  certificado_pfx_criptografado bytea,
  certificado_iv bytea,
  certificado_auth_tag bytea,
  certificado_valido_ate date,
  ambiente text not null default 'homologacao' check (ambiente in ('homologacao', 'producao')),
  created_at timestamptz not null default now()
);

create table tomadores (
  id uuid primary key default gen_random_uuid(),
  prestador_id uuid not null references prestadores(id) on delete cascade,
  documento text not null,
  nome text not null,
  email text,
  endereco jsonb,
  created_at timestamptz not null default now()
);

create table notas_fiscais (
  id uuid primary key default gen_random_uuid(),
  prestador_id uuid not null references prestadores(id) on delete cascade,
  tomador_id uuid not null references tomadores(id),
  numero_dps bigint not null,
  chave_acesso text unique,
  status text not null default 'rascunho' check (status in ('rascunho', 'enviando', 'autorizada', 'erro', 'cancelada')),
  valor_servico numeric(14, 2) not null,
  descricao_servico text not null,
  codigo_tributacao_nacional text not null,
  xml_dps text,
  xml_nfse text,
  link_danfse text,
  erro_mensagem text,
  created_at timestamptz not null default now(),
  unique (prestador_id, numero_dps)
);

create table eventos_nfse (
  id uuid primary key default gen_random_uuid(),
  nota_fiscal_id uuid not null references notas_fiscais(id) on delete cascade,
  tipo text not null,
  request_payload jsonb,
  response_payload jsonb,
  created_at timestamptz not null default now()
);

-- RLS: isolamento multi-tenant por dono do prestador
alter table prestadores enable row level security;
alter table tomadores enable row level security;
alter table notas_fiscais enable row level security;
alter table eventos_nfse enable row level security;

create policy "prestadores_own" on prestadores
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "tomadores_via_prestador" on tomadores
  for all using (
    prestador_id in (select id from prestadores where user_id = auth.uid())
  ) with check (
    prestador_id in (select id from prestadores where user_id = auth.uid())
  );

create policy "notas_fiscais_via_prestador" on notas_fiscais
  for all using (
    prestador_id in (select id from prestadores where user_id = auth.uid())
  ) with check (
    prestador_id in (select id from prestadores where user_id = auth.uid())
  );

create policy "eventos_via_nota" on eventos_nfse
  for all using (
    nota_fiscal_id in (
      select nf.id from notas_fiscais nf
      join prestadores p on p.id = nf.prestador_id
      where p.user_id = auth.uid()
    )
  );
