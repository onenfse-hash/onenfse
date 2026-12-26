// Formato: "PRE" + chaveAcesso(50) + tipoEvento(6) = 59 chars.
//
// CONFIRMADO em 2026-12-24: assim como na validação de chave do DANFSe
// (ver lib/nfse/danfse.ts), referências externas assumem uma estrutura
// interna rígida pra chave de acesso (ex.: blocos fixos de dígitos) que NÃO
// bate com chaves reais já recebidas da Sefin (posições finais contêm
// letras maiúsculas, não só dígitos). Validamos só comprimento+charset,
// sem assumir onde cada sub-campo começa dentro da chave.

export interface BuildEventoPedidoIdParams {
  readonly chaveAcesso: string;
  readonly tipoEvento: string;
}

const REGEX_CHAVE = /^[0-9A-Z]{50}$/;
const REGEX_TIPO_EVENTO = /^\d{6}$/;

export class EventoPedidoIdInvalidoError extends Error {
  constructor(campo: string, valor: string, detalhe: string) {
    super(`Parâmetro inválido para Id do pedido de evento (${campo}="${valor}"): ${detalhe}`);
    this.name = "EventoPedidoIdInvalidoError";
  }
}

export function buildEventoPedidoId(params: BuildEventoPedidoIdParams): string {
  const { chaveAcesso, tipoEvento } = params;
  if (!REGEX_CHAVE.test(chaveAcesso)) {
    throw new EventoPedidoIdInvalidoError(
      "chaveAcesso",
      chaveAcesso,
      "deve conter 50 caracteres alfanuméricos maiúsculos.",
    );
  }
  if (!REGEX_TIPO_EVENTO.test(tipoEvento)) {
    throw new EventoPedidoIdInvalidoError("tipoEvento", tipoEvento, "deve conter exatamente 6 dígitos.");
  }
  return `PRE${chaveAcesso}${tipoEvento}`;
}
