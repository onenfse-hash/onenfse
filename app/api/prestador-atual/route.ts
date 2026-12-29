import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_PRESTADOR_ATUAL } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

interface Body {
  readonly prestadorId: string;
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

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return erro("JSON inválido no corpo da requisição.", 400);
  }
  if (!body.prestadorId) {
    return erro("Informe prestadorId.", 400);
  }

  // RLS garante que só retorna algo se o usuário for membro dessa empresa.
  const { data: prestador } = await supabase
    .from("prestadores")
    .select("id")
    .eq("id", body.prestadorId)
    .maybeSingle();
  if (!prestador) {
    return erro("Empresa não encontrada ou sem acesso.", 404);
  }

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_PRESTADOR_ATUAL, prestador.id, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  return NextResponse.json({ ok: true });
}
