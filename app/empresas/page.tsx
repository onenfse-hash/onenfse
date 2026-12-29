import { redirect } from "next/navigation";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";
import { EmpresasForm } from "./empresas-form";

export default async function EmpresasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { lista } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) redirect("/onboarding");

  return (
    <EmpresasForm
      empresas={lista.map((p) => ({ id: p.id, razaoSocial: p.razao_social, cnpj: p.cnpj }))}
    />
  );
}
