import { buildDps } from "../lib/nfse/dps-builder";
import { buildDpsXml } from "../lib/nfse/build-xml";
import { IndicadorTotalTributos } from "../lib/nfse/enums";

const dps = buildDps({
  prestador: {
    cnpj: "12345678000195",
    inscricaoMunicipal: "123456",
    razaoSocial: "One Act Tecnologia LTDA",
    codigoMunicipio: "3550308",
    regime: "lucro_presumido",
  },
  tomador: {
    documento: "98765432000199",
    nome: "Cliente Exemplo LTDA",
    email: "financeiro@clienteexemplo.com.br",
  },
  codigoTributacaoNacional: "010701",
  descricaoServico: "Desenvolvimento de sistema sob encomenda",
  valorServico: 5000,
  tributacao: {
    regime: "lucro_presumido",
    issRetidoPeloTomador: false,
    aliquotaIss: 5,
    totTrib: { indTotTrib: IndicadorTotalTributos.Nao },
  },
  dataCompetencia: new Date("2026-12-01"),
  serie: "1",
  numeroDps: "1",
  ambiente: "homologacao",
  versaoAplicacao: "onenfse-0.1.0",
});

console.log("Id gerado:", dps.infDPS.Id);
console.log();
console.log(buildDpsXml(dps));
