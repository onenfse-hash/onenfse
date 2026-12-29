import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "./marketing-ui";

const RECURSOS = [
  {
    titulo: "Emissão em poucos cliques",
    descricao: "Escolha o tomador, o tipo de serviço e o valor. O resto o sistema monta pra você.",
  },
  {
    titulo: "Padrão Nacional, qualquer município",
    descricao: "Segue o leiaute da NFS-e Padrão Nacional, aceito pelas prefeituras já integradas ao projeto.",
  },
  {
    titulo: "DANFSe e histórico",
    descricao: "PDF da nota gerado na hora, com histórico completo e cancelamento quando precisar.",
  },
  {
    titulo: "Relatório pra conferência",
    descricao: "Exporte as notas emitidas por período em Excel/CSV pra bater com o relatório da prefeitura.",
  },
];

function MockupEmissao() {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60">
      <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">1. Tomador</p>
      <div className="mt-2 h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400">
        Nome ou CPF/CNPJ do tomador
      </div>

      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-indigo-600">2. Valor e serviço</p>
      <div className="mt-2 h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-400">
        Serviços de consultoria
      </div>
      <div className="mt-2 h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
        R$ 1.500,00
      </div>

      <div className="mt-4 rounded-lg bg-indigo-600 px-3 py-2.5 text-center text-sm font-semibold text-white">
        3. Emitir NFS-e
      </div>
    </div>
  );
}

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <MarketingHeader />

      <main className="flex-1">
        <section className="mx-auto flex max-w-6xl flex-col items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:flex-row lg:items-center">
          <div className="max-w-xl text-center lg:text-left">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Emita NFS-e Padrão Nacional em poucos cliques
            </h1>
            <p className="mt-5 text-lg text-slate-500">
              Cadastre sua empresa, envie o certificado digital e comece a emitir notas fiscais de serviço
              sem complicação. Histórico, DANFSe e relatórios inclusos.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link
                href="/signup"
                className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-500 hover:shadow-md sm:w-auto"
              >
                Criar conta grátis
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 sm:w-auto"
              >
                Já tem conta? Entrar
              </Link>
            </div>
            <p className="mt-4 text-sm text-slate-400">1 nota por mês grátis. Sem cartão de crédito.</p>
          </div>

          <div className="flex w-full justify-center lg:w-auto">
            <MockupEmissao />
          </div>
        </section>

        <section className="border-t border-slate-200 bg-slate-50">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900">
              Tudo que você precisa pra emitir NFS-e
            </h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {RECURSOS.map((r) => (
                <div key={r.titulo} className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h3 className="font-semibold text-slate-900">{r.titulo}</h3>
                  <p className="mt-2 text-sm text-slate-500">{r.descricao}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Pronto para emitir sua primeira nota?</h2>
          <p className="mt-3 text-slate-500">Leva menos de 5 minutos pra cadastrar sua empresa e enviar o certificado.</p>
          <Link
            href="/signup"
            className="mt-7 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-500 hover:shadow-md"
          >
            Criar conta grátis
          </Link>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
