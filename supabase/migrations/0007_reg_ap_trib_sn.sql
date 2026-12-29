-- regApTribSN era fixo no código ("1" - Federal e Municipal pelo SN) para
-- todo prestador optante do Simples Nacional. Isso só é correto se o
-- município do prestador tiver convênio com o Simples Nacional para
-- recolhimento do ISSQN via DAS unificado - informação real, por município,
-- que não dá para inventar aqui. Vira configurável por prestador em vez de
-- hardcoded; "1" como default preserva o comportamento atual (já usado em
-- produção real pela Carvalho e Augusto).

alter table prestadores add column if not exists reg_ap_trib_sn text not null default '1'
  check (reg_ap_trib_sn in ('1', '2', '3'));

comment on column prestadores.reg_ap_trib_sn is
  'TSRegimeApuracaoSimpNac (regApTribSN): 1 = federal e municipal pelo SN; 2 = federal pelo SN, ISSQN por fora; 3 = federal e municipal por fora do SN. Só usado para prestadores optantes do Simples Nacional; depende do município ter convênio com o SN para ISSQN.';
