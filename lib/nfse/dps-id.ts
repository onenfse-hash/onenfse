// Formato do Id per Manual do Contribuinte (infDPS/@Id):
// "DPS" + cLocEmi(7) + digitoTipoInsc(1) + inscricaoFederal(14, zero-padded à
// esquerda se CPF) + serie(5, zero-padded) + nDPS(15, zero-padded).

export type TipoInscricaoEmitente = "CNPJ" | "CPF";

export interface BuildDpsIdParams {
  readonly cLocEmi: string;
  readonly tipoInsc: TipoInscricaoEmitente;
  readonly inscricaoFederal: string;
  readonly serie: string;
  readonly nDPS: string;
}

const REGEX_COD_MUN = /^\d{7}$/;
// CNPJ alfanumérico (IN RFB 2.229/2024): [0-9A-Z]{14}.
const REGEX_CNPJ = /^[0-9A-Z]{14}$/;
const REGEX_CPF = /^\d{11}$/;
const REGEX_SERIE = /^(?:[0-9]{1,4}|[0-8][0-9]{4})$/;
const REGEX_NDPS = /^[1-9]\d{0,14}$/;

export function buildDpsId(params: BuildDpsIdParams): string {
  const { cLocEmi, tipoInsc, inscricaoFederal, serie, nDPS } = params;

  if (!REGEX_COD_MUN.test(cLocEmi)) {
    throw new Error(`cLocEmi inválido (${cLocEmi}): deve conter exatamente 7 dígitos.`);
  }

  let inscFormatted: string;
  let digitoTipo: "1" | "2";
  if (tipoInsc === "CNPJ") {
    if (!REGEX_CNPJ.test(inscricaoFederal)) {
      throw new Error(
        `CNPJ inválido (${inscricaoFederal}): deve conter 14 caracteres alfanuméricos maiúsculos.`,
      );
    }
    digitoTipo = "2";
    inscFormatted = inscricaoFederal;
  } else {
    if (!REGEX_CPF.test(inscricaoFederal)) {
      throw new Error(`CPF inválido (${inscricaoFederal}): deve conter 11 dígitos.`);
    }
    digitoTipo = "1";
    inscFormatted = inscricaoFederal.padStart(14, "0");
  }

  if (!REGEX_SERIE.test(serie)) {
    throw new Error(`Série inválida (${serie}): 1 a 5 dígitos, máximo 89999.`);
  }
  if (!REGEX_NDPS.test(nDPS)) {
    throw new Error(`nDPS inválido (${nDPS}): 1 a 15 dígitos, sem zero à esquerda.`);
  }

  return `DPS${cLocEmi}${digitoTipo}${inscFormatted}${serie.padStart(5, "0")}${nDPS.padStart(15, "0")}`;
}
