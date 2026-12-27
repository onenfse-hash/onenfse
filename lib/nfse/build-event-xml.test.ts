import { describe, expect, it } from "vitest";
import { buildCancelamentoXml, validarMotivoCancelamento } from "./build-event-xml";
import { JustificativaCancelamento, TipoAmbienteDps } from "./enums";

const CHAVE_REAL = "330455722560714760001780000000000003261200001J9OK6";

describe("validarMotivoCancelamento", () => {
  it("aceita motivo com 15 a 255 caracteres", () => {
    expect(() => validarMotivoCancelamento("a".repeat(15))).not.toThrow();
    expect(() => validarMotivoCancelamento("a".repeat(255))).not.toThrow();
  });

  it("rejeita motivo curto demais", () => {
    expect(() => validarMotivoCancelamento("curto")).toThrow();
  });

  it("rejeita motivo longo demais", () => {
    expect(() => validarMotivoCancelamento("a".repeat(256))).toThrow();
  });
});

describe("buildCancelamentoXml", () => {
  it("monta o XML com namespace, versao e elemento e101101", () => {
    const xml = buildCancelamentoXml({
      chaveAcesso: CHAVE_REAL,
      autor: { CNPJ: "56071476000178" },
      cMotivo: JustificativaCancelamento.ServicoNaoPrestado,
      xMotivo: "Servico nao foi prestado ao cliente",
      tpAmb: TipoAmbienteDps.Homologacao,
      verAplic: "onenfse-0.1.0",
    });

    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    expect(xml).toContain('xmlns="http://www.sped.fazenda.gov.br/nfse"');
    // REGRESSAO: confirmado em 2026-12-26 contra a Sefin real (E1235) - em
    // homologacao tem que ser 1.02, nao 1.01 como a referencia original.
    expect(xml).toContain('versao="1.02"');
    expect(xml).toContain(`<chNFSe>${CHAVE_REAL}</chNFSe>`);
    expect(xml).toContain("<CNPJAutor>56071476000178</CNPJAutor>");
    expect(xml).toContain("<cMotivo>2</cMotivo>");
    expect(xml).toContain(`Id="PRE${CHAVE_REAL}101101"`);
    expect(xml).not.toContain("nPedRegEvento"); // removido por NT recente - nao incluir
  });

  it("cMotivo=Outros exige xMotivo valido (>=15 chars)", () => {
    expect(() =>
      buildCancelamentoXml({
        chaveAcesso: CHAVE_REAL,
        autor: { CNPJ: "56071476000178" },
        cMotivo: JustificativaCancelamento.Outros,
        xMotivo: "curto",
        tpAmb: TipoAmbienteDps.Homologacao,
        verAplic: "onenfse-0.1.0",
      }),
    ).toThrow();
  });
});
