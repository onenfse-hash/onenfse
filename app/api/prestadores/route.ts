import { NextResponse } from "next/server";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";

// RLS (não service role): acesso ao prestador é controlado via a tabela
// prestador_membros e a função criar_ou_entrar_prestador (ver migração 0005).
export const runtime = "nodejs";

interface CriarPrestadorBody {
  readonly cnpj: string;
  readonly razaoSocial: string;
  readonly codigoMunicipio: string;
  readonly regimeTributario: string;
}

const REGIMES_VALIDOS = new Set([
  "simples_nacional_mei",
  "simples_nacional_me_epp",
  "lucro_presumido",
  "lucro_real",
  "autonomo",
]);

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  let body: CriarPrestadorBody;
  try {
    body = (await request.json()) as CriarPrestadorBody;
  } catch {
    return erro("JSON inválido no corpo da requisição.", 400);
  }

  if (!body.cnpj || !body.razaoSocial || !body.codigoMunicipio) {
    return erro("Informe CNPJ, razão social e código do município.", 400);
  }
  if (!REGIMES_VALIDOS.has(body.regimeTributario)) {
    return erro("Regime tributário inválido.", 400);
  }

  const cnpjNormalizado = body.cnpj.toUpperCase().replace(/[^0-9A-Z]/g, "");

  const { data: prestadorId, error: rpcError } = await supabase.rpc("criar_ou_entrar_prestador", {
    p_cnpj: cnpjNormalizado,
    p_razao_social: body.razaoSocial,
    p_codigo_municipio: body.codigoMunicipio,
    p_regime_tributario: body.regimeTributario,
  });

  if (rpcError || !prestadorId) {
    if (rpcError?.message?.includes("limite_contas_atingido")) {
      return erro(
        "Esse CNPJ já tem o máximo de 2 contas vinculadas. Peça para quem já tem acesso adicionar você, ou entre em contato se perdeu o acesso.",
        409,
      );
    }
    return erro(rpcError?.message ?? "Falha ao criar o prestador.", 500);
  }

  return NextResponse.json({ id: prestadorId });
}

const AMBIENTES_VALIDOS = new Set(["homologacao", "producao"]);
const REG_AP_TRIB_SN_VALIDOS = new Set(["1", "2", "3"]);

interface AtualizarPrestadorBody {
  readonly inscricaoMunicipal?: string;
  readonly regimeTributario?: string;
  readonly aliquotaIssPadrao?: number;
  readonly percentualTotalTributosSN?: number;
  readonly ambiente?: string;
  readonly regApTribSN?: string;
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  let body: AtualizarPrestadorBody;
  try {
    body = (await request.json()) as AtualizarPrestadorBody;
  } catch {
    return erro("JSON inválido no corpo da requisição.", 400);
  }

  if (body.regimeTributario !== undefined && !REGIMES_VALIDOS.has(body.regimeTributario)) {
    return erro("Regime tributário inválido.", 400);
  }
  if (body.ambiente !== undefined && !AMBIENTES_VALIDOS.has(body.ambiente)) {
    return erro("Ambiente inválido.", 400);
  }
  if (body.regApTribSN !== undefined && !REG_AP_TRIB_SN_VALIDOS.has(body.regApTribSN)) {
    return erro("Regime de apuração do Simples Nacional inválido.", 400);
  }

  const atualizacao: Record<string, unknown> = {};
  if (body.ambiente !== undefined) {
    atualizacao.ambiente = body.ambiente;
  }
  if (body.regApTribSN !== undefined) {
    atualizacao.reg_ap_trib_sn = body.regApTribSN;
  }
  if (body.inscricaoMunicipal !== undefined) {
    atualizacao.inscricao_municipal = body.inscricaoMunicipal || null;
  }
  if (body.regimeTributario !== undefined) {
    atualizacao.regime_tributario = body.regimeTributario;
  }
  if (body.aliquotaIssPadrao !== undefined) {
    atualizacao.aliquota_iss_padrao = body.aliquotaIssPadrao ?? null;
  }
  if (body.percentualTotalTributosSN !== undefined) {
    atualizacao.percentual_total_tributos_sn = body.percentualTotalTributosSN ?? null;
  }

  const { lista, atual } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) {
    return erro("Prestador não encontrado para este usuário.", 404);
  }
  if (!atual) {
    return erro("Selecione uma empresa em /empresas.", 409);
  }

  const { error: updateError } = await supabase
    .from("prestadores")
    .update(atualizacao)
    .eq("id", atual.id);

  if (updateError) {
    return erro(updateError.message, 500);
  }

  return NextResponse.json({ ok: true });
}
