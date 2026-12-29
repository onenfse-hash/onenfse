import { NextResponse } from "next/server";
import { decryptCertificadoPem } from "@/lib/crypto/certificado";
import { SefinClient, SefinHttpError, SefinNetworkError } from "@/lib/nfse/sefin-client";
import { createClient } from "@/lib/supabase/server";
import { pgByteaToBuffer } from "@/lib/supabase/bytea";

// mTLS (undici) e node-forge precisam do runtime Node - não roda no Edge.
export const runtime = "nodejs";

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

/**
 * Reconciliação: para uma nota travada em "enviando" (emitir() não retornou
 * - timeout, conexão caiu), consulta a Sefin por idDps (extraído do próprio
 * xml_dps assinado que já temos) para descobrir se ela chegou a ser gerada,
 * sem reenviar e arriscar duplicar. Ver sefin-client.ts/consultarStatusPorIdDps.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  // RLS já restringe a nota às empresas das quais o usuário é membro - não
  // depende de qual empresa está "atual" no cookie.
  const { data: nota, error: notaError } = await supabase
    .from("notas_fiscais")
    .select("prestador_id, status, xml_dps")
    .eq("id", id)
    .single();
  if (notaError || !nota) {
    return erro("Nota não encontrada.", 404);
  }

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("id, ambiente, certificado_pem_criptografado, certificado_iv, certificado_auth_tag")
    .eq("id", nota.prestador_id)
    .single();
  if (prestadorError || !prestador || !prestador.certificado_pem_criptografado) {
    return erro("Prestador ou certificado não encontrado.", 404);
  }
  if (nota.status !== "enviando") {
    return erro("Essa nota não está com status \"enviando\" - nada para reconciliar.", 400);
  }
  const idDps = nota.xml_dps?.match(/<infDPS Id="([^"]+)"/)?.[1];
  if (!idDps) {
    return erro("Não foi possível extrair o idDps do XML salvo para essa nota.", 500);
  }

  let certificate;
  try {
    certificate = decryptCertificadoPem({
      ciphertext: pgByteaToBuffer(prestador.certificado_pem_criptografado),
      iv: pgByteaToBuffer(prestador.certificado_iv),
      authTag: pgByteaToBuffer(prestador.certificado_auth_tag),
    });
  } catch (err) {
    console.error("Falha ao descriptografar certificado do prestador", prestador.id, err);
    return erro("Falha ao descriptografar o certificado do prestador.", 500);
  }

  const sefinClient = new SefinClient({ ambiente: prestador.ambiente, certificate });
  try {
    const statusDps = await sefinClient.consultarStatusPorIdDps(idDps);
    if (!statusDps) {
      return NextResponse.json({
        status: "enviando",
        mensagem: "A Sefin ainda não tem registro dessa DPS - tente de novo em alguns minutos.",
      });
    }

    const nfse = await sefinClient.consultarPorChave(statusDps.chaveAcesso);

    await supabase
      .from("notas_fiscais")
      .update({
        status: "autorizada",
        chave_acesso: nfse.chaveAcesso,
        xml_nfse: nfse.xmlNfse,
        erro_mensagem: null,
      })
      .eq("id", id);

    return NextResponse.json({ status: "autorizada", chaveAcesso: nfse.chaveAcesso });
  } catch (err) {
    const mensagem =
      err instanceof SefinHttpError || err instanceof SefinNetworkError
        ? err.message
        : "Erro inesperado ao reconciliar a nota.";
    return erro(mensagem, 502);
  } finally {
    await sefinClient.close();
  }
}
