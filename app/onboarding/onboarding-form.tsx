"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Button, Card, Field, Input, PageShell, Select } from "@/app/ui";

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

function StepLabel({ passo }: { readonly passo: 1 | 2 }) {
  return (
    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-indigo-600">
      Passo {passo} de 2
    </p>
  );
}

export function OnboardingForm({ prestadorExistente }: Props) {
  const router = useRouter();
  const [etapa, setEtapa] = useState<"empresa" | "certificado">(
    prestadorExistente ? "certificado" : "empresa",
  );
  const [prestadorId, setPrestadorId] = useState(prestadorExistente?.id ?? "");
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
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErro(data.erro ?? "Falha ao cadastrar a empresa.");
      return;
    }
    setPrestadorId(data.id);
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
    if (prestadorId) formData.append("prestadorId", prestadorId);
    const res = await fetch("/api/certificado/upload", { method: "POST", body: formData });
    if (!res.ok) {
      setCarregando(false);
      const data = await res.json().catch(() => ({}));
      setErro(data.erro ?? "Falha ao enviar o certificado.");
      return;
    }

    // Marca essa empresa (recém-criada ou recém-entrada) como a atual - sem
    // isso, quem já tem outra(s) empresa(s) cairia numa tela de escolha logo
    // depois de acabar de cadastrar.
    if (prestadorId) {
      await fetch("/api/prestador-atual", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prestadorId }),
      });
    }

    setCarregando(false);
    router.push("/emitir");
    router.refresh();
  }

  if (etapa === "empresa") {
    return (
      <PageShell>
        <Card>
          <StepLabel passo={1} />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Cadastro da empresa</h1>
          <p className="mt-2 mb-6 text-sm text-slate-500">
            Feito uma única vez. Outros dados (inscrição municipal, código de serviço, alíquota)
            ficam em Configurações e podem ser preenchidos depois.
          </p>
          <form onSubmit={cadastrarEmpresa} className="flex flex-col gap-4">
            <Field hint="14 dígitos numéricos, sem pontuação (ex: 12345678000190)">
              <Input required placeholder="CNPJ" value={cnpj} onChange={(e) => setCnpj(e.target.value)} />
            </Field>
            <Field>
              <Input
                required
                placeholder="Razão social"
                value={razaoSocial}
                onChange={(e) => setRazaoSocial(e.target.value)}
              />
            </Field>
            <Field hint="7 dígitos numéricos (ex: 3550308 para São Paulo)">
              <Input
                required
                placeholder="Código IBGE do município"
                value={codigoMunicipio}
                onChange={(e) => setCodigoMunicipio(e.target.value)}
              />
            </Field>
            <Field>
              <Select value={regimeTributario} onChange={(e) => setRegimeTributario(e.target.value)}>
                {REGIMES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </Field>
            {erro && <Alert tone="error">{erro}</Alert>}
            <Button type="submit" disabled={carregando}>
              {carregando ? "Salvando..." : "Continuar"}
            </Button>
          </form>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Card>
        <StepLabel passo={2} />
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Certificado digital A1</h1>
        <p className="mt-2 mb-6 text-sm text-slate-500">
          Enviado uma única vez. A senha não é armazenada — só é usada agora, para extrair a chave e
          o certificado.
        </p>
        <form onSubmit={enviarCertificado} className="flex flex-col gap-4">
          <input
            type="file"
            accept=".pfx,.p12"
            required
            onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
            className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />
          <Field>
            <Input
              type="password"
              placeholder="Senha do certificado"
              value={senhaCertificado}
              onChange={(e) => setSenhaCertificado(e.target.value)}
              required
            />
          </Field>
          {erro && <Alert tone="error">{erro}</Alert>}
          <Button type="submit" disabled={carregando}>
            {carregando ? "Enviando..." : "Enviar certificado"}
          </Button>
        </form>
      </Card>
    </PageShell>
  );
}
