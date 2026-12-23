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
    .eq("user_id", user.id)
    .maybeSingle();

  if (!prestador || !prestador.certificado_pem_criptografado) {
    redirect("/onboarding");
  }

  const { data: tomadores } = await supabase
    .from("tomadores")
    .select("id, nome, documento")
    .eq("prestador_id", prestador.id)
    .order("nome");

  return (
    <EmitirForm tomadores={tomadores ?? []} codigoServicoPadrao={prestador.codigo_servico_padrao} />
  );
}
