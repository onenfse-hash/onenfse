import { redirect } from "next/navigation";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ nova?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { nova } = await searchParams;
  if (nova === "1") {
    // Cadastro explícito de MAIS uma empresa (ex: contador com vários
    // clientes) - ignora empresas já existentes de propósito.
    return <OnboardingForm prestadorExistente={null} />;
  }

  const { lista } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) {
    return <OnboardingForm prestadorExistente={null} />;
  }
  const [primeiraEmpresa] = lista;
  if (lista.length > 1 || !primeiraEmpresa) {
    redirect("/empresas");
  }

  const { data: prestador } = await supabase
    .from("prestadores")
    .select("id, cnpj, razao_social, certificado_pem_criptografado")
    .eq("id", primeiraEmpresa.id)
    .single();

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
