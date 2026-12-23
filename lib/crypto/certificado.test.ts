import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { decryptCertificadoPem, encryptCertificadoPem } from "./certificado";

beforeAll(() => {
  // Chave de teste isolada - nunca a mesma do .env.local real.
  process.env.CERT_ENCRYPTION_KEY = randomBytes(32).toString("base64");
});

describe("encryptCertificadoPem / decryptCertificadoPem", () => {
  it("ida e volta preserva keyPem e certPem originais", () => {
    const original = {
      keyPem: "-----BEGIN PRIVATE KEY-----\nFAKE-KEY-DATA\n-----END PRIVATE KEY-----",
      certPem: "-----BEGIN CERTIFICATE-----\nFAKE-CERT-DATA\n-----END CERTIFICATE-----",
    };
    const criptografado = encryptCertificadoPem(original);
    const decifrado = decryptCertificadoPem(criptografado);
    expect(decifrado).toEqual(original);
  });

  it("gera ciphertext/iv/authTag diferentes a cada chamada (IV aleatorio)", () => {
    const pem = { keyPem: "k", certPem: "c" };
    const a = encryptCertificadoPem(pem);
    const b = encryptCertificadoPem(pem);
    expect(a.iv.equals(b.iv)).toBe(false);
    expect(a.ciphertext.equals(b.ciphertext)).toBe(false);
  });

  it("authTag adulterado faz a descriptografia falhar (integridade AES-GCM)", () => {
    const criptografado = encryptCertificadoPem({ keyPem: "k", certPem: "c" });
    const adulterado = { ...criptografado, authTag: Buffer.from(criptografado.authTag) };
    adulterado.authTag[0] = (adulterado.authTag[0] ?? 0) ^ 0xff;
    expect(() => decryptCertificadoPem(adulterado)).toThrow();
  });
});
