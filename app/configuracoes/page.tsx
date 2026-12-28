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
      "inscricao_municipal, regime_tributario, codigo_servico_padrao, aliquota_iss_padrao, percentual_total_tributos_sn, ambiente",
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (!prestador) redirect("/onboarding");

  return (
    <ConfiguracoesForm
      inscricaoMunicipal={prestador.inscricao_municipal ?? ""}
      regimeTributario={prestador.regime_tributario}
      codigoServicoPadrao={prestador.codigo_servico_padrao ?? ""}
      aliquotaIssPadrao={prestador.aliquota_iss_padrao?.toString() ?? ""}
      percentualTotalTributosSN={prestador.percentual_total_tributos_sn?.toString() ?? ""}
      ambiente={prestador.ambiente}
    />
  );
}
