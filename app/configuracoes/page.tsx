import { redirect } from "next/navigation";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";
import { ConfiguracoesForm } from "./configuracoes-form";

export default async function ConfiguracoesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { lista, atual } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) redirect("/onboarding");
  if (!atual) redirect("/empresas");

  const { data: prestador } = await supabase
    .from("prestadores")
    .select(
      "inscricao_municipal, regime_tributario, aliquota_iss_padrao, percentual_total_tributos_sn, ambiente, reg_ap_trib_sn, plano_liberado",
    )
    .eq("id", atual.id)
    .single();

  if (!prestador) redirect("/onboarding");

  return (
    <ConfiguracoesForm
      nomeEmpresa={atual.razao_social}
      mostrarTrocarEmpresa={lista.length > 1}
      inscricaoMunicipal={prestador.inscricao_municipal ?? ""}
      regimeTributario={prestador.regime_tributario}
      aliquotaIssPadrao={prestador.aliquota_iss_padrao?.toString() ?? ""}
      percentualTotalTributosSN={prestador.percentual_total_tributos_sn?.toString() ?? ""}
      ambiente={prestador.ambiente}
      regApTribSN={prestador.reg_ap_trib_sn}
      planoLiberado={prestador.plano_liberado}
    />
  );
}
