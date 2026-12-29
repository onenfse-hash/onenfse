"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoutButton } from "@/app/logout-button";
import { Alert, Card, NavLink, PageHeader, PageShell } from "@/app/ui";

interface Empresa {
  readonly id: string;
  readonly razaoSocial: string;
  readonly cnpj: string;
}

interface Props {
  readonly empresas: readonly Empresa[];
}

function formatarCnpj(cnpj: string): string {
  if (cnpj.length !== 14) return cnpj;
  return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
}

export function EmpresasForm({ empresas }: Props) {
  const router = useRouter();
  const [entrandoId, setEntrandoId] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function entrar(prestadorId: string) {
    setErro(null);
    setEntrandoId(prestadorId);
    const res = await fetch("/api/prestador-atual", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prestadorId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setEntrandoId(null);
      setErro(data.erro ?? "Falha ao selecionar a empresa.");
      return;
    }
    router.push("/emitir");
    router.refresh();
  }

  return (
    <PageShell>
      <Card>
        <PageHeader title="Suas empresas" nav={<LogoutButton />} />
        <p className="mb-6 text-sm text-slate-500">
          Escolha com qual empresa quer trabalhar agora. Dá pra trocar a qualquer momento.
        </p>

        <ul className="flex flex-col gap-2">
          {empresas.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => entrar(e.id)}
                disabled={entrandoId !== null}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-indigo-300 hover:bg-indigo-50/50 disabled:opacity-50"
              >
                <div>
                  <p className="font-medium text-slate-900">{e.razaoSocial}</p>
                  <p className="text-sm text-slate-500">{formatarCnpj(e.cnpj)}</p>
                </div>
                <span className="text-sm font-medium text-indigo-600">
                  {entrandoId === e.id ? "Entrando..." : "Entrar →"}
                </span>
              </button>
            </li>
          ))}
        </ul>

        {erro && (
          <div className="mt-4">
            <Alert tone="error">{erro}</Alert>
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4">
          <NavLink href="/onboarding?nova=1">+ Cadastrar outra empresa</NavLink>
        </div>
      </Card>
    </PageShell>
  );
}
