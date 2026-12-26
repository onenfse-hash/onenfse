"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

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

const MOTIVOS = [
  { value: "1", label: "Erro na emissão" },
  { value: "2", label: "Serviço não prestado" },
  { value: "9", label: "Outros" },
];

function formatarValor(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarData(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export interface NotaItemProps {
  readonly id: string;
  readonly numeroDps: number;
  readonly status: string;
  readonly valorServico: number;
  readonly descricaoServico: string;
  readonly chaveAcesso: string | null;
  readonly erroMensagem: string | null;
  readonly createdAt: string;
  readonly tomadorNome: string | undefined;
}

export function NotaItem(props: NotaItemProps) {
  const router = useRouter();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [cMotivo, setCMotivo] = useState("1");
  const [xMotivo, setXMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function cancelar() {
    if (xMotivo.trim().length < 15) {
      setErro("O motivo precisa ter pelo menos 15 caracteres.");
      return;
    }
    setEnviando(true);
    setErro(null);
    const res = await fetch(`/api/notas/${props.id}/cancelar`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cMotivo, xMotivo }),
    });
    const data = await res.json().catch(() => ({}));
    setEnviando(false);
    if (!res.ok) {
      setErro(data.erro ?? "Falha ao cancelar a nota.");
      return;
    }
    setMostrarForm(false);
    router.refresh();
  }

  return (
    <li className="rounded border border-neutral-200 p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">
            #{props.numeroDps} · {props.tomadorNome ?? "—"}
          </p>
          <p className="text-sm text-neutral-500">{props.descricaoServico}</p>
          <p className="text-xs text-neutral-400">{formatarData(props.createdAt)}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${
            STATUS_CLASSE[props.status] ?? "bg-neutral-100 text-neutral-600"
          }`}
        >
          {STATUS_LABEL[props.status] ?? props.status}
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="font-medium">{formatarValor(props.valorServico)}</span>
        {props.chaveAcesso ? (
          <span className="break-all text-xs text-neutral-400">{props.chaveAcesso}</span>
        ) : null}
      </div>

      {props.status === "autorizada" ? (
        <div className="mt-2 flex items-center gap-4">
          <a
            href={`/api/notas/${props.id}/danfse`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-600"
          >
            Ver DANFSe (PDF)
          </a>
          <button
            type="button"
            onClick={() => setMostrarForm((v) => !v)}
            className="text-sm text-red-600"
          >
            {mostrarForm ? "Fechar" : "Cancelar nota"}
          </button>
        </div>
      ) : null}

      {mostrarForm ? (
        <div className="mt-3 flex flex-col gap-2 rounded border border-red-200 bg-red-50 p-3">
          <select
            value={cMotivo}
            onChange={(e) => setCMotivo(e.target.value)}
            className="rounded border border-neutral-300 px-2 py-1 text-sm"
          >
            {MOTIVOS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <textarea
            value={xMotivo}
            onChange={(e) => setXMotivo(e.target.value)}
            placeholder="Descreva o motivo (mínimo 15 caracteres)"
            rows={2}
            className="rounded border border-neutral-300 px-2 py-1 text-sm"
          />
          {erro ? <p className="text-xs text-red-600">{erro}</p> : null}
          <button
            type="button"
            onClick={cancelar}
            disabled={enviando}
            className="self-start rounded bg-red-600 px-3 py-1.5 text-sm text-white disabled:opacity-50"
          >
            {enviando ? "Cancelando..." : "Confirmar cancelamento"}
          </button>
        </div>
      ) : null}

      {props.erroMensagem ? <p className="mt-1 text-xs text-red-600">{props.erroMensagem}</p> : null}
    </li>
  );
}
