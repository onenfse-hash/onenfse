"use client";

import { useState } from "react";
import { LogoutButton } from "@/app/logout-button";
import { Alert, Button, Card, EmpresaAtualBar, Field, Input, NavLink, PageHeader, PageShell, Select } from "@/app/ui";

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
  readonly nomeEmpresa: string;
  readonly mostrarTrocarEmpresa: boolean;
}

export function EmitirForm({ tomadores, servicos, nomeEmpresa, mostrarTrocarEmpresa }: Props) {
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
      <PageShell>
        <Card>
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
                <path
                  d="M5 13l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">NFS-e emitida!</h1>
            <p className="break-all text-sm text-slate-500">{chaveAcesso}</p>
            {notaId ? (
              <a
                href={`/api/notas/${notaId}/danfse`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                Ver DANFSe (PDF)
              </a>
            ) : null}
            <Button
              onClick={() => {
                setEstado("idle");
                setValor("");
                setDescricao("");
                setMensagem(null);
                setChaveAcesso(null);
                setNotaId(null);
              }}
              className="w-full"
            >
              Emitir outra
            </Button>
            <div className="flex items-center gap-4">
              <NavLink href="/notas">Ver notas</NavLink>
              <LogoutButton />
            </div>
          </div>
        </Card>
      </PageShell>
    );
  }

  const podeEmitir =
    servicos.length > 0 &&
    valor.length > 0 &&
    descricao.length > 0 &&
    (usarNovoTomador ? novoTomadorDoc.length > 0 && novoTomadorNome.length > 0 : tomadorId.length > 0);

  return (
    <PageShell>
      <Card>
        <PageHeader
          title="Emitir NFS-e"
          nav={
            <>
              <NavLink href="/notas">Ver notas</NavLink>
              <NavLink href="/configuracoes">Configurações</NavLink>
              <LogoutButton />
            </>
          }
        />
        <EmpresaAtualBar nome={nomeEmpresa} mostrarTrocar={mostrarTrocarEmpresa} />

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              1. Tomador
            </h2>
            {tomadores.length > 0 && !usarNovoTomador ? (
              <Select value={tomadorId} onChange={(e) => setTomadorId(e.target.value)}>
                {tomadores.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </Select>
            ) : null}
            {tomadores.length > 0 ? (
              <button
                type="button"
                onClick={() => setUsarNovoTomador((v) => !v)}
                className="self-start text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                {usarNovoTomador ? "Usar tomador existente" : "+ Novo tomador"}
              </button>
            ) : null}
            {usarNovoTomador ? (
              <div className="flex flex-col gap-3">
                <Input
                  placeholder="CPF/CNPJ do tomador"
                  value={novoTomadorDoc}
                  onChange={(e) => setNovoTomadorDoc(e.target.value)}
                />
                <Input
                  placeholder="Nome do tomador"
                  value={novoTomadorNome}
                  onChange={(e) => setNovoTomadorNome(e.target.value)}
                />
              </div>
            ) : null}
          </section>

          <section className="flex flex-col gap-3 border-t border-slate-100 pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              2. Valor e serviço
            </h2>
            {servicos.length > 0 ? (
              <>
                <Select value={servicoId} onChange={(e) => selecionarServico(e.target.value)}>
                  {servicos.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}
                    </option>
                  ))}
                </Select>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Valor (R$)"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                />
                <Input
                  placeholder="Descrição do serviço (histórico - pode editar para esta nota)"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                />
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Nenhum tipo de serviço cadastrado ainda.{" "}
                <NavLink href="/configuracoes/servicos">Cadastre um antes de emitir →</NavLink>
              </p>
            )}
          </section>

          {mensagem ? <Alert tone="error">{mensagem}</Alert> : null}

          {servicos.length > 0 ? (
            <Button onClick={emitir} disabled={estado === "enviando" || !podeEmitir} className="w-full py-3 text-base">
              {estado === "enviando" ? "Emitindo..." : "3. Emitir NFS-e"}
            </Button>
          ) : null}
        </div>
      </Card>
    </PageShell>
  );
}
