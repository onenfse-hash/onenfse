import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ServicosPadraoForm } from "./servicos-padrao-form";

export default async function ServicosPadraoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: prestador } = await supabase.from("prestadores").select("id").maybeSingle();
  if (!prestador) redirect("/onboarding");

  const { data: servicos } = await supabase
    .from("servicos_padrao")
    .select("*")
    .eq("prestador_id", prestador.id)
    .order("nome");

  return (
    <ServicosPadraoForm
      servicosIniciais={(servicos ?? []).map((s) => ({
        id: s.id,
        nome: s.nome,
        codigoTributacaoNacional: s.codigo_tributacao_nacional,
        codigoTributacaoMunicipal: s.codigo_tributacao_municipal,
        codigoNBS: s.codigo_nbs,
        codigoMunicipioPrestacao: s.codigo_municipio_prestacao,
        retidoPeloTomador: s.retido_pelo_tomador,
        historicoPadrao: s.historico_padrao,
      }))}
    />
  );
}
