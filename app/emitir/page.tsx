import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EmitirForm } from "./emitir-form";

export default async function EmitirPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: prestador } = await supabase
    .from("prestadores")
    .select("id, certificado_pem_criptografado, codigo_servico_padrao")
    .maybeSingle();

  if (!prestador || !prestador.certificado_pem_criptografado) {
    redirect("/onboarding");
  }

  const { data: tomadores } = await supabase
    .from("tomadores")
    .select("id, nome, documento")
    .eq("prestador_id", prestador.id)
    .order("nome");

  const { data: servicos } = await supabase
    .from("servicos_padrao")
    .select("*")
    .eq("prestador_id", prestador.id)
    .order("nome");

  return (
    <EmitirForm
      tomadores={tomadores ?? []}
      codigoServicoPadrao={prestador.codigo_servico_padrao}
      servicos={(servicos ?? []).map((s) => ({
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
