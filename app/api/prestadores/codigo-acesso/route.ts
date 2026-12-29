import { NextResponse } from "next/server";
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

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("id, plano_liberado")
    .maybeSingle();
  if (prestadorError || !prestador) {
    return erro("Prestador não encontrado para este usuário.", 404);
  }

  if (prestador.plano_liberado) {
    return NextResponse.json({ ok: true, planoLiberado: true });
  }

  // Resgate atômico via RLS (ver migração 0008): só afeta a linha se ela
  // ainda não tiver sido resgatada por ninguém.
  const { data: resgatado, error: resgateError } = await supabase
    .from("codigos_acesso")
    .update({ prestador_id: prestador.id, ativado_em: new Date().toISOString() })
    .eq("codigo", codigo)
    .is("prestador_id", null)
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
