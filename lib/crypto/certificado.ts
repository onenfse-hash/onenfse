import forge from "node-forge";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { A1Certificate } from "../nfse/sign";

// Extrai chave privada e certificado de um arquivo .pfx/.p12 (PKCS#12).
export function parsePfx(pfx: Buffer, senha: string): A1Certificate & { validoAte: Date } {
  const asn1 = forge.asn1.fromDer(pfx.toString("binary"));

  let p12: forge.pkcs12.Pkcs12Pfx;
  try {
    p12 = forge.pkcs12.pkcs12FromAsn1(asn1, senha);
  } catch (cause) {
    throw new Error("Senha do certificado incorreta ou arquivo .pfx corrompido.", { cause });
  }

  // OIDs padrão PKCS#12 (RFC 7292) - fixos, não variam por biblioteca.
  const oidShroudedKeyBag = "1.2.840.113549.1.12.10.1.2";
  const oidKeyBag = "1.2.840.113549.1.12.10.1.1";
  const oidCertBag = "1.2.840.113549.1.12.10.1.3";

  const keyBag =
    p12.getBags({ bagType: oidShroudedKeyBag })[oidShroudedKeyBag]?.[0] ??
    p12.getBags({ bagType: oidKeyBag })[oidKeyBag]?.[0];
  const certBag = p12.getBags({ bagType: oidCertBag })[oidCertBag]?.[0];

  if (!keyBag?.key || !certBag?.cert) {
    throw new Error("Chave privada ou certificado não encontrados no .pfx.");
  }

  const expiresOn = certBag.cert.validity.notAfter;
  if (expiresOn.getTime() < Date.now()) {
    throw new Error(`Certificado expirado em ${expiresOn.toISOString()}.`);
  }

  return {
    keyPem: forge.pki.privateKeyToPem(keyBag.key),
    certPem: forge.pki.certificateToPem(certBag.cert),
    validoAte: expiresOn,
  };
}

// AES-256-GCM para armazenar o .pfx criptografado em repouso no Supabase.
// A chave vem de CERT_ENCRYPTION_KEY (gerada com `openssl rand -base64 32`),
// nunca da senha do certificado.
export interface PfxCriptografado {
  readonly ciphertext: Buffer;
  readonly iv: Buffer;
  readonly authTag: Buffer;
}

function getEncryptionKey(): Buffer {
  const key = process.env.CERT_ENCRYPTION_KEY;
  if (!key) throw new Error("CERT_ENCRYPTION_KEY não configurada.");
  const buf = Buffer.from(key, "base64");
  if (buf.length !== 32) throw new Error("CERT_ENCRYPTION_KEY deve ter 32 bytes (AES-256).");
  return buf;
}

export function encryptPfx(pfx: Buffer): PfxCriptografado {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(pfx), cipher.final()]);
  return { ciphertext, iv, authTag: cipher.getAuthTag() };
}

export function decryptPfx(data: PfxCriptografado): Buffer {
  const decipher = createDecipheriv("aes-256-gcm", getEncryptionKey(), data.iv);
  decipher.setAuthTag(data.authTag);
  return Buffer.concat([decipher.update(data.ciphertext), decipher.final()]);
}
