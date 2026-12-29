import { describe, expect, it } from "vitest";
import { buildDpsXml } from "./build-xml";
import { buildDps } from "./dps-builder";
import { RegimeApuracaoSimplesNacional } from "./enums";

function montarDpsBase() {
  return {
    prestador: {
      cnpj: "56071476000178",
      razaoSocial: "Empresa Teste LTDA",
      codigoMunicipio: "3304557",
      regime: "lucro_presumido" as const,
    },
    tomador: { documento: "12345678901", nome: "Cliente Teste" },
    codigoTributacaoNacional: "010701",
    descricaoServico: "Servico de teste",
    valorServico: 1000,
    tributacao: {
      regime: "lucro_presumido" as const,
      issRetidoPeloTomador: false,
      aliquotaIss: 5,
    },
    serie: "1",
    numeroDps: "1",
    ambiente: "homologacao" as const,
    versaoAplicacao: "teste-0.0.1",
  };
}

describe("buildDpsXml", () => {
  it("usa o namespace e a declaracao XML oficiais", () => {
    const dps = buildDps({ ...montarDpsBase(), dataCompetencia: new Date(Date.UTC(2026, 11, 1)) });
    const xml = buildDpsXml(dps);
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    expect(xml).toContain('xmlns="http://www.sped.fazenda.gov.br/nfse"');
  });

  it("versao e 1.02 em homologacao e 1.01 em producao", () => {
    const homolog = buildDps({ ...montarDpsBase(), dataCompetencia: new Date(Date.UTC(2026, 11, 1)) });
    const producao = buildDps({
      ...montarDpsBase(),
      ambiente: "producao",
      dataCompetencia: new Date(Date.UTC(2026, 11, 1)),
    });
    expect(buildDpsXml(homolog)).toContain('versao="1.02"');
    expect(buildDpsXml(producao)).toContain('versao="1.01"');
  });

  it("nao emite xNome do prestador (proibido em emissao propria - E0121)", () => {
    const dps = buildDps({ ...montarDpsBase(), dataCompetencia: new Date(Date.UTC(2026, 11, 1)) });
    const xml = buildDpsXml(dps);
    // xNome do TOMADOR deve existir, mas o do PRESTADOR (dentro de <prest>) nao.
    const prestBlock = xml.match(/<prest>.*?<\/prest>/s)?.[0] ?? "";
    expect(prestBlock).not.toContain("xNome");
  });

  it("inclui finNFSe e indDest em infDPS (leiaute 1.02 - E1235/schema)", () => {
    const dps = buildDps({ ...montarDpsBase(), dataCompetencia: new Date(Date.UTC(2026, 11, 1)) });
    const xml = buildDpsXml(dps);
    expect(xml).toContain("<finNFSe>0</finNFSe>");
    expect(xml).toContain("<indDest>0</indDest>");
  });

  it("REGRESSAO: NAO emite finNFSe/indDest em producao - XSD oficial v1.01 nao tem esses campos em infDPS (E1235 real em 2026-12-28)", () => {
    const dps = buildDps({
      ...montarDpsBase(),
      ambiente: "producao",
      dataCompetencia: new Date(Date.UTC(2026, 11, 1)),
    });
    const xml = buildDpsXml(dps);
    expect(xml).not.toContain("finNFSe");
    expect(xml).not.toContain("indDest");
  });

  it("REGRESSAO: dhEmi tem uma margem de seguranca contra o relogio atrasado da Sefin (E0008)", () => {
    const antes = Date.now();
    const dps = buildDps({ ...montarDpsBase(), dataCompetencia: new Date(Date.UTC(2026, 11, 1)) });
    const depois = Date.now();

    const dhEmiTexto = buildDpsXml(dps).match(/<dhEmi>(.+?)<\/dhEmi>/)?.[1];
    if (!dhEmiTexto) throw new Error("dhEmi nao encontrado no XML gerado");
    const dhEmiMs = new Date(dhEmiTexto).getTime();

    // dhEmi deve ser ~2min antes de "agora", nao o instante exato de "agora".
    expect(antes - dhEmiMs).toBeGreaterThanOrEqual(2 * 60 * 1000 - 1000);
    expect(depois - dhEmiMs).toBeLessThanOrEqual(2 * 60 * 1000 + 5000);
  });

  it("REGRESSAO: dCompet nao deve vazar para o dia seguinte perto da virada UTC", () => {
    // Bug real corrigido: horario escolhido de propósito perto da virada do
    // dia em UTC (Brasilia = UTC-3), onde o erro aparecia.
    const dataCompetencia = new Date(Date.UTC(2026, 11, 1)); // 2026-12-01 00:00 UTC
    const dps = buildDps({ ...montarDpsBase(), dataCompetencia });
    const xml = buildDpsXml(dps);
    expect(xml).toContain("<dCompet>2026-12-01</dCompet>");
  });

  it("inclui cTribMun e cNBS quando informados, depois de xDescServ (ordem do XSD)", () => {
    const dps = buildDps({
      ...montarDpsBase(),
      codigoTributacaoMunicipal: "9999",
      codigoNBS: "123456",
      dataCompetencia: new Date(Date.UTC(2026, 11, 1)),
    });
    const xml = buildDpsXml(dps);
    const cServBlock = xml.match(/<cServ>.*?<\/cServ>/s)?.[0] ?? "";
    expect(cServBlock).toContain("<cTribMun>9999</cTribMun>");
    expect(cServBlock).toContain("<cNBS>123456</cNBS>");
    expect(cServBlock.indexOf("xDescServ")).toBeLessThan(cServBlock.indexOf("cNBS"));
  });

  it("regApTribSN configurado no prestador aparece em regTrib (Simples Nacional)", () => {
    const dps = buildDps({
      ...montarDpsBase(),
      prestador: {
        cnpj: "56071476000178",
        razaoSocial: "Empresa SN Teste",
        codigoMunicipio: "3304557",
        regime: "simples_nacional_me_epp",
        regApTribSN: RegimeApuracaoSimplesNacional.FederalPeloSNMunicipalFora,
      },
      tributacao: {
        regime: "simples_nacional_me_epp",
        issRetidoPeloTomador: false,
        percentualTotalTributosSN: 6,
      },
      dataCompetencia: new Date(Date.UTC(2026, 11, 1)),
    });
    expect(buildDpsXml(dps)).toContain("<regApTribSN>2</regApTribSN>");
  });

  it("campos obrigatorios do servico e valores aparecem corretamente", () => {
    const dps = buildDps({ ...montarDpsBase(), dataCompetencia: new Date(Date.UTC(2026, 11, 1)) });
    const xml = buildDpsXml(dps);
    expect(xml).toContain("<cTribNac>010701</cTribNac>");
    expect(xml).toContain("<vServ>1000</vServ>");
    expect(xml).toContain("<pAliq>5</pAliq>");
  });
});
