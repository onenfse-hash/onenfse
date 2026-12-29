-- Segundo bug real descoberto em teste: a migração 0009 só permitia SELECT de
-- códigos AINDA não resgatados (prestador_id is null). Mas o UPDATE do
-- resgate usa `.select()` para retornar a linha já atualizada (RETURNING) -
-- e o Postgres também aplica as políticas de SELECT à linha NOVA (depois do
-- update). Como a linha nova tem prestador_id preenchido (não é mais null),
-- nenhuma política de SELECT cobria esse caso, e o UPDATE inteiro falhava
-- com "new row violates row-level security policy" mesmo o WITH CHECK da
-- própria política de UPDATE estando correto.
create policy "codigos_acesso_select_proprios" on codigos_acesso
  for select
  using (
    prestador_id in (select prestador_id from prestador_membros where user_id = auth.uid())
  );
