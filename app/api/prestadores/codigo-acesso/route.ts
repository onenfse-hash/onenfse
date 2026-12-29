import { NextResponse } from "next/server";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

interface ResgatarCodigoBody {
  readonly codigo: string;
}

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

  let body: ResgatarCodigoBody;
  try {
    body = (await request.json()) as ResgatarCodigoBody;
  } catch {
    return erro("JSON inválido no corpo da requisição.", 400);
  }

  const codigo = body.codigo?.trim();
  if (!codigo) {
    return erro("Informe o código de acesso.", 400);
  }

  const { lista, atual } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) {
    return erro("Prestador não encontrado para este usuário.", 404);
  }
  if (!atual) {
    return erro("Selecione uma empresa em /empresas.", 409);
  }

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("id, cnpj, plano_liberado")
    .eq("id", atual.id)
    .single();
  if (prestadorError || !prestador) {
    return erro("Prestador não encontrado para este usuário.", 404);
  }

  if (prestador.plano_liberado) {
    return NextResponse.json({ ok: true, planoLiberado: true });
  }

  // Checagem prévia só pra dar uma mensagem melhor (CNPJ errado vs código
  // inexistente/já usado) - o resgate de verdade (abaixo) revalida tudo nas
  // mesmas condições, então essa checagem não é uma brecha de corrida.
  const { data: codigoRow } = await supabase
    .from("codigos_acesso")
    .select("cnpj_alvo")
    .eq("codigo", codigo)
    .is("prestador_id", null)
    .maybeSingle();
  if (!codigoRow) {
    return erro("Código inválido ou já utilizado.", 400);
  }
  if (codigoRow.cnpj_alvo && codigoRow.cnpj_alvo !== prestador.cnpj) {
    return erro("Esse código foi emitido para outro CNPJ.", 400);
  }

  // Resgate atômico via RLS (ver migrações 0008-0010): só afeta a linha se
  // ela ainda não tiver sido resgatada por ninguém E (sem cnpj_alvo OU o
  // cnpj_alvo bater com o CNPJ deste prestador).
  const { data: resgatado, error: resgateError } = await supabase
    .from("codigos_acesso")
    .update({ prestador_id: prestador.id, ativado_em: new Date().toISOString() })
    .eq("codigo", codigo)
    .is("prestador_id", null)
    .or(`cnpj_alvo.is.null,cnpj_alvo.eq.${prestador.cnpj}`)
    .select("id")
    .maybeSingle();

  if (resgateError) {
    return erro(resgateError.message, 500);
  }
  if (!resgatado) {
    return erro("Código inválido ou já utilizado.", 400);
  }

  const { error: updateError } = await supabase
    .from("prestadores")
    .update({ plano_liberado: true })
    .eq("id", prestador.id);
  if (updateError) {
    return erro(updateError.message, 500);
  }

  return NextResponse.json({ ok: true, planoLiberado: true });
}
