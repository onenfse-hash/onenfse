// Códigos per Manual do Contribuinte - Sistema Nacional NFS-e (RTC v1.01).
// Escopo reduzido ao necessário para o MVP (sem Reforma Tributária IBS/CBS,
// sem operações de exterior/obra/evento).

export enum TipoAmbienteDps {
  Producao = "1",
  Homologacao = "2",
}

export enum TipoEmitenteDps {
  Prestador = "1",
  Tomador = "2",
  Intermediario = "3",
}

// CONFIRMADO empiricamente em 2026-12-22 contra Produção Restrita: o leiaute
// 1.02 (NT SE/CGNFS-e 009) exige <finNFSe> direto em infDPS, logo após
// tpEmit/cMotivoEmisTI - não existia nesse nível no leiaute 1.01 (só havia
// dentro do bloco opcional IBSCBS). Só o valor "Regular" está confirmado;
// os demais (se existirem) precisam ser validados antes de usar.
export enum FinalidadeNFSe {
  Regular = "0",
}

// CONFIRMADO empiricamente em 2026-12-22: o leiaute 1.02 também exige
// <indDest> direto em infDPS, entre toma e serv (antes só existia dentro do
// bloco opcional IBSCBS, como TSRTCIndDest).
export enum IndicadorDestinatario {
  /** Tomador = adquirente = destinatário (caso comum). */
  TomadorEhDestinatario = "0",
  DestinatarioDistinto = "1",
}

export enum OpcaoSimplesNacional {
  NaoOptante = "1",
  Mei = "2",
  MeEpp = "3",
}

export enum RegimeApuracaoSimplesNacional {
  FederalEMunicipalPeloSN = "1",
  FederalPeloSNMunicipalFora = "2",
  FederalEMunicipalFora = "3",
}

export enum RegimeEspecialTributacao {
  Nenhum = "0",
  AtoCooperado = "1",
  Estimativa = "2",
  MicroempresaMunicipal = "3",
  NotarioRegistrador = "4",
  ProfissionalAutonomo = "5",
  SociedadeProfissionais = "6",
  Outros = "9",
}

export enum TipoTribISSQN {
  OperacaoTributavel = "1",
  Imunidade = "2",
  ExportacaoServico = "3",
  NaoIncidencia = "4",
}

export enum TipoRetISSQN {
  NaoRetido = "1",
  RetidoPeloTomador = "2",
  RetidoPeloIntermediario = "3",
}

/**
 * CORRIGIDO em 2026-12-28: o XSD oficial (TSTipoIndTotTrib) só tem UMA
 * enumeração válida, "0" ("valor fixo igual a zero... não informar nenhum
 * valor estimado para os tributos, Decreto 8.264/2014") - não existe opção
 * "Sim"/"1". O valor anterior ("2") nunca foi válido - teria dado E1235 na
 * primeira emissão fora do Simples Nacional.
 */
export enum IndicadorTotalTributos {
  Nao = "0",
}

export enum JustificativaCancelamento {
  ErroEmissao = "1",
  ServicoNaoPrestado = "2",
  Outros = "9",
}
