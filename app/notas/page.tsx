import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const STATUS_LABEL: Record<string, string> = {
  rascunho: "Rascunho",
  enviando: "Enviando",
  autorizada: "Autorizada",
  erro: "Erro",
  cancelada: "Cancelada",
};

const STATUS_CLASSE: Record<string, string> = {
  rascunho: "bg-neutral-100 text-neutral-600",
  enviando: "bg-amber-100 text-amber-700",
  autorizada: "bg-green-100 text-green-700",
  erro: "bg-red-100 text-red-700",
  cancelada: "bg-neutral-200 text-neutral-500",
};

function formatarValor(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarData(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export default async function NotasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: prestador } = await supabase
    .from("prestadores")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!prestador) redirect("/onboarding");

  const { data: notas } = await supabase
    .from("notas_fiscais")
    .select("id, numero_dps, status, valor_servico, descricao_servico, chave_acesso, erro_mensagem, created_at, tomadores(nome)")
    .eq("prestador_id", prestador.id)
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Notas emitidas</h1>
        <Link href="/emitir" className="text-sm text-blue-600">
          + Nova emissão
        </Link>
      </div>

      {!notas || notas.length === 0 ? (
        <p className="text-sm text-neutral-500">Nenhuma nota emitida ainda.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {notas.map((nota) => {
            const tomadorNome = Array.isArray(nota.tomadores)
              ? (nota.tomadores[0] as { nome?: string } | undefined)?.nome
              : (nota.tomadores as { nome?: string } | null)?.nome;
            return (
              <li key={nota.id} className="rounded border border-neutral-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      #{nota.numero_dps} · {tomadorNome ?? "—"}
                    </p>
                    <p className="text-sm text-neutral-500">{nota.descricao_servico}</p>
                    <p className="text-xs text-neutral-400">{formatarData(nota.created_at)}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${
                      STATUS_CLASSE[nota.status] ?? "bg-neutral-100 text-neutral-600"
                    }`}
                  >
                    {STATUS_LABEL[nota.status] ?? nota.status}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="font-medium">{formatarValor(nota.valor_servico)}</span>
                  {nota.chave_acesso ? (
                    <span className="break-all text-xs text-neutral-400">{nota.chave_acesso}</span>
                  ) : null}
                </div>
                {nota.status === "autorizada" ? (
                  <a
                    href={`/api/notas/${nota.id}/danfse`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-sm text-blue-600"
                  >
                    Ver DANFSe (PDF)
                  </a>
                ) : null}
                {nota.erro_mensagem ? (
                  <p className="mt-1 text-xs text-red-600">{nota.erro_mensagem}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
