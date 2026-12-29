import { redirect } from "next/navigation";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";
import { LandingPage } from "./landing-page";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return <LandingPage />;

  const { lista, atual } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) redirect("/onboarding");
  if (!atual) redirect("/empresas");

  const { data: prestador } = await supabase
    .from("prestadores")
    .select("certificado_pem_criptografado")
    .eq("id", atual.id)
    .single();

  if (!prestador?.certificado_pem_criptografado) {
    redirect("/onboarding");
  }

  redirect("/emitir");
}
