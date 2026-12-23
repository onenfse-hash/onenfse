import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: prestador } = await supabase
    .from("prestadores")
    .select("id, cnpj, razao_social, certificado_pem_criptografado")
    .eq("user_id", user.id)
    .maybeSingle();

  if (prestador?.certificado_pem_criptografado) {
    redirect("/emitir");
  }

  return (
    <OnboardingForm
      prestadorExistente={
        prestador ? { id: prestador.id, cnpj: prestador.cnpj, razaoSocial: prestador.razao_social } : null
      }
    />
  );
}
