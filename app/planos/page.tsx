import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "../marketing-ui";

const WHATSAPP_PLANO_ONE =
  "https://wa.me/5521978623069?text=" +
  encodeURIComponent("Olá! Quero contratar o Plano One (R$ 59,90/mês, ilimitado) do emissor de NFS-e.");
const WHATSAPP_CLIENTE_1ACT =
  "https://wa.me/5521978623069?text=" +
  encodeURIComponent("Olá! Já sou cliente da 1Act e quero liberar o acesso grátis ao emissor de NFS-e.");

function Plano({
  nome,
  preco,
  descricao,
  itens,
  cta,
  destaque = false,
}: {
  readonly nome: string;
  readonly preco: string;
  readonly descricao: string;
  readonly itens: readonly string[];
  readonly cta: { readonly texto: string; readonly href: string };
  readonly destaque?: boolean;
}) {
  return (
    <div
      className={`flex flex-col rounded-2xl border p-7 ${
        destaque ? "border-indigo-200 bg-indigo-50/40 shadow-lg shadow-indigo-100" : "border-slate-200 bg-white"
      }`}
    >
      <h3 className="text-lg font-bold text-slate-900">{nome}</h3>
      <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{preco}</p>
      <p className="mt-2 text-sm text-slate-500">{descricao}</p>

      <ul className="mt-6 flex flex-1 flex-col gap-2.5">
        {itens.map((item) => (
          <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
            <span className="mt-0.5 text-indigo-600">✓</span>
            {item}
          </li>
        ))}
      </ul>

      <Link
        href={cta.href}
        target={cta.href.startsWith("http") ? "_blank" : undefined}
        rel={cta.href.startsWith("http") ? "noopener noreferrer" : undefined}
        className={`mt-7 inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
          destaque
            ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200 hover:bg-indigo-500 hover:shadow-md"
            : "border border-slate-300 text-slate-700 hover:border-slate-400 hover:bg-slate-50"
        }`}
      >
        {cta.texto}
      </Link>
    </div>
  );
}

export default function PlanosPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <MarketingHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Planos</h1>
          <p className="mt-3 text-slate-500">Comece grátis. Mude de plano quando precisar emitir mais notas.</p>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Plano
              nome="Grátis"
              preco="R$ 0"
              descricao="Pra quem está começando ou emite poucas notas por mês."
              itens={["1 NFS-e grátis por mês", "Histórico e DANFSe", "Exportação de relatórios"]}
              cta={{ texto: "Criar conta grátis", href: "/signup" }}
            />
            <Plano
              nome="Plano One"
              preco="R$ 59,90/mês"
              descricao="Emissão ilimitada de NFS-e, sem contar notas."
              itens={["NFS-e ilimitada", "Histórico e DANFSe", "Exportação de relatórios", "Suporte direto com a 1Act"]}
              cta={{ texto: "Contratar pelo WhatsApp", href: WHATSAPP_PLANO_ONE }}
              destaque
            />
            <Plano
              nome="Cliente 1Act"
              preco="Grátis"
              descricao="Pra quem já é cliente de outro produto ou serviço da 1Act."
              itens={["NFS-e ilimitada", "Histórico e DANFSe", "Exportação de relatórios"]}
              cta={{ texto: "Falar com a 1Act", href: WHATSAPP_CLIENTE_1ACT }}
            />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
