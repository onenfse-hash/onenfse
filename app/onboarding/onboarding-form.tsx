"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const REGIMES = [
  { value: "simples_nacional_mei", label: "Simples Nacional — MEI" },
  { value: "simples_nacional_me_epp", label: "Simples Nacional — ME/EPP" },
  { value: "lucro_presumido", label: "Lucro Presumido" },
  { value: "lucro_real", label: "Lucro Real" },
  { value: "autonomo", label: "Autônomo / Sociedade Profissional" },
];

interface PrestadorExistente {
  readonly id: string;
  readonly cnpj: string;
  readonly razaoSocial: string;
}

interface Props {
  readonly prestadorExistente: PrestadorExistente | null;
}

export function OnboardingForm({ prestadorExistente }: Props) {
  const router = useRouter();
  const [etapa, setEtapa] = useState<"empresa" | "certificado">(
    prestadorExistente ? "certificado" : "empresa",
  );
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const [cnpj, setCnpj] = useState("");
  const [razaoSocial, setRazaoSocial] = useState("");
  const [codigoMunicipio, setCodigoMunicipio] = useState("");
  const [regimeTributario, setRegimeTributario] = useState("simples_nacional_me_epp");

  const [arquivo, setArquivo] = useState<File | null>(null);
  const [senhaCertificado, setSenhaCertificado] = useState("");

  async function cadastrarEmpresa(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const res = await fetch("/api/prestadores", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        cnpj,
        razaoSocial,
        codigoMunicipio,
        regimeTributario,
      }),
    });
    setCarregando(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setErro(data.erro ?? "Falha ao cadastrar a empresa.");
      return;
    }
    setEtapa("certificado");
  }

  async function enviarCertificado(e: FormEvent) {
    e.preventDefault();
    if (!arquivo) {
      setErro("Selecione o arquivo do certificado (.pfx ou .p12).");
      return;
    }
    setErro(null);
    setCarregando(true);
    const formData = new FormData();
    formData.append("arquivo", arquivo);
    formData.append("senha", senhaCertificado);
    const res = await fetch("/api/certificado/upload", { method: "POST", body: formData });
    setCarregando(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setErro(data.erro ?? "Falha ao enviar o certificado.");
      return;
    }
    router.push("/emitir");
    router.refresh();
  }

  if (etapa === "empresa") {
    return (
      <main
        key="empresa"
        className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 py-8"
      >
        <h1 className="text-xl font-semibold">Cadastro da empresa</h1>
        <p className="text-sm text-neutral-500">
          Feito uma única vez. Outros dados (inscrição municipal, código de serviço, alíquota) ficam
          em Configurações e podem ser preenchidos depois.
        </p>
        <form onSubmit={cadastrarEmpresa} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <input
              required
              placeholder="CNPJ"
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            />
            <span className="text-xs text-neutral-400">14 dígitos numéricos, sem pontuação (ex: 12345678000190)</span>
          </div>
          <input
            required
            placeholder="Razão social"
            value={razaoSocial}
            onChange={(e) => setRazaoSocial(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          />
          <div className="flex flex-col gap-1">
            <input
              required
              placeholder="Código IBGE do município"
              value={codigoMunicipio}
              onChange={(e) => setCodigoMunicipio(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            />
            <span className="text-xs text-neutral-400">7 dígitos numéricos (ex: 3550308 para São Paulo)</span>
          </div>
          <select
            value={regimeTributario}
            onChange={(e) => setRegimeTributario(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          >
            {REGIMES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          {erro && <p className="text-sm text-red-600">{erro}</p>}
          <button
            type="submit"
            disabled={carregando}
            className="rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-50"
          >
            {carregando ? "Salvando..." : "Continuar"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main
      key="certificado"
      className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 py-8"
    >
      <h1 className="text-xl font-semibold">Certificado digital A1</h1>
      <p className="text-sm text-neutral-500">
        Enviado uma única vez. A senha não é armazenada — só é usada agora, para extrair a chave e
        o certificado.
      </p>
      <form onSubmit={enviarCertificado} className="flex flex-col gap-3">
        <input
          type="file"
          accept=".pfx,.p12"
          required
          onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
        />
        <input
          type="password"
          placeholder="Senha do certificado"
          value={senhaCertificado}
          onChange={(e) => setSenhaCertificado(e.target.value)}
          required
          className="rounded border border-neutral-300 px-3 py-2"
        />
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <button
          type="submit"
          disabled={carregando}
          className="rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {carregando ? "Enviando..." : "Enviar certificado"}
        </button>
      </form>
    </main>
  );
}
