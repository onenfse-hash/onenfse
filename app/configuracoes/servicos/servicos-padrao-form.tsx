"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LogoutButton } from "@/app/logout-button";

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
  readonly servicosIniciais: readonly ServicoPadrao[];
}

const CAMPOS_VAZIOS = {
  nome: "",
  codigoTributacaoNacional: "",
  codigoTributacaoMunicipal: "",
  codigoNBS: "",
  codigoMunicipioPrestacao: "",
  retidoPeloTomador: false,
  historicoPadrao: "",
};

export function ServicosPadraoForm({ servicosIniciais }: Props) {
  const [servicos, setServicos] = useState<readonly ServicoPadrao[]>(servicosIniciais);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const [nome, setNome] = useState(CAMPOS_VAZIOS.nome);
  const [codigoTributacaoNacional, setCodigoTributacaoNacional] = useState(
    CAMPOS_VAZIOS.codigoTributacaoNacional,
  );
  const [codigoTributacaoMunicipal, setCodigoTributacaoMunicipal] = useState(
    CAMPOS_VAZIOS.codigoTributacaoMunicipal,
  );
  const [codigoNBS, setCodigoNBS] = useState(CAMPOS_VAZIOS.codigoNBS);
  const [codigoMunicipioPrestacao, setCodigoMunicipioPrestacao] = useState(
    CAMPOS_VAZIOS.codigoMunicipioPrestacao,
  );
  const [retidoPeloTomador, setRetidoPeloTomador] = useState(CAMPOS_VAZIOS.retidoPeloTomador);
  const [historicoPadrao, setHistoricoPadrao] = useState(CAMPOS_VAZIOS.historicoPadrao);

  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  function limparFormulario() {
    setEditandoId(null);
    setNome(CAMPOS_VAZIOS.nome);
    setCodigoTributacaoNacional(CAMPOS_VAZIOS.codigoTributacaoNacional);
    setCodigoTributacaoMunicipal(CAMPOS_VAZIOS.codigoTributacaoMunicipal);
    setCodigoNBS(CAMPOS_VAZIOS.codigoNBS);
    setCodigoMunicipioPrestacao(CAMPOS_VAZIOS.codigoMunicipioPrestacao);
    setRetidoPeloTomador(CAMPOS_VAZIOS.retidoPeloTomador);
    setHistoricoPadrao(CAMPOS_VAZIOS.historicoPadrao);
  }

  function editar(s: ServicoPadrao) {
    setErro(null);
    setEditandoId(s.id);
    setNome(s.nome);
    setCodigoTributacaoNacional(s.codigoTributacaoNacional);
    setCodigoTributacaoMunicipal(s.codigoTributacaoMunicipal ?? "");
    setCodigoNBS(s.codigoNBS ?? "");
    setCodigoMunicipioPrestacao(s.codigoMunicipioPrestacao ?? "");
    setRetidoPeloTomador(s.retidoPeloTomador);
    setHistoricoPadrao(s.historicoPadrao);
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const corpo = {
      nome,
      codigoTributacaoNacional,
      codigoTributacaoMunicipal: codigoTributacaoMunicipal || undefined,
      codigoNBS: codigoNBS || undefined,
      codigoMunicipioPrestacao: codigoMunicipioPrestacao || undefined,
      retidoPeloTomador,
      historicoPadrao,
    };
    const res = await fetch(
      editandoId ? `/api/servicos-padrao/${editandoId}` : "/api/servicos-padrao",
      {
        method: editandoId ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(corpo),
      },
    );
    setCarregando(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErro(data.erro ?? "Falha ao salvar o tipo de serviço.");
      return;
    }
    const salvo: ServicoPadrao = {
      id: data.id,
      nome: data.nome,
      codigoTributacaoNacional: data.codigo_tributacao_nacional,
      codigoTributacaoMunicipal: data.codigo_tributacao_municipal,
      codigoNBS: data.codigo_nbs,
      codigoMunicipioPrestacao: data.codigo_municipio_prestacao,
      retidoPeloTomador: data.retido_pelo_tomador,
      historicoPadrao: data.historico_padrao,
    };
    setServicos((atual) =>
      editandoId ? atual.map((s) => (s.id === editandoId ? salvo : s)) : [...atual, salvo],
    );
    limparFormulario();
  }

  async function remover(id: string) {
    setErro(null);
    const res = await fetch(`/api/servicos-padrao/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setErro(data.erro ?? "Falha ao remover o tipo de serviço.");
      return;
    }
    setServicos((atual) => atual.filter((s) => s.id !== id));
    if (editandoId === id) limparFormulario();
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Tipos de serviço</h1>
        <div className="flex items-center gap-3">
          <Link href="/configuracoes" className="text-sm text-blue-600">
            Voltar
          </Link>
          <LogoutButton />
        </div>
      </div>
      <p className="text-sm text-neutral-500">
        Cada tipo empacota o código de tributação, local de prestação, retenção de ISS e um
        histórico (descrição) padrão. Na emissão, escolha um tipo e ainda pode editar a descrição
        para aquela nota específica.
      </p>

      {servicos.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {servicos.map((s) => (
            <li
              key={s.id}
              className="flex items-start justify-between gap-2 rounded border border-neutral-300 p-3"
            >
              <div className="flex flex-col gap-0.5 text-sm">
                <span className="font-medium">{s.nome}</span>
                <span className="text-neutral-500">
                  cTribNac {s.codigoTributacaoNacional}
                  {s.codigoTributacaoMunicipal ? ` · cTribMun ${s.codigoTributacaoMunicipal}` : ""}
                  {s.codigoNBS ? ` · NBS ${s.codigoNBS}` : ""}
                </span>
                <span className="text-neutral-500">
                  {s.codigoMunicipioPrestacao
                    ? `Prestado em ${s.codigoMunicipioPrestacao}`
                    : "Prestado no município da sede"}
                  {s.retidoPeloTomador ? " · ISS retido pelo tomador" : ""}
                </span>
                <span className="text-neutral-400">{s.historicoPadrao}</span>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <button type="button" onClick={() => editar(s)} className="text-sm text-blue-600">
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => remover(s.id)}
                  className="text-sm text-red-600"
                >
                  Remover
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-neutral-500">Nenhum tipo de serviço cadastrado ainda.</p>
      )}

      <form onSubmit={salvar} className="flex flex-col gap-3 border-t border-neutral-200 pt-4">
        <h2 className="text-sm font-medium text-neutral-500">
          {editandoId ? "Editar tipo de serviço" : "Novo tipo de serviço"}
        </h2>
        <input
          required
          placeholder="Nome (ex: Consultoria)"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className="rounded border border-neutral-300 px-3 py-2"
        />
        <div className="flex flex-col gap-1">
          <input
            required
            placeholder="Código de tributação nacional"
            value={codigoTributacaoNacional}
            onChange={(e) => setCodigoTributacaoNacional(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          />
          <span className="text-xs text-neutral-400">
            6 dígitos numéricos (LC 116/2003) — ex: 170202 para o item 17.02.02
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <input
            placeholder="Código de tributação municipal (opcional)"
            value={codigoTributacaoMunicipal}
            onChange={(e) => setCodigoTributacaoMunicipal(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          />
          <span className="text-xs text-neutral-400">
            Só os últimos 3 dígitos do código complementar do seu município — se o portal da
            prefeitura mostra "17.02.02.001", aqui é só "001" (os 6 primeiros já vão no campo
            acima)
          </span>
        </div>
        <div className="flex flex-col gap-1">
          <input
            placeholder="Código NBS (opcional)"
            value={codigoNBS}
            onChange={(e) => setCodigoNBS(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          />
          <span className="text-xs text-neutral-400">9 dígitos numéricos (Anexo B)</span>
        </div>
        <div className="flex flex-col gap-1">
          <input
            placeholder="Código IBGE do município de prestação (opcional)"
            value={codigoMunicipioPrestacao}
            onChange={(e) => setCodigoMunicipioPrestacao(e.target.value)}
            className="rounded border border-neutral-300 px-3 py-2"
          />
          <span className="text-xs text-neutral-400">
            7 dígitos numéricos — deixe em branco se o serviço é prestado no município da sede
          </span>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={retidoPeloTomador}
            onChange={(e) => setRetidoPeloTomador(e.target.checked)}
          />
          ISS retido pelo tomador neste tipo de serviço
        </label>
        <textarea
          required
          placeholder="Histórico padrão (descrição do serviço)"
          value={historicoPadrao}
          onChange={(e) => setHistoricoPadrao(e.target.value)}
          rows={3}
          className="rounded border border-neutral-300 px-3 py-2"
        />
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={carregando}
            className="flex-1 rounded bg-neutral-900 px-3 py-2 text-white disabled:opacity-50"
          >
            {carregando ? "Salvando..." : editandoId ? "Salvar alterações" : "Adicionar tipo de serviço"}
          </button>
          {editandoId ? (
            <button
              type="button"
              onClick={limparFormulario}
              className="rounded border border-neutral-300 px-3 py-2 text-neutral-700"
            >
              Cancelar
            </button>
          ) : null}
        </div>
      </form>
    </main>
  );
}
