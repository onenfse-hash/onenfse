-- Ajustes vindos da escrita do cliente Sefin e da rota de emissão:
--
-- 1) regime_tributario precisa distinguir MEI de ME/EPP dentro do Simples
--    Nacional (lib/nfse/regras-fiscais.ts exige isso para montar opSimpNac
--    corretamente) - a constraint de 0001 só tinha "simples_nacional".
--
-- 2) numero_dps precisa de um contador atômico por prestador, para duas
--    emissões simultâneas não colidirem (risco já levantado pelo Diego na
--    Fase 1).
--
-- 3) O certificado deve ser guardado como PEM (chave+certificado já extraídos
--    do .pfx) em vez do .pfx bruto, para a senha do certificado ser pedida
--    uma única vez no upload - não a cada emissão.

alter table prestadores drop constraint if exists prestadores_regime_tributario_check;
alter table prestadores add constraint prestadores_regime_tributario_check
  check (regime_tributario in (
    'simples_nacional_mei',
    'simples_nacional_me_epp',
    'lucro_presumido',
    'lucro_real',
    'autonomo'
  ));

alter table prestadores add column if not exists proximo_numero_dps bigint not null default 1;

alter table prestadores rename column certificado_pfx_criptografado to certificado_pem_criptografado;

comment on column prestadores.certificado_pem_criptografado is
  'JSON {keyPem, certPem} extraído do .pfx no upload, criptografado em AES-256-GCM (lib/crypto/certificado.ts). A senha do .pfx NÃO é armazenada e só é usada uma vez, no upload.';

-- SECURITY INVOKER (default): roda com o papel de quem chama, então a RLS de
-- "prestadores_own" já garante que só o dono incrementa o próprio contador.
create or replace function obter_proximo_numero_dps(p_prestador_id uuid)
returns bigint
language plpgsql
as $$
declare
  v_numero bigint;
begin
  update prestadores
    set proximo_numero_dps = proximo_numero_dps + 1
    where id = p_prestador_id
    returning proximo_numero_dps - 1 into v_numero;

  if v_numero is null then
    raise exception 'Prestador % não encontrado ou sem permissão.', p_prestador_id;
  end if;

  return v_numero;
end;
$$;
