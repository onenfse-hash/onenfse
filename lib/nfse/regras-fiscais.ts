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
// existem) está confirmada contra o Manual do Contribuinte/XSD oficial.
// Dos valores de negócio que dependiam de decisão fiscal: indTotTrib é fixo
// por definição do XSD (só "0" existe, não é mais uma decisão em aberto);
// retenção de ISS e alíquota já vêm 100% configuráveis (por tipo de serviço/
// prestador), não inventados aqui. O único que continua dependendo de
// informação real (convênio do município com o SN para ISSQN) é
// regApTribSN - por isso é configurável por prestador, não fixo no código.
export type RegimeTributario =
  | "simples_nacional_mei"
  | "simples_nacional_me_epp"
  | "lucro_presumido"
  | "lucro_real"
  | "autonomo";

/**
 * CONFIRMADO empiricamente em 2026-12-22 (E0166): regApTribSN é obrigatório
 * para optantes do SN. O VALOR correto depende do município do prestador ter
 * convênio com o Simples Nacional para recolher o ISSQN via DAS unificado -
 * informação real, por município, que não dá pra inventar aqui; por isso é
 * `prestador.regApTribSN` (configurável, ver Configurações), não fixo.
 *
 * O XSD oficial descreve esse campo como para "optante pelo Simples Nacional
 * ME/EPP (opSimpNac = 3)" especificamente - ainda não testado com uma empresa
 * MEI real em produção, então mandar o mesmo valor pro MEI é uma suposição,
 * não uma confirmação (igual era antes, mas agora pelo menos documentada).
 */
export function montarRegTrib(regime: RegimeTributario, regApTribSN: RegimeApuracaoSimplesNacional): RegTrib {
  switch (regime) {
    case "simples_nacional_mei":
      return {
        opSimpNac: OpcaoSimplesNacional.Mei,
        regApTribSN,
        regEspTrib: RegimeEspecialTributacao.Nenhum,
      };
    case "simples_nacional_me_epp":
      return {
        opSimpNac: OpcaoSimplesNacional.MeEpp,
        regApTribSN,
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
    // Fora do Simples: indTotTrib SEMPRE "0" (Lei da Transparência) - não é
    // mais uma decisão em aberto. CONFIRMADO em 2026-12-28 lendo o XSD
    // oficial (TSTipoIndTotTrib): é "valor fixo igual a zero", a ÚNICA
    // enumeração válida do tipo - não existe opção "Sim"/outro valor.
    totTrib: isSimples
      ? { pTotTribSN: input.percentualTotalTributosSN! }
      : { indTotTrib: IndicadorTotalTributos.Nao },
  };
}
