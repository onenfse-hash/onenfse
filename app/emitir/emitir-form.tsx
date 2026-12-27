"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoutButton } from "@/app/logout-button";

interface Tomador {
  readonly id: string;
  readonly nome: string;
  readonly documento: string;
}

interface Props {
  readonly tomadores: readonly Tomador[];
  readonly codigoServicoPadrao: string | null;
}

export function EmitirForm({ tomadores, codigoServicoPadrao }: Props) {
  const [tomadorId, setTomadorId] = useState(tomadores[0]?.id ?? "");
  const [usarNovoTomador, setUsarNovoTomador] = useState(tomadores.length === 0);
  const [novoTomadorDoc, setNovoTomadorDoc] = useState("");
  const [novoTomadorNome, setNovoTomadorNome] = useState("");

  const [valor, setValor] = useState("");
  const [descricao, setDescricao] = useState("");

  const [estado, setEstado] = useState<"idle" | "enviando" | "sucesso" | "erro">("idle");
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [chaveAcesso, setChaveAcesso] = useState<string | null>(null);
  const [notaId, setNotaId] = useState<string | null>(null);

  async function emitir() {
    setEstado("enviando");
    setMensagem(null);

    const body: Record<string, unknown> = {
      descricaoServico: descricao,
      valorServico: Number(valor),
    };
    if (codigoServicoPadrao) body.codigoTributacaoNacional = codigoServicoPadrao;
    if (usarNovoTomador) {
      body.tomadorNovo = { documento: novoTomadorDoc, nome: novoTomadorNome };
    } else {
      body.tomadorId = tomadorId;
    }

    const res = await fetch("/api/nfse/emitir", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setEstado("erro");
      setMensagem(data.erro ?? "Falha ao emitir a NFS-e.");
      return;
    }

    setEstado("sucesso");
    setChaveAcesso(data.chaveAcesso);
    setNotaId(data.id);
  }

  if (estado === "sucesso") {
    return (
      <main
        key="sucesso"
        className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-4 text-center"
      >
        <h1 className="text-xl font-semibold">NFS-e emitida!</h1>
        <p className="break-all text-sm text-neutral-500">{chaveAcesso}</p>
        {notaId ? (
          <a
            href={`/api/notas/${notaId}/danfse`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-600"
          >
            Ver DANFSe (PDF)
          </a>
        ) : null}
        <button
          onClick={() => {
            setEstado("idle");
            setValor("");
            setDescricao("");
            setMensagem(null);
            setChaveAcesso(null);
            setNotaId(null);
          }}
          className="rounded bg-neutral-900 px-4 py-2 text-white"
        >
          Emitir outra
        </button>
      </main>
    );
  }

  const podeEmitir =
    valor.length > 0 &&
    descricao.length > 0 &&
    (usarNovoTomador ? novoTomadorDoc.length > 0 && novoTomadorNome.length > 0 : tomadorId.length > 0);

  return (
    <main
      key="form"
      className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-4 py-8"
    >
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Emitir NFS-e</h1>
        <div className="flex items-center gap-3">
          <Link href="/notas" className="text-sm text-blue-600">
            Ver notas
          </Link>
          <Link href="/configuracoes" className="text-sm text-blue-600">
            Configurações
          </Link>
          <LogoutButton />
        </div>
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-neutral-500">1. Tomador</h2>
        {tomadores.length > 0 && !usarNovoTomador ? (
          <select
            value={tomadorId}
            onChange={(e) => setTomadorId(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          >
            {tomadores.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        ) : null}
        {tomadores.length > 0 ? (
          <button
            type="button"
            onClick={() => setUsarNovoTomador((v) => !v)}
            className="text-left text-sm text-blue-600"
          >
            {usarNovoTomador ? "Usar tomador existente" : "+ Novo tomador"}
          </button>
        ) : null}
        {usarNovoTomador ? (
          <>
            <input
              placeholder="CPF/CNPJ do tomador"
              value={novoTomadorDoc}
              onChange={(e) => setNovoTomadorDoc(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            />
            <input
              placeholder="Nome do tomador"
              value={novoTomadorNome}
              onChange={(e) => setNovoTomadorNome(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            />
          </>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-neutral-500">2. Valor e serviço</h2>
        <input
          type="number"
          step="0.01"
          placeholder="Valor (R$)"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          className="rounded border border-neutral-300 px-3 py-2"
        />
        <input
          placeholder="Descrição do serviço"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          className="rounded border border-neutral-300 px-3 py-2"
        />
      </section>

      {mensagem ? <p className="text-sm text-red-600">{mensagem}</p> : null}

      <button
        onClick={emitir}
        disabled={estado === "enviando" || !podeEmitir}
        className="rounded bg-neutral-900 px-4 py-3 text-lg font-medium text-white disabled:opacity-50"
      >
        {estado === "enviando" ? "Emitindo..." : "3. Emitir NFS-e"}
      </button>
    </main>
  );
}
