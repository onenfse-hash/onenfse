import { describe, expect, it } from "vitest";
import { extrairCamposOficiais } from "./parse-nfse-xml";

const XML_EXEMPLO = `<?xml version="1.0" encoding="UTF-8"?>
<NFSe xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.02">
  <infNFSe Id="NFS12345">
    <chaveAcesso>330455722560714760001780000000000003261200001J9OK6</chaveAcesso>
    <nNFSe>123</nNFSe>
    <nDFSe>456</nDFSe>
    <dhProc>2026-12-01T12:00:05-03:00</dhProc>
    <verAplic>SefinNacional_1.8.0</verAplic>
    <valores>
      <vISSQN>50.00</vISSQN>
      <pAliqAplic>5.00</pAliqAplic>
      <vLiq>950.00</vLiq>
    </valores>
    <DPS>
      <infDPS Id="DPS123">
        <tpAmb>2</tpAmb>
      </infDPS>
    </DPS>
  </infNFSe>
</NFSe>`;

describe("extrairCamposOficiais", () => {
  it("extrai os campos oficiais de um XML de NFS-e valido", () => {
    const campos = extrairCamposOficiais(XML_EXEMPLO);
    expect(campos.nNFSe).toBe("123");
    expect(campos.nDFSe).toBe("456");
    expect(campos.dhProc).toBe("2026-12-01T12:00:05-03:00");
    expect(campos.verAplic).toBe("SefinNacional_1.8.0");
    expect(campos.valorIss).toBe(50);
    expect(campos.aliquotaIss).toBe(5);
    expect(campos.valorLiquido).toBe(950);
    expect(campos.ambienteHomologacao).toBe(true);
  });

  it("retorna objeto vazio para XML malformado, sem lancar excecao", () => {
    const campos = extrairCamposOficiais("isso nao e um XML valido <<<");
    expect(campos).toEqual({});
  });

  it("retorna objeto vazio quando infNFSe nao existe na estrutura", () => {
    const campos = extrairCamposOficiais("<raiz><outraCoisa>valor</outraCoisa></raiz>");
    expect(campos).toEqual({});
  });
});
