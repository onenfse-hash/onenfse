import { describe, expect, it } from "vitest";
import { AdnClient, ChaveAcessoInvalidaError } from "./adn-client";

// Certificado fake só pra satisfazer o construtor - nenhum destes testes
// chega a abrir conexão de rede (falham na validação do formato antes disso).
const CERT_FAKE = { keyPem: "fake", certPem: "fake" };

describe("AdnClient.baixarDanfse - validação de chave de acesso", () => {
  it("REGRESSAO: aceita uma chave de acesso real recebida da Sefin (50 chars)", async () => {
    // Bug real: o regex copiado de uma referência externa assumia blocos de
    // 6+14+30 dígitos e rejeitava essa chave de verdade (município tem 7
    // dígitos, não 6). Testamos indiretamente: se a chave passasse na
    // validação, o próximo passo seria tentar uma conexão de rede (que falha
    // aqui, sem mTLS real) - diferente do erro de formato, que é síncrono e
    // imediato.
    const client = new AdnClient({ ambiente: "homologacao", certificate: CERT_FAKE });
    const chaveReal = "330455722560714760001780000000000003261200001J9OK6";
    expect(chaveReal).toHaveLength(50);
    await expect(client.baixarDanfse(chaveReal)).rejects.not.toBeInstanceOf(
      ChaveAcessoInvalidaError,
    );
  });

  it("rejeita chave com comprimento errado", async () => {
    const client = new AdnClient({ ambiente: "homologacao", certificate: CERT_FAKE });
    await expect(client.baixarDanfse("123")).rejects.toBeInstanceOf(ChaveAcessoInvalidaError);
  });

  it("rejeita chave com caractere minusculo", async () => {
    const client = new AdnClient({ ambiente: "homologacao", certificate: CERT_FAKE });
    const chaveMinuscula = "330455722560714760001780000000000003261200001j9ok6";
    await expect(client.baixarDanfse(chaveMinuscula)).rejects.toBeInstanceOf(
      ChaveAcessoInvalidaError,
    );
  });
});
