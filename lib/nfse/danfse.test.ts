import { describe, expect, it } from "vitest";
import { gerarDanfsePdf } from "./danfse";

describe("gerarDanfsePdf", () => {
  it("gera um PDF valido com os dados minimos", async () => {
    const pdf = await gerarDanfsePdf({
      chaveAcesso: "330455722560714760001780000000000003261200001J9OK6",
      ambiente: "homologacao",
      prestadorNome: "Empresa Teste LTDA",
      prestadorDocumento: "56071476000178",
      prestadorIM: "15780061",
      tomadorNome: "Cliente Teste",
      tomadorDocumento: "12345678901",
      descricaoServico: "Servico de teste",
      codigoTributacaoNacional: "010701",
      valorServico: 1000,
      dataEmissao: new Date("2026-12-01T12:00:00Z"),
      oficial: {
        nNFSe: "123",
        nDFSe: "456",
        dhProc: "2026-12-01T12:00:05-03:00",
        verAplic: "SefinNacional_1.8.0",
        valorIss: 50,
        aliquotaIss: 5,
        valorLiquido: 950,
      },
    });

    expect(pdf.length).toBeGreaterThan(1000);
    expect(pdf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });

  it("nao quebra quando os campos oficiais estao vazios (XML nao parseavel)", async () => {
    const pdf = await gerarDanfsePdf({
      chaveAcesso: "330455722560714760001780000000000003261200001J9OK6",
      ambiente: "producao",
      prestadorNome: "Empresa Teste LTDA",
      prestadorDocumento: "56071476000178",
      descricaoServico: "Servico de teste",
      codigoTributacaoNacional: "010701",
      valorServico: 500,
      dataEmissao: new Date(),
      oficial: {},
    });

    expect(pdf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });
});
