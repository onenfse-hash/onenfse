import { buildDpsId } from "./dps-id";
import { FinalidadeNFSe, IndicadorDestinatario, TipoAmbienteDps, TipoEmitenteDps } from "./enums";
import { montarRegTrib, montarTributacao, type DadosTributacaoInput, type RegimeTributario } from "./regras-fiscais";
import type { DPS, IdentificadorPessoa, InfoPessoa, InfoPrestador, VDescCondIncond } from "./types";

/**
 * Valor de `DPS/@versao` (TVerNFSe). CONFIRMADO empiricamente em 2026-12-22:
 * a Produção Restrita (homologação) rejeita "1.01" com E1235 ("Falha no
 * esquema XML do DF-e... Pattern constraint failed") - ela já migrou para o
 * leiaute 1.02 da NT SE/CGNFS-e 009 (XSD de 2026-12-08). Produção (ambiente
 * real) aparentemente ainda está em 1.01 nesta mesma data - mas isso é uma
 * transição ativa do governo, então RE-VERIFIQUE antes de emitir em
 * produção (pode já ter mudado quando você ler isto).
 */
function versaoDpsPara(ambiente: "homologacao" | "producao"): string {
  return ambiente === "homologacao" ? "1.02" : "1.01";
}

export interface PrestadorInput {
  readonly cnpj: string;
  /**
   * CONFIRMADO empiricamente em 2026-12-22 (E0120): opcional de propósito -
   * municípios sem complemento cadastral registrado no CNC NFS-e nacional
   * REJEITAM a DPS se IM vier preenchido. Não dá pra inferir isso aqui; quem
   * chama precisa saber se o município do prestador exige ou proíbe o envio.
   */
  readonly inscricaoMunicipal?: string;
  readonly razaoSocial: string;
  readonly codigoMunicipio: string;
  readonly regime: RegimeTributario;
}

export interface TomadorInput {
  readonly documento: string;
  readonly nome: string;
  readonly email?: string;
}

export interface BuildDpsParams {
  readonly prestador: PrestadorInput;
  readonly tomador?: TomadorInput;
  readonly codigoTributacaoNacional: string;
  readonly descricaoServico: string;
  readonly codigoMunicipioPrestacao?: string;
  readonly valorServico: number;
  readonly valorDesconto?: number;
  readonly tributacao: DadosTributacaoInput;
  readonly dataCompetencia: Date;
  readonly serie: string;
  readonly numeroDps: string;
  readonly ambiente: "homologacao" | "producao";
  readonly versaoAplicacao: string;
}

function identificarDocumento(documento: string): IdentificadorPessoa {
  const limpo = documento.toUpperCase().replace(/[^0-9A-Z]/g, "");
  return limpo.length === 11 ? { CPF: limpo } : { CNPJ: limpo };
}

export function buildDps(params: BuildDpsParams): DPS {
  const cnpjPrestador = params.prestador.cnpj.toUpperCase().replace(/[^0-9A-Z]/g, "");

  const id = buildDpsId({
    cLocEmi: params.prestador.codigoMunicipio,
    tipoInsc: "CNPJ",
    inscricaoFederal: cnpjPrestador,
    serie: params.serie,
    nDPS: params.numeroDps,
  });

  // CONFIRMADO empiricamente em 2026-12-22 (E0121): xNome do prestador NÃO
  // pode ser enviado quando tpEmit=Prestador (emissão própria, único caso
  // que montamos hoje - o sistema já identifica o prestador pelo CNPJ).
  // Se algum dia suportarmos emissão por Tomador/Intermediário (tpEmit
  // diferente), xNome provavelmente passa a ser exigido - reavaliar então.
  const prest: InfoPrestador = {
    identificador: { CNPJ: cnpjPrestador },
    ...(params.prestador.inscricaoMunicipal ? { IM: params.prestador.inscricaoMunicipal } : {}),
    regTrib: montarRegTrib(params.prestador.regime),
  };

  const toma: InfoPessoa | undefined = params.tomador
    ? {
        identificador: identificarDocumento(params.tomador.documento),
        xNome: params.tomador.nome,
        ...(params.tomador.email ? { email: params.tomador.email } : {}),
      }
    : undefined;

  const vDescCondIncond: VDescCondIncond | undefined = params.valorDesconto
    ? { vDescIncond: params.valorDesconto }
    : undefined;

  return {
    versao: versaoDpsPara(params.ambiente),
    infDPS: {
      Id: id,
      tpAmb: params.ambiente === "producao" ? TipoAmbienteDps.Producao : TipoAmbienteDps.Homologacao,
      dhEmi: new Date(),
      verAplic: params.versaoAplicacao,
      serie: params.serie,
      nDPS: params.numeroDps,
      dCompet: params.dataCompetencia,
      tpEmit: TipoEmitenteDps.Prestador,
      finNFSe: FinalidadeNFSe.Regular,
      cLocEmi: params.prestador.codigoMunicipio,
      prest,
      ...(toma ? { toma } : {}),
      // TODO: quando não houver tomador, revisar se TomadorEhDestinatario
      // ainda é o valor certo, ou se precisa de "dest" próprio (Reforma
      // Tributária) - não confirmado empiricamente ainda.
      indDest: IndicadorDestinatario.TomadorEhDestinatario,
      serv: {
        cLocPrestacao: params.codigoMunicipioPrestacao ?? params.prestador.codigoMunicipio,
        cServ: {
          cTribNac: params.codigoTributacaoNacional,
          xDescServ: params.descricaoServico,
        },
      },
      valores: {
        vServPrest: { vServ: params.valorServico },
        ...(vDescCondIncond ? { vDescCondIncond } : {}),
        trib: montarTributacao(params.tributacao),
      },
    },
  };
}
