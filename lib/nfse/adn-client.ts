import { Agent, fetch, type Dispatcher } from "undici";
import type { A1Certificate } from "./sign";
import type { AmbienteNfse } from "./sefin-client";

// CONFIRMADO em 2026-12-24 (cruzado com manual do contribuinte + referência
// open-nfse): a ADN serve o DANFSe oficial em PDF por chave de acesso.
const BASE_URLS: Record<AmbienteNfse, string> = {
  homologacao: "https://adn.producaorestrita.nfse.gov.br/danfse",
  producao: "https://adn.nfse.gov.br/danfse",
};

// CONFIRMADO em 2026-12-24 contra uma chave real recebida da Sefin: a
// estrutura segmentada "6+14+30" de uma referência consultada NÃO bate (a
// chave real tem o código do município com 7 dígitos, não 6). Sem a
// estrutura oficial confirmada, validamos só comprimento (50) e conjunto de
// caracteres (dígitos + maiúsculas) - suficiente pra pegar entrada
// claramente inválida sem arriscar rejeitar uma chave real por suposição
// errada de onde cada campo começa.
const REGEX_CHAVE_ACESSO = /^[0-9A-Z]{50}$/;

export class ChaveAcessoInvalidaError extends Error {
  constructor(chaveAcesso: string) {
    super(`Chave de acesso em formato inválido: ${chaveAcesso}`);
    this.name = "ChaveAcessoInvalidaError";
  }
}

export class DanfseNaoEncontradoError extends Error {
  constructor(chaveAcesso: string) {
    super(`DANFSe não encontrado para a chave ${chaveAcesso}.`);
    this.name = "DanfseNaoEncontradoError";
  }
}

export class AdnHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AdnHttpError";
  }
}

export interface AdnClientOptions {
  readonly ambiente: AmbienteNfse;
  readonly certificate: A1Certificate;
  readonly timeoutMs?: number;
}

/** Cliente mTLS para a ADN - mesma identidade (certificado) usada na Sefin. */
export class AdnClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly dispatcher: Dispatcher;

  constructor(options: AdnClientOptions) {
    this.baseUrl = BASE_URLS[options.ambiente];
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.dispatcher = new Agent({
      allowH2: false,
      connect: {
        key: options.certificate.keyPem,
        cert: options.certificate.certPem,
        ALPNProtocols: ["http/1.1"],
      },
    });
  }

  /** GET /danfse/{chaveAcesso} - baixa o PDF oficial do DANFSe. */
  async baixarDanfse(chaveAcesso: string): Promise<Buffer> {
    if (!REGEX_CHAVE_ACESSO.test(chaveAcesso)) {
      throw new ChaveAcessoInvalidaError(chaveAcesso);
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let res: Awaited<ReturnType<typeof fetch>>;
    try {
      res = await fetch(`${this.baseUrl}/${chaveAcesso}`, {
        method: "GET",
        dispatcher: this.dispatcher,
        signal: controller.signal,
      });
    } catch (cause) {
      throw new AdnHttpError(0, "Falha de rede/mTLS ao buscar o DANFSe na ADN.");
    } finally {
      clearTimeout(timeout);
    }

    if (res.status === 404) {
      throw new DanfseNaoEncontradoError(chaveAcesso);
    }
    if (res.status < 200 || res.status >= 300) {
      throw new AdnHttpError(res.status, `ADN retornou HTTP ${res.status} ao buscar o DANFSe.`);
    }

    return Buffer.from(await res.arrayBuffer());
  }

  async close(): Promise<void> {
    await this.dispatcher.close();
  }
}
