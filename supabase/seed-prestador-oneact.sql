-- Inserção manual do prestador CARVALHO E AUGUSTO SERVICOS EMPRESARIAIS LTDA
-- para o primeiro teste real em homologação (Produção Restrita). NÃO é uma
-- migration de schema - não renomeie para 0003_... nem rode em pipeline
-- automatizado. Cole direto no SQL Editor do Supabase.
--
-- Pré-requisito: o usuário já deve existir em auth.users (criado pelo
-- Dashboard: Authentication > Users > Add user, com "Auto Confirm User"
-- marcado). Se usou um e-mail diferente de andrevpc@gmail.com, troque abaixo.

insert into prestadores (
  user_id,
  cnpj,
  inscricao_municipal,
  razao_social,
  codigo_municipio,
  regime_tributario,
  ambiente
)
values (
  (select id from auth.users where email = 'andrevpc@gmail.com'),

  '56071476000178',
  '15780061',
  'CARVALHO E AUGUSTO SERVICOS EMPRESARIAIS LTDA',
  '3303507',
  'simples_nacional_me_epp',

  'homologacao'  -- Produção Restrita - não mude para 'producao' neste primeiro teste
)
returning id, cnpj, regime_tributario, ambiente;
