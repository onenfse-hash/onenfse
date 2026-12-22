import {
  OpcaoSimplesNacional,
  RegimeEspecialTributacao,
  TipoRetISSQN,
  TipoTribISSQN,
} from "./enums";
import type { InfoTributacao, RegTrib, TribFederal, TribTotal } from "./types";

// Mapeamento regime -> RegTrib/InfoTributacao. Estrutura (quais campos
// existem) está confirmada contra o Manual do Contribuinte; os VALORES de
// negócio (quando reter ISS, qual indicador de total de tributos usar) são
// decisão fiscal do Roberto antes de produção — não inventados aqui.
export type RegimeTributario =
  | "simples_nacional_mei"
  | "simples_nacional_me_epp"
  | "lucro_presumido"
  | "lucro_real"
  | "autonomo";

export function montarRegTrib(regime: RegimeTributario): RegTrib {
  switch (regime) {
    case "simples_nacional_mei":
      return { opSimpNac: OpcaoSimplesNacional.Mei, regEspTrib: RegimeEspecialTributacao.Nenhum };
    case "simples_nacional_me_epp":
      return {
        opSimpNac: OpcaoSimplesNacional.MeEpp,
        regEspTrib: RegimeEspecialTributacao.Nenhum,
      };
    case "autonomo":
      return {
        opSimpNac: OpcaoSimplesNacional.NaoOptante,
        regEspTrib: RegimeEspecialTributacao.ProfissionalAutonomo,
      };
    case "lucro_presumido":
    case "lucro_real":
      return {
        opSimpNac: OpcaoSimplesNacional.NaoOptante,
        regEspTrib: RegimeEspecialTributacao.Nenhum,
      };
  }
}

export interface DadosTributacaoInput {
  readonly regime: RegimeTributario;
  readonly issRetidoPeloTomador: boolean;
  /** Obrigatória fora do Simples Nacional. MEI nunca informa (ISS embutido no DAS-MEI). */
  readonly aliquotaIss?: number;
  /**
   * Decisão fiscal explícita, não inferida: para Simples Nacional é o
   * percentual total de tributos da faixa vigente (`pTotTribSN`); fora do
   * Simples, cabe ao Roberto decidir a forma exigida pelo município/Lei da
   * Transparência (`indTotTrib`, `pTotTrib` ou `vTotTrib`).
   */
  readonly totTrib: TribTotal;
  readonly retencoesFederais?: TribFederal;
}

const REGIMES_SIMPLES: readonly RegimeTributario[] = [
  "simples_nacional_mei",
  "simples_nacional_me_epp",
];

export function montarTributacao(input: DadosTributacaoInput): InfoTributacao {
  const isSimples = REGIMES_SIMPLES.includes(input.regime);
  const totTribUsaPercentualSN = "pTotTribSN" in input.totTrib;

  if (isSimples && !totTribUsaPercentualSN) {
    throw new Error(
      "Prestador optante do Simples Nacional deve usar totTrib.pTotTribSN (percentual da faixa vigente).",
    );
  }
  if (!isSimples && totTribUsaPercentualSN) {
    throw new Error("totTrib.pTotTribSN só é válido para optantes do Simples Nacional.");
  }
  if (input.regime === "simples_nacional_mei" && input.aliquotaIss !== undefined) {
    throw new Error("MEI não deve informar alíquota de ISS (já embutida no DAS-MEI).");
  }
  if (!isSimples && input.aliquotaIss === undefined) {
    throw new Error("Alíquota de ISS é obrigatória para prestadores fora do Simples Nacional.");
  }

  return {
    tribMun: {
      tribISSQN: TipoTribISSQN.OperacaoTributavel,
      tpRetISSQN: input.issRetidoPeloTomador
        ? TipoRetISSQN.RetidoPeloTomador
        : TipoRetISSQN.NaoRetido,
      ...(isSimples ? {} : { pAliq: input.aliquotaIss }),
    },
    ...(input.retencoesFederais ? { tribFed: input.retencoesFederais } : {}),
    totTrib: input.totTrib,
  };
}
