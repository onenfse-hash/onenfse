"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Select, Textarea } from "@/app/ui";

const STATUS_LABEL: Record<string, string> = {
  rascunho: "Rascunho",
  enviando: "Enviando",
  autorizada: "Autorizada",
  erro: "Erro",
  cancelada: "Cancelada",
};

const STATUS_CLASSE: Record<string, string> = {
  rascunho: "bg-slate-100 text-slate-600",
  enviando: "bg-amber-100 text-amber-700",
  autorizada: "bg-emerald-100 text-emerald-700",
  erro: "bg-red-100 text-red-700",
  cancelada: "bg-slate-200 text-slate-500",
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
  const [reconciliando, setReconciliando] = useState(false);
  const [mensagemReconciliacao, setMensagemReconciliacao] = useState<string | null>(null);

  async function reconciliar() {
    setReconciliando(true);
    setMensagemReconciliacao(null);
    const res = await fetch(`/api/notas/${props.id}/reconciliar`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setReconciliando(false);
    if (!res.ok) {
      setMensagemReconciliacao(data.erro ?? "Falha ao verificar o status da nota.");
      return;
    }
    if (data.status === "autorizada") {
      router.refresh();
      return;
    }
    setMensagemReconciliacao(data.mensagem ?? "Ainda sem retorno da Sefin.");
  }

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
    <li className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium text-slate-900">
            #{props.numeroDps} · {props.tomadorNome ?? "—"}
          </p>
          <p className="text-sm text-slate-500">{props.descricaoServico}</p>
          <p className="text-xs text-slate-400">{formatarData(props.createdAt)}</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
            STATUS_CLASSE[props.status] ?? "bg-slate-100 text-slate-600"
          }`}
        >
          {STATUS_LABEL[props.status] ?? props.status}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-900">{formatarValor(props.valorServico)}</span>
        {props.chaveAcesso ? (
          <span className="break-all text-xs text-slate-400">{props.chaveAcesso}</span>
        ) : null}
      </div>

      {props.status === "autorizada" ? (
        <div className="mt-3 flex items-center gap-5">
          <a
            href={`/api/notas/${props.id}/danfse`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Ver DANFSe (PDF)
          </a>
          <button
            type="button"
            onClick={() => setMostrarForm((v) => !v)}
            className="text-sm font-medium text-red-600 hover:text-red-700"
          >
            {mostrarForm ? "Fechar" : "Cancelar nota"}
          </button>
        </div>
      ) : null}

      {props.status === "enviando" ? (
        <div className="mt-3 flex flex-col gap-1">
          <button
            type="button"
            onClick={reconciliar}
            disabled={reconciliando}
            className="self-start text-sm font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
          >
            {reconciliando ? "Verificando..." : "Verificar status na Sefin"}
          </button>
          {mensagemReconciliacao ? (
            <p className="text-xs text-slate-500">{mensagemReconciliacao}</p>
          ) : null}
        </div>
      ) : null}

      {mostrarForm ? (
        <div className="mt-3 flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
          <Select value={cMotivo} onChange={(e) => setCMotivo(e.target.value)} className="text-sm">
            {MOTIVOS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
          <Textarea
            value={xMotivo}
            onChange={(e) => setXMotivo(e.target.value)}
            placeholder="Descreva o motivo (mínimo 15 caracteres)"
            rows={2}
            className="text-sm"
          />
          {erro ? <p className="text-xs text-red-600">{erro}</p> : null}
          <Button
            type="button"
            variant="danger"
            onClick={cancelar}
            disabled={enviando}
            className="self-start px-3 py-1.5 text-sm"
          >
            {enviando ? "Cancelando..." : "Confirmar cancelamento"}
          </Button>
        </div>
      ) : null}

      {props.erroMensagem ? <p className="mt-2 text-xs text-red-600">{props.erroMensagem}</p> : null}
    </li>
  );
}
