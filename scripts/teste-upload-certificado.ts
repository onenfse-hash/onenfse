import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { encryptCertificadoPem, parsePfx } from "../lib/crypto/certificado";
import { bufferToPgBytea } from "../lib/supabase/bytea";

// Script de teste ÚNICO - roda LOCALMENTE, no SEU terminal, nunca através do
// assistente. A senha do certificado é lida da variável de ambiente
// CERT_SENHA, que você define na mesma linha de comando - ela nunca aparece
// em nenhum arquivo nem é enviada a lugar nenhum além do parsePfx local.
//
// Uso (PowerShell, no diretório C:\dev\onenfse):
//   $env:CERT_SENHA = "sua_senha_aqui"
//   npx tsc scripts/teste-upload-certificado.ts --outDir .teste-out --module commonjs --target es2020 --esModuleInterop --skipLibCheck --moduleResolution node
//   node .teste-out/scripts/teste-upload-certificado.js

const CNPJ_PRESTADOR = "56071476000178"; // CARVALHO E AUGUSTO SERVICOS EMPRESARIAIS LTDA
const CAMINHO_PFX =
  "G:/Meu Drive/1.DOCUMENTOS - ONE ACT/1.3.Certificado Digital/2026/oneact_1234.p12";

async function main() {
  const senha = process.env.CERT_SENHA;
  if (!senha) {
    throw new Error(
      "Defina CERT_SENHA no seu terminal antes de rodar (ex.: $env:CERT_SENHA = \"...\"). Não cole a senha em nenhum outro lugar.",
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY precisam estar no ambiente.");
  }

  // Service role: script administrativo local, roda fora do RLS de propósito.
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const pfxBuffer = readFileSync(CAMINHO_PFX);
  const certificado = parsePfx(pfxBuffer, senha);
  console.log("[1/3] Certificado lido. Válido até:", certificado.validoAte.toISOString());

  const criptografado = encryptCertificadoPem({
    keyPem: certificado.keyPem,
    certPem: certificado.certPem,
  });
  console.log("[2/3] Certificado criptografado (AES-256-GCM).");

  const { data, error } = await supabase
    .from("prestadores")
    .update({
      certificado_pem_criptografado: bufferToPgBytea(criptografado.ciphertext),
      certificado_iv: bufferToPgBytea(criptografado.iv),
      certificado_auth_tag: bufferToPgBytea(criptografado.authTag),
      certificado_valido_ate: certificado.validoAte.toISOString().slice(0, 10),
    })
    .eq("cnpj", CNPJ_PRESTADOR)
    .select("id, cnpj, certificado_valido_ate")
    .single();

  if (error || !data) {
    throw new Error(`Falha ao salvar no Supabase: ${error?.message ?? "prestador não encontrado"}`);
  }

  console.log("[3/3] Salvo no prestador:", data);
  console.log("\n✅ Certificado da One Act carregado e criptografado com sucesso.");
}

main().catch((err) => {
  console.error("❌ Falhou:", err instanceof Error ? err.message : err);
  process.exit(1);
});
