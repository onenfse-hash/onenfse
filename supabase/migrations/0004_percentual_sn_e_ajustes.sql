-- Ajustes vindos do primeiro teste real em homologação (One Act):
--
-- 1) Inscrição Municipal passa a ser opcional de verdade no banco também -
--    descobrimos (E0120) que alguns municípios REJEITAM a DPS se vier
--    preenchida (sem complemento cadastral no CNC NFS-e nacional ainda).
--
-- 2) percentual_total_tributos_sn: percentual total de tributos da faixa
--    vigente do Simples Nacional (TotTrib/pTotTribSN), obrigatório pra
--    optantes (E0166/E0710). Varia mês a mês com a receita bruta acumulada -
--    fica como configuração do prestador, atualizável sem precisar perguntar
--    a cada emissão.

alter table prestadores alter column inscricao_municipal drop not null;

alter table prestadores add column if not exists percentual_total_tributos_sn numeric(6, 4);

comment on column prestadores.percentual_total_tributos_sn is
  'Percentual total de tributos da faixa vigente do Simples Nacional (DAS) - obrigatório para optantes, deve ser atualizado conforme a receita bruta acumulada dos últimos 12 meses evolui.';
