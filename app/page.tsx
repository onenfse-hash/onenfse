import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: prestador } = await supabase
    .from("prestadores")
    .select("id, certificado_pem_criptografado")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!prestador || !prestador.certificado_pem_criptografado) {
    redirect("/onboarding");
  }

  redirect("/emitir");
}
