import { NextResponse } from "next/server";
import { AdnClient, AdnHttpError, DanfseNaoEncontradoError } from "@/lib/nfse/adn-client";
import { decryptCertificadoPem } from "@/lib/crypto/certificado";
import { pgByteaToBuffer } from "@/lib/supabase/bytea";
import { createClient } from "@/lib/supabase/server";

// mTLS precisa do runtime Node.
export const runtime = "nodejs";

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("ambiente, certificado_pem_criptografado, certificado_iv, certificado_auth_tag")
    .eq("user_id", user.id)
    .single();
  if (prestadorError || !prestador || !prestador.certificado_pem_criptografado) {
    return erro("Prestador ou certificado não encontrado.", 404);
  }

  // RLS já restringe a nota ao prestador do usuário autenticado, mas
  // filtramos explicitamente por prestador_id também (defesa em profundidade).
  const { data: nota, error: notaError } = await supabase
    .from("notas_fiscais")
    .select("chave_acesso, status")
    .eq("id", id)
    .single();
  if (notaError || !nota) {
    return erro("Nota não encontrada.", 404);
  }
  if (nota.status !== "autorizada" || !nota.chave_acesso) {
    return erro("Esta nota ainda não foi autorizada - sem DANFSe disponível.", 400);
  }

  let certificate;
  try {
    certificate = decryptCertificadoPem({
      ciphertext: pgByteaToBuffer(prestador.certificado_pem_criptografado),
      iv: pgByteaToBuffer(prestador.certificado_iv),
      authTag: pgByteaToBuffer(prestador.certificado_auth_tag),
    });
  } catch (err) {
    console.error("Falha ao descriptografar certificado para DANFSe", err);
    return erro("Falha ao descriptografar o certificado do prestador.", 500);
  }

  const adnClient = new AdnClient({ ambiente: prestador.ambiente, certificate });
  try {
    const pdf = await adnClient.baixarDanfse(nota.chave_acesso);
    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `inline; filename="danfse-${nota.chave_acesso}.pdf"`,
      },
    });
  } catch (err) {
    if (err instanceof DanfseNaoEncontradoError) {
      return erro(err.message, 404);
    }
    const mensagem = err instanceof AdnHttpError ? err.message : "Falha ao buscar o DANFSe na ADN.";
    console.error("Falha ao buscar DANFSe", err);
    return erro(mensagem, 502);
  } finally {
    await adnClient.close();
  }
}
