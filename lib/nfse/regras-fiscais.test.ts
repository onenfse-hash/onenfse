import { describe, expect, it } from "vitest";
import {
  OpcaoSimplesNacional,
  RegimeApuracaoSimplesNacional,
  RegimeEspecialTributacao,
} from "./enums";
import { montarRegTrib, montarTributacao } from "./regras-fiscais";

describe("montarRegTrib", () => {
  const PADRAO = RegimeApuracaoSimplesNacional.FederalEMunicipalPeloSN;

  it("MEI: opSimpNac=Mei, regApTribSN preenchido", () => {
    const r = montarRegTrib("simples_nacional_mei", PADRAO);
    expect(r.opSimpNac).toBe(OpcaoSimplesNacional.Mei);
    expect(r.regApTribSN).toBe(RegimeApuracaoSimplesNacional.FederalEMunicipalPeloSN);
    expect(r.regEspTrib).toBe(RegimeEspecialTributacao.Nenhum);
  });

  it("ME/EPP: opSimpNac=MeEpp, regApTribSN reflete o valor passado", () => {
    const r = montarRegTrib("simples_nacional_me_epp", RegimeApuracaoSimplesNacional.FederalPeloSNMunicipalFora);
    expect(r.opSimpNac).toBe(OpcaoSimplesNacional.MeEpp);
    expect(r.regApTribSN).toBe(RegimeApuracaoSimplesNacional.FederalPeloSNMunicipalFora);
  });

  it("Autonomo: regEspTrib=ProfissionalAutonomo, NaoOptante, ignora regApTribSN", () => {
    const r = montarRegTrib("autonomo", PADRAO);
    expect(r.opSimpNac).toBe(OpcaoSimplesNacional.NaoOptante);
    expect(r.regEspTrib).toBe(RegimeEspecialTributacao.ProfissionalAutonomo);
    expect(r.regApTribSN).toBeUndefined();
  });

  it("Lucro Presumido e Real: NaoOptante, regEspTrib Nenhum", () => {
    for (const regime of ["lucro_presumido", "lucro_real"] as const) {
      const r = montarRegTrib(regime, PADRAO);
      expect(r.opSimpNac).toBe(OpcaoSimplesNacional.NaoOptante);
      expect(r.regEspTrib).toBe(RegimeEspecialTributacao.Nenhum);
    }
  });
});

describe("montarTributacao", () => {
  it("Simples Nacional sem percentualTotalTributosSN lanca erro claro", () => {
    expect(() =>
      montarTributacao({ regime: "simples_nacional_me_epp", issRetidoPeloTomador: false }),
    ).toThrow(/percentualTotalTributosSN/);
  });

  it("Simples Nacional com percentual monta pTotTribSN e omite pAliq", () => {
    const trib = montarTributacao({
      regime: "simples_nacional_me_epp",
      issRetidoPeloTomador: false,
      percentualTotalTributosSN: 6,
    });
    expect(trib.totTrib).toEqual({ pTotTribSN: 6 });
    expect(trib.tribMun.pAliq).toBeUndefined();
  });

  it("MEI com aliquotaIss informada lanca erro (ja embutida no DAS-MEI)", () => {
    expect(() =>
      montarTributacao({
        regime: "simples_nacional_mei",
        issRetidoPeloTomador: false,
        percentualTotalTributosSN: 6,
        aliquotaIss: 5,
      }),
    ).toThrow(/MEI/);
  });

  it("fora do Simples sem aliquotaIss lanca erro claro", () => {
    expect(() => montarTributacao({ regime: "lucro_presumido", issRetidoPeloTomador: false })).toThrow(
      /[Aa]líquota/,
    );
  });

  it("fora do Simples com aliquotaIss monta pAliq e indTotTrib", () => {
    const trib = montarTributacao({
      regime: "lucro_presumido",
      issRetidoPeloTomador: false,
      aliquotaIss: 5,
    });
    expect(trib.tribMun.pAliq).toBe(5);
    expect(trib.totTrib).toEqual({ indTotTrib: expect.any(String) });
  });

  it("issRetidoPeloTomador=true reflete em tpRetISSQN", () => {
    const trib = montarTributacao({
      regime: "lucro_presumido",
      issRetidoPeloTomador: true,
      aliquotaIss: 5,
    });
    expect(trib.tribMun.tpRetISSQN).not.toBe(
      montarTributacao({ regime: "lucro_presumido", issRetidoPeloTomador: false, aliquotaIss: 5 }).tribMun
        .tpRetISSQN,
    );
  });
});
