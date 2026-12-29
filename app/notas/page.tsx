import { redirect } from "next/navigation";
import { LogoutButton } from "@/app/logout-button";
import { Card, EmpresaAtualBar, NavLink, PageHeader, PageShell } from "@/app/ui";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";
import { NotaItem } from "./nota-item";

export default async function NotasPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { lista, atual } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) redirect("/onboarding");
  if (!atual) redirect("/empresas");
  const prestador = { id: atual.id };

  const { data: notas } = await supabase
    .from("notas_fiscais")
    .select(
      "id, numero_dps, status, valor_servico, descricao_servico, chave_acesso, erro_mensagem, created_at, tomadores(nome)",
    )
    .eq("prestador_id", prestador.id)
    .order("created_at", { ascending: false });

  return (
    <PageShell wide>
      <Card>
        <PageHeader
          title="Notas emitidas"
          nav={
            <>
              <NavLink href="/emitir">+ Nova emissão</NavLink>
              <NavLink href="/configuracoes">Configurações</NavLink>
              <LogoutButton />
            </>
          }
        />
        <EmpresaAtualBar nome={atual.razao_social} mostrarTrocar={lista.length > 1} />

        <form
          method="get"
          action="/api/notas/exportar"
          className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500" htmlFor="inicio">
              De
            </label>
            <input
              type="date"
              id="inicio"
              name="inicio"
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500" htmlFor="fim">
              Até
            </label>
            <input
              type="date"
              id="fim"
              name="fim"
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Exportar (Excel/CSV)
          </button>
        </form>

        {!notas || notas.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhuma nota emitida ainda.</p>
        ) : (
          <ul className="flex flex-col gap-3">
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
      </Card>
    </PageShell>
  );
}
