import { XMLParser } from "fast-xml-parser";

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

export interface CamposOficiaisNfse {
  readonly nNFSe?: string;
  readonly nDFSe?: string;
  readonly dhProc?: string;
  readonly verAplic?: string;
  readonly ambienteHomologacao?: boolean;
  readonly valorIss?: number;
  readonly aliquotaIss?: number;
  readonly valorLiquido?: number;
}

function numeroOpcional(v: unknown): number | undefined {
  if (v === undefined || v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function textoOpcional(v: unknown): string | undefined {
  if (v === undefined || v === null) return undefined;
  const s = String(v).trim();
  return s.length > 0 ? s : undefined;
}

/**
 * Extrai do XML da NFS-e autorizada só os campos que a Sefin calcula/atribui
 * e que não temos de outra forma (número oficial, protocolo, valores finais
 * de ISS). Propositalmente tolerante: se alguma estrutura vier diferente do
 * esperado, retorna os campos que conseguiu e omite o resto - nunca lança.
 * Os dados "de identidade" (prestador, tomador, descrição, valor bruto) vêm
 * do nosso próprio banco, não daqui.
 */
export function extrairCamposOficiais(xmlNfse: string): CamposOficiaisNfse {
  try {
    const parsed = parser.parse(xmlNfse) as Record<string, unknown>;
    const nfse = (parsed.NFSe ?? parsed) as Record<string, any>;
    const inf = nfse.infNFSe as Record<string, any> | undefined;
    if (!inf) return {};

    const dpsInf = inf.DPS?.infDPS as Record<string, any> | undefined;
    const valoresNfse = inf.valores as Record<string, any> | undefined;

    return {
      nNFSe: textoOpcional(inf.nNFSe),
      nDFSe: textoOpcional(inf.nDFSe),
      dhProc: textoOpcional(inf.dhProc),
      verAplic: textoOpcional(inf.verAplic),
      ambienteHomologacao: dpsInf?.tpAmb === "2" || dpsInf?.tpAmb === 2,
      valorIss: numeroOpcional(valoresNfse?.vISSQN),
      aliquotaIss: numeroOpcional(valoresNfse?.pAliqAplic),
      valorLiquido: numeroOpcional(valoresNfse?.vLiq),
    };
  } catch {
    return {};
  }
}
