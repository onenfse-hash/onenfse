import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

interface AtualizarServicoPadraoBody {
  readonly nome?: string;
  readonly codigoTributacaoNacional?: string;
  readonly codigoTributacaoMunicipal?: string;
  readonly codigoNBS?: string;
  readonly codigoMunicipioPrestacao?: string;
  readonly retidoPeloTomador?: boolean;
  readonly historicoPadrao?: string;
}

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  let body: AtualizarServicoPadraoBody;
  try {
    body = (await request.json()) as AtualizarServicoPadraoBody;
  } catch {
    return erro("JSON inválido no corpo da requisição.", 400);
  }

  // Padrões do XSD oficial (TSCodTribNac, TCCodTribMun, TSCodNBS, TSCodMunIBGE).
  if (body.codigoTributacaoNacional !== undefined && !/^\d{6}$/.test(body.codigoTributacaoNacional)) {
    return erro("Código de tributação nacional deve ter exatamente 6 dígitos numéricos.", 400);
  }
  if (body.codigoTributacaoMunicipal && !/^\d{3}$/.test(body.codigoTributacaoMunicipal)) {
    return erro("Código de tributação municipal deve ter exatamente 3 dígitos numéricos.", 400);
  }
  if (body.codigoNBS && !/^\d{9}$/.test(body.codigoNBS)) {
    return erro("Código NBS deve ter exatamente 9 dígitos numéricos.", 400);
  }
  if (body.codigoMunicipioPrestacao && !/^\d{7}$/.test(body.codigoMunicipioPrestacao)) {
    return erro("Código IBGE do município de prestação deve ter exatamente 7 dígitos numéricos.", 400);
  }

  const atualizacao: Record<string, unknown> = {};
  if (body.nome !== undefined) atualizacao.nome = body.nome;
  if (body.codigoTributacaoNacional !== undefined) {
    atualizacao.codigo_tributacao_nacional = body.codigoTributacaoNacional;
  }
  if (body.codigoTributacaoMunicipal !== undefined) {
    atualizacao.codigo_tributacao_municipal = body.codigoTributacaoMunicipal || null;
  }
  if (body.codigoNBS !== undefined) atualizacao.codigo_nbs = body.codigoNBS || null;
  if (body.codigoMunicipioPrestacao !== undefined) {
    atualizacao.codigo_municipio_prestacao = body.codigoMunicipioPrestacao || null;
  }
  if (body.retidoPeloTomador !== undefined) atualizacao.retido_pelo_tomador = body.retidoPeloTomador;
  if (body.historicoPadrao !== undefined) atualizacao.historico_padrao = body.historicoPadrao;

  const { data, error: updateError } = await supabase
    .from("servicos_padrao")
    .update(atualizacao)
    .eq("id", id)
    .select()
    .single();

  if (updateError || !data) {
    return erro(updateError?.message ?? "Tipo de serviço não encontrado.", 404);
  }

  return NextResponse.json(data);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  const { error: deleteError } = await supabase.from("servicos_padrao").delete().eq("id", id);
  if (deleteError) {
    return erro(deleteError.message, 500);
  }

  return NextResponse.json({ ok: true });
}
