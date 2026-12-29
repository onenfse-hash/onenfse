import { NextResponse } from "next/server";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";

// RLS: acesso controlado via prestador_membros (ver migração 0006).
export const runtime = "nodejs";

interface CriarServicoPadraoBody {
  readonly nome: string;
  readonly codigoTributacaoNacional: string;
  readonly codigoTributacaoMunicipal?: string;
  readonly codigoNBS?: string;
  readonly codigoMunicipioPrestacao?: string;
  readonly retidoPeloTomador?: boolean;
  readonly historicoPadrao: string;
}

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

// Padrões do XSD oficial da NFS-e Nacional (TSCodTribNac, TCCodTribMun,
// TSCodNBS, TSCodMunIBGE) - validar aqui evita que o erro só apareça depois
// de ir até a Sefin (E1235, "Pattern constraint failed").
function validarFormatosServicoPadrao(body: {
  readonly codigoTributacaoNacional: string;
  readonly codigoTributacaoMunicipal?: string;
  readonly codigoNBS?: string;
  readonly codigoMunicipioPrestacao?: string;
}): string | null {
  if (!/^\d{6}$/.test(body.codigoTributacaoNacional)) {
    return "Código de tributação nacional deve ter exatamente 6 dígitos numéricos.";
  }
  if (body.codigoTributacaoMunicipal && !/^\d{3}$/.test(body.codigoTributacaoMunicipal)) {
    return "Código de tributação municipal deve ter exatamente 3 dígitos numéricos.";
  }
  if (body.codigoNBS && !/^\d{9}$/.test(body.codigoNBS)) {
    return "Código NBS deve ter exatamente 9 dígitos numéricos.";
  }
  if (body.codigoMunicipioPrestacao && !/^\d{7}$/.test(body.codigoMunicipioPrestacao)) {
    return "Código IBGE do município de prestação deve ter exatamente 7 dígitos numéricos.";
  }
  return null;
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  const { lista, atual } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) {
    return erro("Prestador não encontrado para este usuário.", 404);
  }
  if (!atual) {
    return erro("Selecione uma empresa em /empresas.", 409);
  }

  const { data: servicos, error: servicosError } = await supabase
    .from("servicos_padrao")
    .select("*")
    .eq("prestador_id", atual.id)
    .order("nome");
  if (servicosError) {
    return erro(servicosError.message, 500);
  }

  return NextResponse.json({ servicos: servicos ?? [] });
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

  let body: CriarServicoPadraoBody;
  try {
    body = (await request.json()) as CriarServicoPadraoBody;
  } catch {
    return erro("JSON inválido no corpo da requisição.", 400);
  }

  if (!body.nome || !body.codigoTributacaoNacional || !body.historicoPadrao) {
    return erro("Informe nome, código de tributação nacional e histórico padrão.", 400);
  }
  const erroFormato = validarFormatosServicoPadrao(body);
  if (erroFormato) {
    return erro(erroFormato, 400);
  }

  const { lista, atual } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) {
    return erro("Prestador não encontrado para este usuário.", 404);
  }
  if (!atual) {
    return erro("Selecione uma empresa em /empresas.", 409);
  }

  const { data, error: insertError } = await supabase
    .from("servicos_padrao")
    .insert({
      prestador_id: atual.id,
      nome: body.nome,
      codigo_tributacao_nacional: body.codigoTributacaoNacional,
      codigo_tributacao_municipal: body.codigoTributacaoMunicipal || null,
      codigo_nbs: body.codigoNBS || null,
      codigo_municipio_prestacao: body.codigoMunicipioPrestacao || null,
      retido_pelo_tomador: body.retidoPeloTomador ?? false,
      historico_padrao: body.historicoPadrao,
    })
    .select()
    .single();

  if (insertError || !data) {
    return erro(insertError?.message ?? "Falha ao criar o tipo de serviço.", 500);
  }

  return NextResponse.json(data);
}
