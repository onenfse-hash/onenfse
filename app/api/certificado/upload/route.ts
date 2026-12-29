import { NextResponse } from "next/server";
import { encryptCertificadoPem, parsePfx } from "@/lib/crypto/certificado";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { bufferToPgBytea } from "@/lib/supabase/bytea";
import { createClient } from "@/lib/supabase/server";

// node-forge precisa do runtime Node - não roda no Edge.
export const runtime = "nodejs";

// Certificados A1 reais ficam na casa de poucos KB - 64KB já é generoso.
const TAMANHO_MAXIMO_BYTES = 64 * 1024;

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

/**
 * Recebe o .pfx/.p12 do prestador UMA VEZ (multipart/form-data: campos
 * `arquivo` e `senha`), extrai chave+certificado e grava criptografado
 * (AES-256-GCM) em `prestadores`. A senha do .pfx nunca é persistida nem
 * ecoada de volta - só existe na memória desta requisição.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return erro("Corpo da requisição deve ser multipart/form-data.", 400);
  }

  // O onboarding manda o prestadorId explicitamente (a empresa recém-criada
  // pode não ser a "empresa atual" do cookie ainda, principalmente quem já
  // tem outra(s) empresa(s) - ex: contador cadastrando mais um cliente).
  const prestadorIdForm = formData.get("prestadorId");
  let prestadorId: string;
  if (typeof prestadorIdForm === "string" && prestadorIdForm) {
    prestadorId = prestadorIdForm;
  } else {
    const { atual } = await resolverPrestadorAtual(supabase);
    if (!atual) {
      return erro("Selecione a empresa antes de enviar o certificado.", 409);
    }
    prestadorId = atual.id;
  }

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("id")
    .eq("id", prestadorId)
    .single();
  if (prestadorError || !prestador) {
    return erro(
      "Prestador não encontrado para este usuário - cadastre a empresa antes de enviar o certificado.",
      404,
    );
  }

  const arquivo = formData.get("arquivo");
  const senha = formData.get("senha");

  if (!(arquivo instanceof File)) {
    return erro("Envie o certificado no campo 'arquivo' (.pfx ou .p12).", 400);
  }
  if (typeof senha !== "string" || senha.length === 0) {
    return erro("Informe a senha do certificado no campo 'senha'.", 400);
  }
  if (arquivo.size === 0 || arquivo.size > TAMANHO_MAXIMO_BYTES) {
    return erro(`Arquivo vazio ou maior que ${TAMANHO_MAXIMO_BYTES / 1024}KB.`, 400);
  }

  const pfxBuffer = Buffer.from(await arquivo.arrayBuffer());

  let certificado: { keyPem: string; certPem: string; validoAte: Date };
  try {
    certificado = parsePfx(pfxBuffer, senha);
  } catch (err) {
    // Mensagem de erro não deve ecoar a senha enviada.
    return erro(err instanceof Error ? err.message : "Falha ao processar o certificado.", 400);
  }

  const criptografado = encryptCertificadoPem({
    keyPem: certificado.keyPem,
    certPem: certificado.certPem,
  });

  const { error: updateError } = await supabase
    .from("prestadores")
    .update({
      certificado_pem_criptografado: bufferToPgBytea(criptografado.ciphertext),
      certificado_iv: bufferToPgBytea(criptografado.iv),
      certificado_auth_tag: bufferToPgBytea(criptografado.authTag),
      certificado_valido_ate: certificado.validoAte.toISOString().slice(0, 10),
    })
    .eq("id", prestador.id);

  if (updateError) {
    return erro("Falha ao salvar o certificado criptografado.", 500);
  }

  return NextResponse.json({
    ok: true,
    validoAte: certificado.validoAte.toISOString().slice(0, 10),
  });
}
