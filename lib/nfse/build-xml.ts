import { XMLBuilder } from "fast-xml-parser";
import type {
  CServ,
  DPS,
  EnderecoNacional,
  IdentificadorPessoa,
  InfDPS,
  InfoPessoa,
  InfoPrestador,
  InfoTributacao,
  InfoValores,
  RegTrib,
  Serv,
  TribFederal,
  TribMunicipal,
  TribTotal,
  VDescCondIncond,
  VServPrest,
} from "./types";

// Namespace e ordem dos elementos per Manual do Contribuinte - Sistema
// Nacional NFS-e (RTC v1.01). Ordem importa para validação contra o XSD.
const NFSE_NS = "http://www.sped.fazenda.gov.br/nfse";

const builder = new XMLBuilder({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  suppressEmptyNode: true,
});

export function buildDpsXml(dps: DPS): string {
  const root = {
    DPS: {
      "@_xmlns": NFSE_NS,
      "@_versao": dps.versao,
      infDPS: buildInfDPS(dps.infDPS),
    },
  };

  return `<?xml version="1.0" encoding="UTF-8"?>${builder.build(root) as string}`;
}

function buildInfDPS(inf: InfDPS): object {
  return {
    "@_Id": inf.Id,
    tpAmb: inf.tpAmb,
    dhEmi: formatDateTime(inf.dhEmi),
    verAplic: inf.verAplic,
    serie: inf.serie,
    nDPS: inf.nDPS,
    dCompet: formatDate(inf.dCompet),
    tpEmit: inf.tpEmit,
    ...onlyDefined("finNFSe", inf.finNFSe),
    cLocEmi: inf.cLocEmi,
    prest: buildInfoPrestador(inf.prest),
    ...onlyDefined("toma", inf.toma && buildInfoPessoa(inf.toma)),
    ...onlyDefined("indDest", inf.indDest),
    serv: buildServ(inf.serv),
    valores: buildInfoValores(inf.valores),
  };
}

function buildIdentificador(id: IdentificadorPessoa): object {
  return "CNPJ" in id ? { CNPJ: id.CNPJ } : { CPF: id.CPF };
}

function buildEndereco(e: EnderecoNacional): object {
  return {
    endNac: { cMun: e.cMun, CEP: e.CEP },
    xLgr: e.xLgr,
    nro: e.nro,
    ...onlyDefined("xCpl", e.xCpl),
    xBairro: e.xBairro,
  };
}

function buildRegTrib(r: RegTrib): object {
  return {
    opSimpNac: r.opSimpNac,
    ...onlyDefined("regApTribSN", r.regApTribSN),
    regEspTrib: r.regEspTrib,
  };
}

function buildInfoPrestador(p: InfoPrestador): object {
  return {
    ...buildIdentificador(p.identificador),
    ...onlyDefined("IM", p.IM),
    ...onlyDefined("xNome", p.xNome),
    ...onlyDefined("end", p.end && buildEndereco(p.end)),
    regTrib: buildRegTrib(p.regTrib),
  };
}

function buildInfoPessoa(p: InfoPessoa): object {
  return {
    ...buildIdentificador(p.identificador),
    xNome: p.xNome,
    ...onlyDefined("end", p.end && buildEndereco(p.end)),
    ...onlyDefined("email", p.email),
  };
}

function buildServ(s: Serv): object {
  return {
    locPrest: { cLocPrestacao: s.cLocPrestacao },
    cServ: buildCServ(s.cServ),
  };
}

function buildCServ(c: CServ): object {
  return {
    cTribNac: c.cTribNac,
    ...onlyDefined("cTribMun", c.cTribMun),
    xDescServ: c.xDescServ,
    ...onlyDefined("cNBS", c.cNBS),
  };
}

function buildVServPrest(v: VServPrest): object {
  return { vServ: formatDecimal(v.vServ) };
}

function buildVDescCondIncond(v: VDescCondIncond): object {
  return {
    ...onlyDefined("vDescIncond", formatOptionalDecimal(v.vDescIncond)),
    ...onlyDefined("vDescCond", formatOptionalDecimal(v.vDescCond)),
  };
}

function buildTribMunicipal(t: TribMunicipal): object {
  return {
    tribISSQN: t.tribISSQN,
    tpRetISSQN: t.tpRetISSQN,
    ...onlyDefined("pAliq", formatOptionalDecimal(t.pAliq)),
  };
}

function buildTribFederal(f: TribFederal): object {
  return {
    ...onlyDefined("vRetCP", formatOptionalDecimal(f.vRetCP)),
    ...onlyDefined("vRetIRRF", formatOptionalDecimal(f.vRetIRRF)),
    ...onlyDefined("vRetCSLL", formatOptionalDecimal(f.vRetCSLL)),
  };
}

function buildTribTotal(t: TribTotal): object {
  if ("indTotTrib" in t) return { indTotTrib: t.indTotTrib };
  return { pTotTribSN: formatDecimal(t.pTotTribSN) };
}

function buildInfoTributacao(t: InfoTributacao): object {
  return {
    tribMun: buildTribMunicipal(t.tribMun),
    ...onlyDefined("tribFed", t.tribFed && buildTribFederal(t.tribFed)),
    totTrib: buildTribTotal(t.totTrib),
  };
}

function buildInfoValores(v: InfoValores): object {
  return {
    vServPrest: buildVServPrest(v.vServPrest),
    ...onlyDefined(
      "vDescCondIncond",
      v.vDescCondIncond && buildVDescCondIncond(v.vDescCondIncond),
    ),
    trib: buildInfoTributacao(v.trib),
  };
}

// Datas no fuso de Brasília (-03:00), per TSData/TSDataHora do manual.
function formatDateTime(d: Date): string {
  return `${toBrt(d).toISOString().slice(0, 19)}-03:00`;
}

// Campo "date-only" (ex.: dCompet): sem componente de hora, então NÃO
// aplicamos o deslocamento de fuso usado em dhEmi — o chamador deve construir
// a data pelos componentes de calendário (ex.: `new Date(Date.UTC(ano, mes, dia))`
// ou `new Date("AAAA-MM-DD")`), e lemos os campos UTC diretamente. Aplicar o
// deslocamento de -03:00 aqui subtraía um dia do valor pretendido.
function formatDate(d: Date): string {
  const ano = d.getUTCFullYear();
  const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(d.getUTCDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

function toBrt(d: Date): Date {
  return new Date(d.getTime() - 3 * 60 * 60 * 1000);
}

// TSDecV2: inteiro ("0", "42") ou exatamente duas casas decimais ("51.60").
function formatDecimal(n: number): string {
  if (!Number.isFinite(n) || n < 0 || n >= 1e21) {
    throw new Error(`Valor decimal inválido para o XML: ${n}`);
  }
  return Number.isInteger(n) ? n.toString() : n.toFixed(2);
}

function formatOptionalDecimal(n: number | undefined): string | undefined {
  return n === undefined ? undefined : formatDecimal(n);
}

function onlyDefined<K extends string, V>(
  key: K,
  value: V | undefined,
): { readonly [P in K]?: V } {
  return value === undefined ? ({} as never) : ({ [key]: value } as never);
}
