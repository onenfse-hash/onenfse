"use client";

import { useState, type FormEvent } from "react";
import { LogoutButton } from "@/app/logout-button";
import { Alert, Button, Card, EmpresaAtualBar, Field, Input, NavLink, PageHeader, PageShell, Select } from "@/app/ui";

const REGIMES = [
  { value: "simples_nacional_mei", label: "Simples Nacional — MEI" },
  { value: "simples_nacional_me_epp", label: "Simples Nacional — ME/EPP" },
  { value: "lucro_presumido", label: "Lucro Presumido" },
  { value: "lucro_real", label: "Lucro Real" },
  { value: "autonomo", label: "Autônomo / Sociedade Profissional" },
];

const REG_AP_TRIB_SN = [
  { value: "1", label: "Federal e municipal pelo Simples Nacional (padrão)" },
  { value: "2", label: "Federal pelo SN, ISSQN por fora do SN" },
  { value: "3", label: "Federal e municipal por fora do SN" },
];

interface Props {
  readonly nomeEmpresa: string;
  readonly mostrarTrocarEmpresa: boolean;
  readonly inscricaoMunicipal: string;
  readonly regimeTributario: string;
  readonly aliquotaIssPadrao: string;
  readonly percentualTotalTributosSN: string;
  readonly ambiente: string;
  readonly regApTribSN: string;
  readonly planoLiberado: boolean;
}

export function ConfiguracoesForm(props: Props) {
  const [inscricaoMunicipal, setInscricaoMunicipal] = useState(props.inscricaoMunicipal);
  const [regimeTributario, setRegimeTributario] = useState(props.regimeTributario);
  const [aliquotaIssPadrao, setAliquotaIssPadrao] = useState(props.aliquotaIssPadrao);
  const [percentualSN, setPercentualSN] = useState(props.percentualTotalTributosSN);
  const [ambiente, setAmbiente] = useState(props.ambiente);
  const [regApTribSN, setRegApTribSN] = useState(props.regApTribSN);
  const [confirmaProducao, setConfirmaProducao] = useState(false);

  const [planoLiberado, setPlanoLiberado] = useState(props.planoLiberado);
  const [codigoAcesso, setCodigoAcesso] = useState("");
  const [erroCodigo, setErroCodigo] = useState<string | null>(null);
  const [ativandoCodigo, setAtivandoCodigo] = useState(false);

  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function ativarCodigo(e: FormEvent) {
    e.preventDefault();
    setErroCodigo(null);
    setAtivandoCodigo(true);
    const res = await fetch("/api/prestadores/codigo-acesso", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ codigo: codigoAcesso }),
    });
    const data = await res.json().catch(() => ({}));
    setAtivandoCodigo(false);
    if (!res.ok) {
      setErroCodigo(data.erro ?? "Falha ao ativar o código.");
      return;
    }
    setPlanoLiberado(true);
    setCodigoAcesso("");
  }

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
        aliquotaIssPadrao: aliquotaIssPadrao ? Number(aliquotaIssPadrao) : undefined,
        percentualTotalTributosSN: percentualSN ? Number(percentualSN) : undefined,
        ambiente,
        regApTribSN: isSimples ? regApTribSN : undefined,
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
    <PageShell>
      <Card>
        <PageHeader
          title="Configurações"
          nav={
            <>
              <NavLink href="/emitir">Voltar</NavLink>
              <LogoutButton />
            </>
          }
        />
        <EmpresaAtualBar nome={props.nomeEmpresa} mostrarTrocar={props.mostrarTrocarEmpresa} />
        <p className="mb-5 text-sm text-slate-500">Esses dados podem ser alterados quando quiser.</p>

        <NavLink href="/configuracoes/servicos">
          Configurar tipos de serviço (código de tributação, NBS, local de prestação, retenção de
          ISS) →
        </NavLink>

        <div className="my-5 flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <span className="text-sm font-medium text-slate-700">Plano</span>
          {planoLiberado ? (
            <p className="text-sm text-emerald-700">Código ativo — emissão liberada sem limite.</p>
          ) : (
            <>
              <p className="text-sm text-slate-500">
                1 nota grátis por mês. Pra emitir mais, ative um código de acesso.
              </p>
              <form onSubmit={ativarCodigo} className="flex gap-2">
                <Input
                  placeholder="Código de acesso"
                  value={codigoAcesso}
                  onChange={(e) => setCodigoAcesso(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit" disabled={ativandoCodigo || !codigoAcesso}>
                  {ativandoCodigo ? "Ativando..." : "Ativar"}
                </Button>
              </form>
              {erroCodigo && <Alert tone="error">{erroCodigo}</Alert>}
            </>
          )}
        </div>

        <form onSubmit={salvar} className="flex flex-col gap-4">
          <Field hint="Só preencha se o seu município exigir — formato varia por município">
            <Input
              placeholder="Inscrição Municipal"
              value={inscricaoMunicipal}
              onChange={(e) => setInscricaoMunicipal(e.target.value)}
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

          {isSimples ? (
            <Field hint="Percentual (%), ex: 6 para 6% — vem da sua faixa no anexo do Simples Nacional">
              <Input
                placeholder="Percentual total de tributos do Simples Nacional"
                value={percentualSN}
                onChange={(e) => setPercentualSN(e.target.value)}
              />
            </Field>
          ) : null}

          {isSimples ? (
            <Field
              label="Regime de apuração (regApTribSN)"
              hint="Só mude se souber que o seu município NÃO tem convênio com o Simples Nacional para recolher o ISSQN pelo DAS — na dúvida, confirme com seu contador antes de trocar"
            >
              <Select value={regApTribSN} onChange={(e) => setRegApTribSN(e.target.value)}>
                {REG_AP_TRIB_SN.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <Field hint="Percentual (%), ex: 5 para 5%">
              <Input
                placeholder="Alíquota de ISS padrão"
                value={aliquotaIssPadrao}
                onChange={(e) => setAliquotaIssPadrao(e.target.value)}
              />
            </Field>
          )}

          <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <label className="text-sm font-medium text-slate-700">Ambiente de emissão</label>
            <Select
              value={ambiente}
              onChange={(e) => {
                setAmbiente(e.target.value);
                setConfirmaProducao(false);
              }}
            >
              <option value="homologacao">Homologação (testes, sem validade fiscal)</option>
              <option value="producao">Produção (notas reais, com validade fiscal)</option>
            </Select>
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
              <span className="text-xs text-slate-500">
                Em homologação, as notas emitidas são de teste e não têm validade fiscal.
              </span>
            )}
          </div>

          {erro && <Alert tone="error">{erro}</Alert>}
          {salvo && <Alert tone="success">Configurações salvas.</Alert>}

          <Button type="submit" disabled={carregando || (vaiLigarProducao && !confirmaProducao)}>
            {carregando ? "Salvando..." : "Salvar"}
          </Button>
        </form>
      </Card>
    </PageShell>
  );
}
