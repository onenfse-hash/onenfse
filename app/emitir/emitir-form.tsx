"use client";

import Link from "next/link";
import { useState } from "react";
import { LogoutButton } from "@/app/logout-button";

interface Tomador {
  readonly id: string;
  readonly nome: string;
  readonly documento: string;
}

interface ServicoPadrao {
  readonly id: string;
  readonly nome: string;
  readonly codigoTributacaoNacional: string;
  readonly codigoTributacaoMunicipal: string | null;
  readonly codigoNBS: string | null;
  readonly codigoMunicipioPrestacao: string | null;
  readonly retidoPeloTomador: boolean;
  readonly historicoPadrao: string;
}

interface Props {
  readonly tomadores: readonly Tomador[];
  readonly servicos: readonly ServicoPadrao[];
}

export function EmitirForm({ tomadores, servicos }: Props) {
  const [tomadorId, setTomadorId] = useState(tomadores[0]?.id ?? "");
  const [usarNovoTomador, setUsarNovoTomador] = useState(tomadores.length === 0);
  const [novoTomadorDoc, setNovoTomadorDoc] = useState("");
  const [novoTomadorNome, setNovoTomadorNome] = useState("");

  const [servicoId, setServicoId] = useState(servicos[0]?.id ?? "");
  const servico = servicos.find((s) => s.id === servicoId);

  const [valor, setValor] = useState("");
  const [descricao, setDescricao] = useState(servicos[0]?.historicoPadrao ?? "");

  function selecionarServico(id: string) {
    setServicoId(id);
    const s = servicos.find((x) => x.id === id);
    if (s) setDescricao(s.historicoPadrao);
  }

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
    if (servico) {
      body.codigoTributacaoNacional = servico.codigoTributacaoNacional;
      if (servico.codigoTributacaoMunicipal) body.codigoTributacaoMunicipal = servico.codigoTributacaoMunicipal;
      if (servico.codigoNBS) body.codigoNBS = servico.codigoNBS;
      if (servico.codigoMunicipioPrestacao) body.codigoMunicipioPrestacao = servico.codigoMunicipioPrestacao;
      body.issRetidoPeloTomador = servico.retidoPeloTomador;
    }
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
        <div className="flex items-center gap-3">
          <Link href="/notas" className="text-sm text-blue-600">
            Ver notas
          </Link>
          <LogoutButton />
        </div>
      </main>
    );
  }

  const podeEmitir =
    servicos.length > 0 &&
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
        {servicos.length > 0 ? (
          <>
            <select
              value={servicoId}
              onChange={(e) => selecionarServico(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            >
              {servicos.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              placeholder="Valor (R$)"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            />
            <input
              placeholder="Descrição do serviço (histórico - pode editar para esta nota)"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="rounded border border-neutral-300 px-3 py-2"
            />
          </>
        ) : (
          <p className="text-sm text-neutral-500">
            Nenhum tipo de serviço cadastrado ainda.{" "}
            <Link href="/configuracoes/servicos" className="text-blue-600">
              Cadastre um antes de emitir →
            </Link>
          </p>
        )}
      </section>

      {mensagem ? <p className="text-sm text-red-600">{mensagem}</p> : null}

      {servicos.length > 0 ? (
        <button
          onClick={emitir}
          disabled={estado === "enviando" || !podeEmitir}
          className="rounded bg-neutral-900 px-4 py-3 text-lg font-medium text-white disabled:opacity-50"
        >
          {estado === "enviando" ? "Emitindo..." : "3. Emitir NFS-e"}
        </button>
      ) : null}
    </main>
  );
}
