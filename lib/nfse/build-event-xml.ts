import { XMLBuilder } from "fast-xml-parser";
import { JustificativaCancelamento, TipoAmbienteDps } from "./enums";
import { buildEventoPedidoId } from "./event-id";
import type { IdentificadorPessoa } from "./types";

const NFSE_NS = "http://www.sped.fazenda.gov.br/nfse";
const TIPO_CANCELAMENTO = "101101";

/** Mesma margem de segurança contra o relógio atrasado da Sefin usada em dps-builder.ts (E0008). */
const MARGEM_RELOGIO_SEFIN_MS = 2 * 60 * 1000;

/**
 * CONFIRMADO empiricamente em 2026-12-26 (mesmo padrão da DPS): a Produção
 * Restrita rejeita pedRegEvento versao="1.01" com E1235 (TVerNFSe Pattern) -
 * precisa ser "1.02". Produção real ainda não testada para eventos - segue a
 * mesma suposição da DPS (produção = "1.01") até prova em contrário.
 */
function versaoEventoPara(tpAmb: TipoAmbienteDps): string {
  return tpAmb === TipoAmbienteDps.Homologacao ? "1.02" : "1.01";
}

const builder = new XMLBuilder({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  suppressEmptyNode: true,
});

export interface BuildCancelamentoXmlParams {
  readonly chaveAcesso: string;
  readonly autor: IdentificadorPessoa;
  readonly cMotivo: JustificativaCancelamento;
  readonly xMotivo: string;
  readonly tpAmb: TipoAmbienteDps;
  readonly verAplic: string;
  readonly dhEvento?: Date;
}

// TSMotivo (per Manual do Contribuinte): 15 a 255 caracteres.
export function validarMotivoCancelamento(xMotivo: string): void {
  const len = xMotivo.trim().length;
  if (len < 15 || len > 255) {
    throw new Error(`O motivo do cancelamento deve ter entre 15 e 255 caracteres (atual: ${len}).`);
  }
}

export function buildCancelamentoXml(params: BuildCancelamentoXmlParams): string {
  if (params.cMotivo === JustificativaCancelamento.Outros) {
    validarMotivoCancelamento(params.xMotivo);
  }

  const id = buildEventoPedidoId({ chaveAcesso: params.chaveAcesso, tipoEvento: TIPO_CANCELAMENTO });
  const autor = "CNPJ" in params.autor ? { CNPJAutor: params.autor.CNPJ } : { CPFAutor: params.autor.CPF };

  const root = {
    pedRegEvento: {
      "@_xmlns": NFSE_NS,
      "@_versao": versaoEventoPara(params.tpAmb),
      infPedReg: {
        "@_Id": id,
        tpAmb: params.tpAmb,
        verAplic: params.verAplic,
        dhEvento: formatDateTime(params.dhEvento ?? new Date(Date.now() - MARGEM_RELOGIO_SEFIN_MS)),
        ...autor,
        chNFSe: params.chaveAcesso,
        e101101: {
          xDesc: "Cancelamento de NFS-e",
          cMotivo: params.cMotivo,
          xMotivo: params.xMotivo,
        },
      },
    },
  };

  return `<?xml version="1.0" encoding="UTF-8"?>${builder.build(root) as string}`;
}

// Mesma regra de formatação de dhEmi/dhEvento usada em build-xml.ts.
function formatDateTime(d: Date): string {
  const brt = new Date(d.getTime() - 3 * 60 * 60 * 1000);
  return `${brt.toISOString().slice(0, 19)}-03:00`;
}
