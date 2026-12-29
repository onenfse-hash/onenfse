-- Trava o código no CNPJ pra quem ele foi vendido, em vez de "quem resgatar
-- primeiro leva". Nullable por compatibilidade - códigos já gerados antes
-- dessa migração (sem cnpj_alvo) continuam resgatáveis por qualquer CNPJ.
alter table codigos_acesso add column if not exists cnpj_alvo text;

comment on column codigos_acesso.cnpj_alvo is
  'CNPJ da empresa para quem esse código foi vendido - só essa empresa pode resgatar. Null = qualquer CNPJ (códigos antigos).';
