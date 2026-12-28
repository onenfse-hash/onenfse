"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LogoutButton } from "@/app/logout-button";

const REGIMES = [
  { value: "simples_nacional_mei", label: "Simples Nacional — MEI" },
  { value: "simples_nacional_me_epp", label: "Simples Nacional — ME/EPP" },
  { value: "lucro_presumido", label: "Lucro Presumido" },
  { value: "lucro_real", label: "Lucro Real" },
  { value: "autonomo", label: "Autônomo / Sociedade Profissional" },
];

interface Props {
  readonly inscricaoMunicipal: string;
  readonly regimeTributario: string;
  readonly codigoServicoPadrao: string;
  readonly aliquotaIssPadrao: string;
  readonly percentualTotalTributosSN: string;
  readonly ambiente: string;
}

export function ConfiguracoesForm(props: Props) {
  const [inscricaoMunicipal, setInscricaoMunicipal] = useState(props.inscricaoMunicipal);
  const [regimeTributario, setRegimeTributario] = useState(props.regimeTributario);
  const [codigoServicoPadrao, setCodigoServicoPadrao] = useState(props.codigoServicoPadrao);
  const [aliquotaIssPadrao, setAliquotaIssPadrao] = useState(props.aliquotaIssPadrao);
  const [percentualSN, setPercentualSN] = useState(props.percentualTotalTributosSN);
  const [ambiente, setAmbiente] = useState(props.ambiente);
  const [confirmaProducao, setConfirmaProducao] = useState(false);

  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [carregando, setCarregando] = useState(false);

  const isSimples = regimeTributario.startsWith("simples_nacional");
  const vaiLigarProducao = ambiente === "producao" && props.ambiente !== "producao";

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSalvo(false);
    setCarregando(true);
    const res = await fetch("/api/prestadores", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        inscricaoMunicipal: inscricaoMunicipal || undefined,
        regimeTributario,
        codigoServicoPadrao: codigoServicoPadrao || undefined,
        aliquotaIssPadrao: aliquotaIssPadrao ? Number(aliquotaIssPadrao) : undefined,
        percentualTotalTributosSN: percentualSN ? Number(percentualSN) : undefined,
        ambiente,
      }),
    });
    setCarregando(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setErro(data.erro ?? "Falha ao salvar as configurações.");
      return;
    }
    setSalvo(true);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Configurações</h1>
        <div className="flex items-center gap-3">
          <Link href="/emitir" className="text-sm text-blue-600">
            Voltar
          </Link>
          <LogoutButton />
        </div>
      </div>
      <p className="text-sm text-neutral-500">Esses dados podem ser alterados quando quiser.</p>

      <Link href="/configuracoes/servicos" className="text-sm text-blue-600">
        Configurar tipos de serviço (código de tributação, NBS, local de prestação, retenção de
        ISS) →
      </Link>

      <form onSubmit={salvar} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <input
            placeholder="Inscrição Municipal"
            value={inscricaoMunicipal}
            onChange={(e) => setInscricaoMunicipal(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          />
          <span className="text-xs text-neutral-400">
            Só preencha se o seu município exigir — formato varia por município
          </span>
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

        <div className="flex flex-col gap-1">
          <input
            placeholder="Código de serviço padrão"
            value={codigoServicoPadrao}
            onChange={(e) => setCodigoServicoPadrao(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          />
          <span className="text-xs text-neutral-400">
            Código de tributação nacional usado quando não informado na emissão (opcional)
          </span>
        </div>

        {isSimples ? (
          <div className="flex flex-col gap-1">
            <input
              placeholder="Percentual total de tributos do Simples Nacional"
              value={percentualSN}
              onChange={(e) => setPercentualSN(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            />
            <span className="text-xs text-neutral-400">
              Percentual (%), ex: 6 para 6% — vem da sua faixa no anexo do Simples Nacional
            </span>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <input
              placeholder="Alíquota de ISS padrão"
              value={aliquotaIssPadrao}
              onChange={(e) => setAliquotaIssPadrao(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            />
            <span className="text-xs text-neutral-400">Percentual (%), ex: 5 para 5%</span>
          </div>
        )}

        <div className="flex flex-col gap-2 rounded border border-amber-300 bg-amber-50 p-3">
          <label className="text-sm font-medium text-neutral-700">Ambiente de emissão</label>
          <select
            value={ambiente}
            onChange={(e) => {
              setAmbiente(e.target.value);
              setConfirmaProducao(false);
            }}
            className="rounded border border-neutral-300 px-3 py-2"
          >
            <option value="homologacao">Homologação (testes, sem validade fiscal)</option>
            <option value="producao">Produção (notas reais, com validade fiscal)</option>
          </select>
          {vaiLigarProducao ? (
            <label className="flex items-start gap-2 text-xs text-amber-800">
              <input
                type="checkbox"
                checked={confirmaProducao}
                onChange={(e) => setConfirmaProducao(e.target.checked)}
                className="mt-0.5"
              />
              Entendo que, em produção, as NFS-e emitidas são reais e têm validade fiscal e jurídica.
            </label>
          ) : (
            <span className="text-xs text-neutral-500">
              Em homologação, as notas emitidas são de teste e não têm validade fiscal.
            </span>
          )}
        </div>

        {erro && <p className="text-sm text-red-600">{erro}</p>}
        {salvo && <p className="text-sm text-green-600">Configurações salvas.</p>}

        <button
          type="submit"
          disabled={carregando || (vaiLigarProducao && !confirmaProducao)}
          className="rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-50"
        >
          {carregando ? "Salvando..." : "Salvar"}
        </button>
      </form>
    </main>
  );
}
