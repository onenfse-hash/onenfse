import { NextResponse } from "next/server";
import { buildCancelamentoXml, validarMotivoCancelamento } from "@/lib/nfse/build-event-xml";
import { decryptCertificadoPem } from "@/lib/crypto/certificado";
import { JustificativaCancelamento, TipoAmbienteDps } from "@/lib/nfse/enums";
import { gzipBase64 } from "@/lib/nfse/gzip-base64";
import { SefinClient, SefinHttpError, SefinNetworkError, SefinRejectionError } from "@/lib/nfse/sefin-client";
import { signPedRegEventoXml } from "@/lib/nfse/sign";
import { createClient } from "@/lib/supabase/server";
import { pgByteaToBuffer } from "@/lib/supabase/bytea";

// mTLS (undici) e node-forge precisam do runtime Node.
export const runtime = "nodejs";

const VERSAO_APLICACAO = "onenfse-0.1.0";

const MOTIVOS_VALIDOS = new Set(Object.values(JustificativaCancelamento));

interface CancelarBody {
  readonly cMotivo: string;
  readonly xMotivo: string;
}

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let body: CancelarBody;
  try {
    body = (await request.json()) as CancelarBody;
  } catch {
    return erro("JSON inválido no corpo da requisição.", 400);
  }

  if (!MOTIVOS_VALIDOS.has(body.cMotivo as JustificativaCancelamento)) {
    return erro("Motivo de cancelamento inválido.", 400);
  }
  try {
    validarMotivoCancelamento(body.xMotivo ?? "");
  } catch (err) {
    return erro(err instanceof Error ? err.message : "Motivo inválido.", 400);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  // Busca a nota primeiro (RLS já restringe a empresas das quais o usuário é
  // membro) - não depende de qual empresa está "atual" no cookie, já que a
  // nota em si só pode pertencer a uma.
  const { data: nota, error: notaError } = await supabase
    .from("notas_fiscais")
    .select("prestador_id, chave_acesso, status")
    .eq("id", id)
    .single();
  if (notaError || !nota) {
    return erro("Nota não encontrada.", 404);
  }

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("id, cnpj, ambiente, certificado_pem_criptografado, certificado_iv, certificado_auth_tag")
    .eq("id", nota.prestador_id)
    .single();
  if (prestadorError || !prestador || !prestador.certificado_pem_criptografado) {
    return erro("Prestador ou certificado não encontrado.", 404);
  }
  if (nota.status !== "autorizada" || !nota.chave_acesso) {
    return erro("Só é possível cancelar uma nota autorizada.", 400);
  }

  let certificate;
  try {
    certificate = decryptCertificadoPem({
      ciphertext: pgByteaToBuffer(prestador.certificado_pem_criptografado),
      iv: pgByteaToBuffer(prestador.certificado_iv),
      authTag: pgByteaToBuffer(prestador.certificado_auth_tag),
    });
  } catch (err) {
    console.error("Falha ao descriptografar certificado para cancelamento", err);
    return erro("Falha ao descriptografar o certificado do prestador.", 500);
  }

  const cnpjPrestador = prestador.cnpj.toUpperCase().replace(/[^0-9A-Z]/g, "");

  let xmlAssinado: string;
  try {
    const xmlPedido = buildCancelamentoXml({
      chaveAcesso: nota.chave_acesso,
      autor: { CNPJ: cnpjPrestador },
      cMotivo: body.cMotivo as JustificativaCancelamento,
      xMotivo: body.xMotivo,
      tpAmb: prestador.ambiente === "producao" ? TipoAmbienteDps.Producao : TipoAmbienteDps.Homologacao,
      verAplic: VERSAO_APLICACAO,
    });
    xmlAssinado = signPedRegEventoXml(xmlPedido, certificate);
  } catch (err) {
    return erro(err instanceof Error ? err.message : "Falha ao montar o pedido de cancelamento.", 400);
  }

  const sefinClient = new SefinClient({ ambiente: prestador.ambiente, certificate });
  try {
    await sefinClient.registrarEvento(nota.chave_acesso, gzipBase64(xmlAssinado));

    await supabase.from("notas_fiscais").update({ status: "cancelada" }).eq("id", id);

    return NextResponse.json({ status: "cancelada" });
  } catch (err) {
    if (err instanceof SefinRejectionError) {
      return erro(err.message, 422);
    }
    const mensagem =
      err instanceof SefinNetworkError || err instanceof SefinHttpError
        ? err.message
        : "Erro inesperado ao cancelar a NFS-e.";
    console.error("Falha ao cancelar NFS-e", err);
    return erro(mensagem, 502);
  } finally {
    await sefinClient.close();
  }
}
