import { Agent, fetch, type Dispatcher } from "undici";
import { ungzipBase64 } from "./gzip-base64";
import type { A1Certificate } from "./sign";

// Endpoints oficiais per Manual do Contribuinte - Sistema Nacional NFS-e.
export type AmbienteNfse = "homologacao" | "producao";

const BASE_URLS: Record<AmbienteNfse, string> = {
  homologacao: "https://sefin.producaorestrita.nfse.gov.br/SefinNacional",
  producao: "https://sefin.nfse.gov.br/SefinNacional",
};

export interface MensagemProcessamento {
  readonly codigo: string;
  readonly descricao: string;
  readonly complemento?: string;
}

// A Sefin foi observada respondendo com "Codigo"/"Descricao"/"Complemento"
// (PascalCase) em vez do "codigo"/"descricao" minúsculo - aceita qualquer um
// dos dois para não cair silenciosamente no caminho de erro genérico.
type MensagemBruta = Partial<MensagemProcessamento> &
  Partial<{ Codigo: string; Descricao: string; Complemento: string }>;

/**
 * A Sefin rejeitou a solicitação (erro de negócio/validação) - a chamada
 * chegou lá. Reutilizado por emissão de DPS e registro de eventos
 * (cancelamento etc.), por isso a mensagem é neutra quanto ao tipo de
 * documento.
 */
export class SefinRejectionError extends Error {
  constructor(public readonly erros: readonly MensagemProcessamento[]) {
    super(
      `Sefin Nacional rejeitou a solicitação: ${erros
        .map((e) => `${e.codigo} - ${e.descricao}${e.complemento ? ` (${e.complemento})` : ""}`)
        .join("; ")}`,
    );
    this.name = "SefinRejectionError";
  }
}

/** A Sefin respondeu, mas com um HTTP de erro sem corpo de erro reconhecível. */
export class SefinHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly rawBody?: unknown,
  ) {
    super(message);
    this.name = "SefinHttpError";
  }
}

/** Não foi possível nem completar a chamada: rede, timeout ou handshake mTLS. */
export class SefinNetworkError extends Error {
  constructor(message: string, cause: unknown) {
    super(message, { cause });
    this.name = "SefinNetworkError";
  }
}

export interface NfseEmitResult {
  readonly chaveAcesso: string;
  readonly idDps: string;
  readonly xmlNfse: string;
  readonly tipoAmbiente: 1 | 2;
  readonly versaoAplicativo: string;
  readonly dataHoraProcessamento: Date;
  readonly alertas: readonly MensagemProcessamento[];
}

export interface NfseConsultaResult {
  readonly chaveAcesso: string;
  readonly xmlNfse: string;
  readonly tipoAmbiente: 1 | 2;
  readonly versaoAplicativo: string;
  readonly dataHoraProcessamento: Date;
}

export interface DpsStatusResult {
  readonly chaveAcesso: string;
  readonly idDps: string;
}

export interface EventoResult {
  readonly xmlEvento: string;
  readonly tipoAmbiente: 1 | 2;
  readonly versaoAplicativo: string;
  readonly dataHoraProcessamento: Date;
}

interface SefinPostSuccessBody {
  readonly tipoAmbiente: 1 | 2;
  readonly versaoAplicativo: string;
  readonly dataHoraProcessamento: string;
  readonly idDps: string;
  readonly chaveAcesso: string;
  readonly nfseXmlGZipB64: string;
  readonly alertas?: readonly MensagemBruta[];
}

interface SefinErrorBody {
  readonly erros?: readonly MensagemBruta[];
}

interface SefinEventoSuccessBody {
  readonly tipoAmbiente: 1 | 2;
  readonly versaoAplicativo: string;
  readonly dataHoraProcessamento: string;
  readonly eventoXmlGZipB64: string;
}

// A Sefin devolve "erro" (singular) nos eventos - diferente do "erros"
// (plural) do POST /nfse. Pode vir como objeto único OU array (observado em
// implementações de referência) - aceitamos os dois formatos.
interface SefinEventoErrorBody {
  readonly erro?: MensagemBruta | readonly MensagemBruta[];
}

interface SefinNfseGetBody {
  readonly tipoAmbiente: 1 | 2;
  readonly versaoAplicativo: string;
  readonly dataHoraProcessamento: string;
  readonly chaveAcesso: string;
  readonly nfseXmlGZipB64: string;
}

interface SefinDpsGetBody {
  readonly chaveAcesso: string;
  readonly idDps: string;
}

export interface SefinClientOptions {
  readonly ambiente: AmbienteNfse;
  readonly certificate: A1Certificate;
  /** Default 30s. A Sefin pode demorar em horários de pico - ajuste com cautela. */
  readonly timeoutMs?: number;
}

/**
 * Cliente mTLS para a Sefin Nacional. A identidade do cliente é o próprio
 * certificado A1 do prestador (sem usuário/senha) - por isso cada instância
 * é presa a UM certificado; não reutilize entre prestadores diferentes.
 *
 * `allowH2: false` + `ALPNProtocols: ["http/1.1"]`: a referência observou
 * problemas de compatibilidade da Sefin com HTTP/2 - força HTTP/1.1.
 */
export class SefinClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly dispatcher: Dispatcher;

  constructor(options: SefinClientOptions) {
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

  /** POST /nfse - envia a DPS assinada e compactada para emissão. */
  async emitir(dpsXmlGZipB64: string): Promise<NfseEmitResult> {
    const { status, json } = await this.request("POST", "/nfse", { dpsXmlGZipB64 });
    const body = json as SefinPostSuccessBody | SefinErrorBody;

    if (status >= 200 && status < 300 && isEmitSuccess(body)) {
      return {
        chaveAcesso: body.chaveAcesso,
        idDps: body.idDps,
        xmlNfse: ungzipBase64(body.nfseXmlGZipB64),
        tipoAmbiente: body.tipoAmbiente,
        versaoAplicativo: body.versaoAplicativo,
        dataHoraProcessamento: new Date(body.dataHoraProcessamento),
        alertas: sanitizeMensagens(body.alertas),
      };
    }
    throwFromErrorBody(status, isEmitSuccess(body) ? {} : body);
  }

  /** GET /nfse/{chaveAcesso} - consulta uma NFS-e já autorizada. */
  async consultarPorChave(chaveAcesso: string): Promise<NfseConsultaResult> {
    const { status, json } = await this.request("GET", `/nfse/${chaveAcesso}`);
    if (status === 404) {
      throw new SefinHttpError(404, `NFS-e não encontrada para a chave ${chaveAcesso}.`);
    }
    if (status < 200 || status >= 300) {
      throw new SefinHttpError(
        status,
        `Erro ao consultar NFS-e (HTTP ${status}). Corpo: ${JSON.stringify(json)}`,
        json,
      );
    }
    const body = json as SefinNfseGetBody;
    return {
      chaveAcesso: body.chaveAcesso,
      xmlNfse: ungzipBase64(body.nfseXmlGZipB64),
      tipoAmbiente: body.tipoAmbiente,
      versaoAplicativo: body.versaoAplicativo,
      dataHoraProcessamento: new Date(body.dataHoraProcessamento),
    };
  }

  /** POST /nfse/{chaveAcesso}/eventos - registra um evento (ex.: cancelamento) já assinado. */
  async registrarEvento(chaveAcesso: string, xmlPedidoAssinadoGZipB64: string): Promise<EventoResult> {
    const { status, json } = await this.request("POST", `/nfse/${chaveAcesso}/eventos`, {
      pedidoRegistroEventoXmlGZipB64: xmlPedidoAssinadoGZipB64,
    });
    const body = json as SefinEventoSuccessBody | SefinEventoErrorBody;

    if (status >= 200 && status < 300 && isEventoSuccess(body)) {
      return {
        xmlEvento: ungzipBase64(body.eventoXmlGZipB64),
        tipoAmbiente: body.tipoAmbiente,
        versaoAplicativo: body.versaoAplicativo,
        dataHoraProcessamento: new Date(body.dataHoraProcessamento),
      };
    }

    const erroBruto = isEventoSuccess(body) ? undefined : body.erro;
    const erros = sanitizeMensagens(erroBruto === undefined ? [] : Array.isArray(erroBruto) ? erroBruto : [erroBruto]);
    if (erros.length > 0) throw new SefinRejectionError(erros);
    throw new SefinHttpError(
      status,
      `Sefin Nacional retornou HTTP ${status} sem corpo de erro no formato esperado ({erro:...}). Corpo bruto: ${JSON.stringify(body)}`,
      body,
    );
  }

  /**
   * GET /dps/{idDps} - reconciliação: se um `emitir()` não retornou (timeout,
   * conexão caiu) e você tem o `infDPS.Id` persistido, usa essa chamada para
   * descobrir se a NFS-e chegou a ser gerada antes de decidir reenviar.
   * Retorna `null` em 404 (não gerada) em vez de lançar.
   */
  async consultarStatusPorIdDps(idDps: string): Promise<DpsStatusResult | null> {
    const { status, json } = await this.request("GET", `/dps/${idDps}`);
    if (status === 404) return null;
    if (status < 200 || status >= 300) {
      throw new SefinHttpError(
        status,
        `Erro ao consultar status da DPS (HTTP ${status}). Corpo: ${JSON.stringify(json)}`,
        json,
      );
    }
    const body = json as SefinDpsGetBody;
    return { chaveAcesso: body.chaveAcesso, idDps: body.idDps };
  }

  async close(): Promise<void> {
    await this.dispatcher.close();
  }

  private async request(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<{ status: number; json: unknown }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let res: Awaited<ReturnType<typeof fetch>>;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        dispatcher: this.dispatcher,
        signal: controller.signal,
        headers: body ? { "content-type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (cause) {
      if (controller.signal.aborted) {
        throw new SefinNetworkError(
          `Tempo limite de ${this.timeoutMs}ms excedido ao chamar ${method} ${path}.`,
          cause,
        );
      }
      throw new SefinNetworkError(
        `Falha de rede/mTLS ao chamar ${method} ${path} - verifique conectividade e validade do certificado.`,
        cause,
      );
    } finally {
      clearTimeout(timeout);
    }

    const text = await res.text();
    let json: unknown = undefined;
    if (text.length > 0) {
      try {
        json = JSON.parse(text);
      } catch (cause) {
        throw new SefinHttpError(
          res.status,
          `Resposta não-JSON da Sefin (HTTP ${res.status}) em ${method} ${path}.`,
        );
      }
    }
    return { status: res.status, json };
  }
}

function isEmitSuccess(
  body: SefinPostSuccessBody | SefinErrorBody,
): body is SefinPostSuccessBody {
  return (
    typeof body === "object" &&
    body !== null &&
    "chaveAcesso" in body &&
    "nfseXmlGZipB64" in body
  );
}

function isEventoSuccess(
  body: SefinEventoSuccessBody | SefinEventoErrorBody,
): body is SefinEventoSuccessBody {
  return typeof body === "object" && body !== null && "eventoXmlGZipB64" in body;
}

function sanitizeMensagens(
  msgs: readonly MensagemBruta[] | undefined,
): readonly MensagemProcessamento[] {
  const resultado: MensagemProcessamento[] = [];
  for (const m of msgs ?? []) {
    const codigo = m.codigo ?? m.Codigo;
    const descricao = m.descricao ?? m.Descricao;
    const complemento = m.complemento ?? m.Complemento;
    if (typeof codigo === "string" && typeof descricao === "string") {
      resultado.push({ codigo, descricao, ...(complemento ? { complemento } : {}) });
    }
  }
  return resultado;
}

function throwFromErrorBody(status: number, body: SefinErrorBody): never {
  const erros = sanitizeMensagens(body.erros);
  if (erros.length > 0) throw new SefinRejectionError(erros);
  throw new SefinHttpError(
    status,
    `Sefin Nacional retornou HTTP ${status} sem corpo de erro no formato esperado ({erros:[...]}). Corpo bruto: ${JSON.stringify(body)}`,
    body,
  );
}
