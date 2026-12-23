import { describe, expect, it } from "vitest";
import { buildDpsId } from "./dps-id";

describe("buildDpsId", () => {
  it("monta o Id para CNPJ alfanumerico", () => {
    const id = buildDpsId({
      cLocEmi: "3304557",
      tipoInsc: "CNPJ",
      inscricaoFederal: "56071476000178",
      serie: "1",
      nDPS: "11",
    });
    expect(id).toBe("DPS330455725607147600017800001000000000000011");
    expect(id).toHaveLength(45);
  });

  it("zero-preenche a serie (5 digitos) e o nDPS (15 digitos)", () => {
    const id = buildDpsId({
      cLocEmi: "3550308",
      tipoInsc: "CNPJ",
      inscricaoFederal: "12345678000195",
      serie: "7",
      nDPS: "42",
    });
    expect(id).toBe("DPS355030821234567800019500007000000000000042");
  });

  it("zero-preenche o CPF (14 posicoes) e usa digito de tipo 1", () => {
    const id = buildDpsId({
      cLocEmi: "3550308",
      tipoInsc: "CPF",
      inscricaoFederal: "12345678901",
      serie: "1",
      nDPS: "1",
    });
    expect(id).toHaveLength(45);
    expect(id.slice(0, 10)).toBe("DPS3550308");
    expect(id.slice(10, 11)).toBe("1"); // digito de tipo para CPF
    expect(id.slice(11, 25)).toBe("00012345678901"); // CPF com padStart(14)
    expect(id.slice(25, 30)).toBe("00001"); // serie
    expect(id.slice(30)).toBe("000000000000001"); // nDPS
  });

  it("rejeita cLocEmi fora do padrao de 7 digitos", () => {
    expect(() =>
      buildDpsId({ cLocEmi: "123", tipoInsc: "CNPJ", inscricaoFederal: "56071476000178", serie: "1", nDPS: "1" }),
    ).toThrow(/cLocEmi/);
  });

  it("rejeita CNPJ com menos de 14 caracteres", () => {
    expect(() =>
      buildDpsId({ cLocEmi: "3550308", tipoInsc: "CNPJ", inscricaoFederal: "123", serie: "1", nDPS: "1" }),
    ).toThrow(/CNPJ/);
  });

  it("rejeita nDPS com zero a esquerda", () => {
    expect(() =>
      buildDpsId({ cLocEmi: "3550308", tipoInsc: "CNPJ", inscricaoFederal: "56071476000178", serie: "1", nDPS: "01" }),
    ).toThrow(/nDPS/);
  });

  it("rejeita serie de 5 digitos acima de 89999", () => {
    expect(() =>
      buildDpsId({
        cLocEmi: "3550308",
        tipoInsc: "CNPJ",
        inscricaoFederal: "56071476000178",
        serie: "90000",
        nDPS: "1",
      }),
    ).toThrow(/[Ss]érie/);
  });
});
