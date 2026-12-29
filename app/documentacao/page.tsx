import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "../marketing-ui";

const PASSOS = [
  {
    numero: 1,
    titulo: "Crie sua conta",
    corpo: (
      <>
        <p>
          Clique em <strong>Criar conta grátis</strong>, informe e-mail e senha. Se o seu e-mail precisar de
          confirmação, você recebe um link antes de poder entrar.
        </p>
      </>
    ),
  },
  {
    numero: 2,
    titulo: "Cadastre a empresa e o certificado digital",
    corpo: (
      <>
        <p>No primeiro acesso você informa:</p>
        <ul className="mt-2 list-disc pl-5 text-sm text-slate-600">
          <li>CNPJ, razão social, código IBGE do município e regime tributário.</li>
          <li>O arquivo do certificado digital A1 (.pfx ou .p12) e a senha dele.</li>
        </ul>
        <p className="mt-2">
          A senha do certificado não fica salva — ela é usada só nesse momento, pra extrair a chave e o
          certificado, que ficam armazenados de forma criptografada.
        </p>
        <p className="mt-2">
          Uma empresa pode ter até 2 contas vinculadas (ex: você e seu contador) e uma mesma conta pode
          gerenciar várias empresas (útil pra quem atende mais de um CNPJ).
        </p>
      </>
    ),
  },
  {
    numero: 3,
    titulo: "Configure os tipos de serviço",
    corpo: (
      <>
        <p>
          Em <strong>Configurações → Tipos de serviço</strong>, cadastre cada serviço que você presta com o
          código de tributação nacional, código de tributação municipal, NBS, local de prestação e se há
          retenção de ISS. Você pode editar isso quando quiser.
        </p>
        <p className="mt-2">
          Isso evita ter que preencher esses códigos toda vez que for emitir — na hora da nota você só
          escolhe o tipo de serviço já cadastrado.
        </p>
      </>
    ),
  },
  {
    numero: 4,
    titulo: "Emita a NFS-e",
    corpo: (
      <>
        <p>
          Em <strong>Emitir NFS-e</strong>: escolha ou cadastre o tomador, escolha o tipo de serviço, informe
          o valor e confirme. A nota é enviada direto pra Sefin Nacional.
        </p>
      </>
    ),
  },
  {
    numero: 5,
    titulo: "Acompanhe, baixe o DANFSe e cancele se precisar",
    corpo: (
      <>
        <p>
          Em <strong>Ver notas</strong> fica o histórico completo: status, DANFSe em PDF e opção de
          cancelamento (dentro do prazo e condições permitidos pela prefeitura).
        </p>
      </>
    ),
  },
  {
    numero: 6,
    titulo: "Gere o relatório para conferência",
    corpo: (
      <>
        <p>
          Ainda em <strong>Ver notas</strong>, escolha um período (de/até) e clique em{" "}
          <strong>Exportar (Excel/CSV)</strong>. O arquivo sai pronto pra bater com o relatório oficial do
          portal da sua prefeitura.
        </p>
      </>
    ),
  },
];

export default function DocumentacaoPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <MarketingHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Documentação</h1>
          <p className="mt-3 text-slate-500">
            Passo a passo pra configurar sua empresa e emitir NFS-e.
          </p>

          <div className="mt-12 flex flex-col gap-10">
            {PASSOS.map((p) => (
              <div key={p.numero} className="flex gap-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                  {p.numero}
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900">{p.titulo}</h2>
                  <div className="mt-2 text-sm leading-relaxed text-slate-600">{p.corpo}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-14 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="font-semibold text-slate-900">Pronto pra começar?</p>
            <Link
              href="/signup"
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-500 hover:shadow-md"
            >
              Criar conta grátis
            </Link>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
