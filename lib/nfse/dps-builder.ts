import { buildDpsId } from "./dps-id";
import { TipoAmbienteDps, TipoEmitenteDps } from "./enums";
import { montarRegTrib, montarTributacao, type DadosTributacaoInput, type RegimeTributario } from "./regras-fiscais";
import type { DPS, IdentificadorPessoa, InfoPessoa, InfoPrestador, VDescCondIncond } from "./types";

export interface PrestadorInput {
  readonly cnpj: string;
  readonly inscricaoMunicipal: string;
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

  const prest: InfoPrestador = {
    identificador: { CNPJ: cnpjPrestador },
    IM: params.prestador.inscricaoMunicipal,
    xNome: params.prestador.razaoSocial,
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
    versao: "1.01",
    infDPS: {
      Id: id,
      tpAmb: params.ambiente === "producao" ? TipoAmbienteDps.Producao : TipoAmbienteDps.Homologacao,
      dhEmi: new Date(),
      verAplic: params.versaoAplicacao,
      serie: params.serie,
      nDPS: params.numeroDps,
      dCompet: params.dataCompetencia,
      tpEmit: TipoEmitenteDps.Prestador,
      cLocEmi: params.prestador.codigoMunicipio,
      prest,
      ...(toma ? { toma } : {}),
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
