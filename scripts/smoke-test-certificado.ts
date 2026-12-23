import { readFileSync } from "node:fs";
import {
  decryptCertificadoPem,
  encryptCertificadoPem,
  parsePfx,
} from "../lib/crypto/certificado";
import { bufferToPgBytea, pgByteaToBuffer } from "../lib/supabase/bytea";

// Valida o pipeline completo de upload: .pfx -> parsePfx -> criptografia ->
// codificação bytea (ida e volta) -> descriptografia -> PEM idêntico ao
// original. Usa um .pfx descartável, não relacionado a nenhum certificado real.
const pfxPath = "C:/Users/Andre/AppData/Local/Temp/mtls-test/test.pfx";
const pfxBuffer = readFileSync(pfxPath);

const original = parsePfx(pfxBuffer, "teste1234");
console.log("[1/4] parsePfx ok. Válido até:", original.validoAte.toISOString());

const criptografado = encryptCertificadoPem({
  keyPem: original.keyPem,
  certPem: original.certPem,
});
console.log("[2/4] encryptCertificadoPem ok.");

// Simula ida e volta pelo Postgres (bytea em hex).
const viaPg = {
  ciphertext: pgByteaToBuffer(bufferToPgBytea(criptografado.ciphertext)),
  iv: pgByteaToBuffer(bufferToPgBytea(criptografado.iv)),
  authTag: pgByteaToBuffer(bufferToPgBytea(criptografado.authTag)),
};
console.log("[3/4] round-trip bytea (buffer -> hex -> buffer) ok.");

const decifrado = decryptCertificadoPem(viaPg);

if (decifrado.keyPem !== original.keyPem || decifrado.certPem !== original.certPem) {
  throw new Error("PEM descriptografado não bate com o original!");
}
console.log("[4/4] decryptCertificadoPem ok - PEM idêntico ao original.");
console.log("\n✅ Pipeline de upload do certificado funciona ponta a ponta.");

// Confere que uma senha errada é rejeitada com erro claro, não silenciosamente.
try {
  parsePfx(pfxBuffer, "senha-errada");
  throw new Error("Deveria ter rejeitado a senha errada!");
} catch (err) {
  if (err instanceof Error && err.message.includes("incorreta")) {
    console.log("✅ Senha incorreta é rejeitada corretamente.");
  } else {
    throw err;
  }
}
