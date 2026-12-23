import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// RLS (não service role): o insert só é aceito se user_id = auth.uid().
export const runtime = "nodejs";

interface CriarPrestadorBody {
  readonly cnpj: string;
  readonly inscricaoMunicipal?: string;
  readonly razaoSocial: string;
  readonly codigoMunicipio: string;
  readonly regimeTributario: string;
  readonly codigoServicoPadrao?: string;
  readonly aliquotaIssPadrao?: number;
  readonly percentualTotalTributosSN?: number;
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

  const { data, error: insertError } = await supabase
    .from("prestadores")
    .insert({
      user_id: user.id,
      cnpj: body.cnpj.toUpperCase().replace(/[^0-9A-Z]/g, ""),
      inscricao_municipal: body.inscricaoMunicipal || null,
      razao_social: body.razaoSocial,
      codigo_municipio: body.codigoMunicipio,
      regime_tributario: body.regimeTributario,
      codigo_servico_padrao: body.codigoServicoPadrao || null,
      aliquota_iss_padrao: body.aliquotaIssPadrao ?? null,
      percentual_total_tributos_sn: body.percentualTotalTributosSN ?? null,
    })
    .select("id")
    .single();

  if (insertError || !data) {
    return erro(insertError?.message ?? "Falha ao criar o prestador.", 500);
  }

  return NextResponse.json({ id: data.id });
}
