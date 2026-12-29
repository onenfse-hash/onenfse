import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ConfiguracoesForm } from "./configuracoes-form";

export default async function ConfiguracoesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: prestador } = await supabase
    .from("prestadores")
    .select(
      "inscricao_municipal, regime_tributario, aliquota_iss_padrao, percentual_total_tributos_sn, ambiente, reg_ap_trib_sn, plano_liberado",
    )
    .maybeSingle();

  if (!prestador) redirect("/onboarding");

  return (
    <ConfiguracoesForm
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
