-- Corrige "permission denied for table X": tabelas criadas via SQL Editor
-- nem sempre herdam os GRANTs padrão que o Supabase aplica automaticamente
-- via Table Editor/dashboard. RLS já protege o acesso por linha - estes
-- GRANTs apenas habilitam a operação no nível da tabela.

grant select, insert, update, delete on table prestadores to authenticated, service_role;
grant select, insert, update, delete on table tomadores to authenticated, service_role;
grant select, insert, update, delete on table notas_fiscais to authenticated, service_role;
grant select, insert, update, delete on table eventos_nfse to authenticated, service_role;

grant execute on function obter_proximo_numero_dps(uuid) to authenticated, service_role;
