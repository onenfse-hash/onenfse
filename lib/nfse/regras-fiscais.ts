import {
  IndicadorTotalTributos,
  OpcaoSimplesNacional,
  RegimeApuracaoSimplesNacional,
  RegimeEspecialTributacao,
  TipoRetISSQN,
  TipoTribISSQN,
} from "./enums";
import type { InfoTributacao, RegTrib, TribFederal } from "./types";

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
      // CONFIRMADO empiricamente em 2026-12-22 (E0166): regApTribSN é
      // obrigatório para optantes do SN. Default = "Federal e Municipal pelo
      // SN" (o caso mais comum - ISS recolhido via DAS unificado) - SÓ É
      // CORRETO se o município do prestador tiver convênio com o SN para
      // ISS. Roberto precisa confirmar por município antes de produção.
      return {
        opSimpNac: OpcaoSimplesNacional.Mei,
        regApTribSN: RegimeApuracaoSimplesNacional.FederalEMunicipalPeloSN,
        regEspTrib: RegimeEspecialTributacao.Nenhum,
      };
    case "simples_nacional_me_epp":
      return {
        opSimpNac: OpcaoSimplesNacional.MeEpp,
        regApTribSN: RegimeApuracaoSimplesNacional.FederalEMunicipalPeloSN,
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
   * Obrigatório para optantes do Simples Nacional (E0166/E0710) - percentual
   * total de tributos da faixa vigente (DAS). Vem da configuração do
   * prestador (atualizada conforme a receita bruta evolui), não inventado
   * aqui. Ignorado fora do Simples.
   */
  readonly percentualTotalTributosSN?: number;
  readonly retencoesFederais?: TribFederal;
}

const REGIMES_SIMPLES: readonly RegimeTributario[] = [
  "simples_nacional_mei",
  "simples_nacional_me_epp",
];

export function montarTributacao(input: DadosTributacaoInput): InfoTributacao {
  const isSimples = REGIMES_SIMPLES.includes(input.regime);

  if (isSimples && input.percentualTotalTributosSN === undefined) {
    throw new Error(
      "Prestador optante do Simples Nacional precisa de percentualTotalTributosSN configurado (faixa vigente do DAS).",
    );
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
    // Fora do Simples: indTotTrib="Não" é um DEFAULT PROVISÓRIO (Lei da
    // Transparência) - Roberto precisa confirmar a forma exigida antes de
    // qualquer emissão real fora do Simples Nacional.
    totTrib: isSimples
      ? { pTotTribSN: input.percentualTotalTributosSN! }
      : { indTotTrib: IndicadorTotalTributos.Nao },
  };
}
