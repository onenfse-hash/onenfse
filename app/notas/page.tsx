import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/app/logout-button";
import { createClient } from "@/lib/supabase/server";
import { NotaItem } from "./nota-item";

export default async function NotasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: prestador } = await supabase
    .from("prestadores")
    .select("id")
    .maybeSingle();
  if (!prestador) redirect("/onboarding");

  const { data: notas } = await supabase
    .from("notas_fiscais")
    .select(
      "id, numero_dps, status, valor_servico, descricao_servico, chave_acesso, erro_mensagem, created_at, tomadores(nome)",
    )
    .eq("prestador_id", prestador.id)
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Notas emitidas</h1>
        <div className="flex items-center gap-3">
          <Link href="/emitir" className="text-sm text-blue-600">
            + Nova emissão
          </Link>
          <Link href="/configuracoes" className="text-sm text-blue-600">
            Configurações
          </Link>
          <LogoutButton />
        </div>
      </div>

      <form
        method="get"
        action="/api/notas/exportar"
        className="flex flex-wrap items-end gap-2 rounded border border-neutral-200 p-3"
      >
        <div className="flex flex-col gap-1">
          <label className="text-xs text-neutral-500" htmlFor="inicio">
            De
          </label>
          <input
            type="date"
            id="inicio"
            name="inicio"
            className="rounded border border-neutral-300 px-2 py-1 text-sm"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-neutral-500" htmlFor="fim">
            Até
          </label>
          <input
            type="date"
            id="fim"
            name="fim"
            className="rounded border border-neutral-300 px-2 py-1 text-sm"
          />
        </div>
        <button type="submit" className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white">
          Exportar (Excel/CSV)
        </button>
      </form>

      {!notas || notas.length === 0 ? (
        <p className="text-sm text-neutral-500">Nenhuma nota emitida ainda.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {notas.map((nota) => {
            const tomadorNome = Array.isArray(nota.tomadores)
              ? (nota.tomadores[0] as { nome?: string } | undefined)?.nome
              : (nota.tomadores as { nome?: string } | null)?.nome;
            return (
              <NotaItem
                key={nota.id}
                id={nota.id}
                numeroDps={nota.numero_dps}
                status={nota.status}
                valorServico={nota.valor_servico}
                descricaoServico={nota.descricao_servico}
                chaveAcesso={nota.chave_acesso}
                erroMensagem={nota.erro_mensagem}
                createdAt={nota.created_at}
                tomadorNome={tomadorNome}
              />
            );
          })}
        </ul>
      )}
    </main>
  );
}
