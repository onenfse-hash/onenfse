import type {
  FinalidadeNFSe,
  IndicadorDestinatario,
  IndicadorTotalTributos,
  OpcaoSimplesNacional,
  RegimeApuracaoSimplesNacional,
  RegimeEspecialTributacao,
  TipoAmbienteDps,
  TipoEmitenteDps,
  TipoRetISSQN,
  TipoTribISSQN,
} from "./enums";

// Tipos escopados ao MVP a partir do domínio real do DPS (InfDPS). Omitidos
// por ora: IBSCBS (Reforma Tributária), comExt/obra/atvEvento (exterior e
// construção civil), substituição e intermediário — reavaliar quando o
// produto precisar desses casos.

export type IdentificadorPessoa = { readonly CNPJ: string } | { readonly CPF: string };

export interface EnderecoNacional {
  readonly cMun: string;
  readonly CEP: string;
  readonly xLgr: string;
  readonly nro: string;
  readonly xCpl?: string;
  readonly xBairro: string;
}

export interface RegTrib {
  readonly opSimpNac: OpcaoSimplesNacional;
  readonly regApTribSN?: RegimeApuracaoSimplesNacional;
  readonly regEspTrib: RegimeEspecialTributacao;
}

export interface InfoPrestador {
  readonly identificador: IdentificadorPessoa;
  readonly IM?: string;
  readonly xNome?: string;
  readonly end?: EnderecoNacional;
  readonly regTrib: RegTrib;
}

export interface InfoPessoa {
  readonly identificador: IdentificadorPessoa;
  readonly xNome: string;
  readonly end?: EnderecoNacional;
  readonly email?: string;
}

export interface CServ {
  readonly cTribNac: string;
  readonly cTribMun?: string;
  readonly xDescServ: string;
  readonly cNBS?: string;
}

export interface Serv {
  readonly cLocPrestacao: string;
  readonly cServ: CServ;
}

export interface VServPrest {
  readonly vServ: number;
}

export interface VDescCondIncond {
  readonly vDescIncond?: number;
  readonly vDescCond?: number;
}

export interface TribMunicipal {
  readonly tribISSQN: TipoTribISSQN;
  readonly tpRetISSQN: TipoRetISSQN;
  readonly pAliq?: number;
}

export interface TribFederal {
  readonly vRetCP?: number;
  readonly vRetIRRF?: number;
  readonly vRetCSLL?: number;
}

export type TribTotal =
  | { readonly indTotTrib: IndicadorTotalTributos }
  | { readonly pTotTribSN: number };

export interface InfoTributacao {
  readonly tribMun: TribMunicipal;
  readonly tribFed?: TribFederal;
  readonly totTrib: TribTotal;
}

export interface InfoValores {
  readonly vServPrest: VServPrest;
  readonly vDescCondIncond?: VDescCondIncond;
  readonly trib: InfoTributacao;
}

export interface InfDPS {
  readonly Id: string;
  readonly tpAmb: TipoAmbienteDps;
  readonly dhEmi: Date;
  readonly verAplic: string;
  readonly serie: string;
  readonly nDPS: string;
  readonly dCompet: Date;
  readonly tpEmit: TipoEmitenteDps;
  /**
   * Leiaute 1.02 (NT 009), ainda não adotado pela produção real - CONFIRMADO
   * empiricamente em 2026-12-28 (E1235): o XSD oficial v1.01 (produção) não
   * tem finNFSe em infDPS (só existe dentro do bloco opcional IBSCBS/Reforma
   * Tributária). Omitir quando ambiente=producao - ver dps-builder.ts.
   */
  readonly finNFSe?: FinalidadeNFSe;
  readonly cLocEmi: string;
  readonly prest: InfoPrestador;
  readonly toma?: InfoPessoa;
  /** Leiaute 1.02 (NT 009) - mesma ressalva de finNFSe acima. */
  readonly indDest?: IndicadorDestinatario;
  readonly serv: Serv;
  readonly valores: InfoValores;
}

export interface DPS {
  readonly versao: string;
  readonly infDPS: InfDPS;
}
