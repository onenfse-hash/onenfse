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

export enum IndicadorTotalTributos {
  Sim = "1",
  Nao = "2",
}
