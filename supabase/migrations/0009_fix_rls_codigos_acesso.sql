-- Corrige bug real descoberto em teste: UPDATE no Postgres também exige que a
-- linha seja visível via alguma política de SELECT (ele precisa "ler" a linha
-- antes de atualizar), não só a política de UPDATE/"using". A migração 0008
-- só tinha a política de UPDATE - sem nenhuma de SELECT, nenhuma linha era
-- visível, então o resgate de código nunca funcionava (0 linhas afetadas,
-- sempre "código inválido").
--
-- Só libera SELECT de códigos ainda não resgatados (prestador_id is null) -
-- um código já usado continua invisível/não listável por outra conta.
create policy "codigos_acesso_select_nao_resgatados" on codigos_acesso
  for select
  using (prestador_id is null);
