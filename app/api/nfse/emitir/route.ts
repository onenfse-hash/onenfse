import { NextResponse } from "next/server";
import { decryptCertificadoPem } from "@/lib/crypto/certificado";
import { buildDps } from "@/lib/nfse/dps-builder";
import { buildDpsXml } from "@/lib/nfse/build-xml";
import { gzipBase64 } from "@/lib/nfse/gzip-base64";
import { montarTributacao, type RegimeTributario } from "@/lib/nfse/regras-fiscais";
import {
  SefinClient,
  SefinHttpError,
  SefinNetworkError,
  SefinRejectionError,
} from "@/lib/nfse/sefin-client";
import { signDpsXml } from "@/lib/nfse/sign";
import type { TribFederal } from "@/lib/nfse/types";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";
import { pgByteaToBuffer } from "@/lib/supabase/bytea";

// mTLS (undici) e node-forge precisam do runtime Node - não roda no Edge.
export const runtime = "nodejs";

const VERSAO_APLICACAO = "onenfse-0.1.0";
// Série única para o MVP. Vira configurável por prestador se precisarmos de
// mais de uma série no futuro.
const SERIE_PADRAO = "1";

interface EmitirBody {
  readonly tomadorId?: string;
  readonly tomadorNovo?: { readonly documento: string; readonly nome: string; readonly email?: string };
  readonly codigoTributacaoNacional?: string;
  readonly codigoTributacaoMunicipal?: string;
  readonly codigoNBS?: string;
  readonly codigoMunicipioPrestacao?: string;
  readonly descricaoServico: string;
  readonly valorServico: number;
  readonly valorDesconto?: number;
  readonly issRetidoPeloTomador?: boolean;
  /** Se omitido, usa prestador.aliquota_iss_padrao. */
  readonly aliquotaIss?: number;
  readonly retencoesFederais?: TribFederal;
  /** "AAAA-MM-DD". Se omitido, usa a data de hoje. */
  readonly dataCompetencia?: string;
}

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

function hojeComoDataUtc(): Date {
  const agora = new Date();
  return new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate()));
}

export async function POST(request: Request) {
  let body: EmitirBody;
  try {
    body = (await request.json()) as EmitirBody;
  } catch {
    return erro("JSON inválido no corpo da requisição.", 400);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  const { lista, atual } = await resolverPrestadorAtual(supabase);
  if (lista.length === 0) {
    return erro("Prestador não encontrado para este usuário.", 404);
  }
  if (!atual) {
    return erro("Selecione uma empresa em /empresas antes de emitir.", 409);
  }

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("*")
    .eq("id", atual.id)
    .single();
  if (prestadorError || !prestador) {
    return erro("Prestador não encontrado para este usuário.", 404);
  }
  if (!prestador.certificado_pem_criptografado) {
    return erro("Nenhum certificado A1 cadastrado para este prestador.", 400);
  }

  if (!prestador.plano_liberado) {
    const inicioMes = new Date();
    inicioMes.setUTCDate(1);
    inicioMes.setUTCHours(0, 0, 0, 0);

    const { count, error: contagemError } = await supabase
      .from("notas_fiscais")
      .select("id", { count: "exact", head: true })
      .eq("prestador_id", prestador.id)
      .in("status", ["autorizada", "enviando", "cancelada"])
      .gte("created_at", inicioMes.toISOString());
    if (contagemError) {
      return erro(contagemError.message, 500);
    }
    if ((count ?? 0) >= 1) {
      return erro(
        "Você já usou sua emissão gratuita deste mês. Informe um código de acesso em Configurações para continuar emitindo sem limite.",
        402,
      );
    }
  }

  const codigoTributacaoNacional = body.codigoTributacaoNacional;
  if (!codigoTributacaoNacional) {
    return erro("Informe codigoTributacaoNacional (cadastre um tipo de serviço em Configurações).", 400);
  }

  // Resolve o tomador ANTES de gastar um número de DPS - erro de tomador não
  // deve criar um buraco na numeração sequencial.
  let tomador: { id: string; documento: string; nome: string; email: string | null };
  if (body.tomadorId) {
    const { data, error: tomadorError } = await supabase
      .from("tomadores")
      .select("*")
      .eq("id", body.tomadorId)
      .eq("prestador_id", prestador.id)
      .single();
    if (tomadorError || !data) return erro("Tomador não encontrado.", 404);
    tomador = data;
  } else if (body.tomadorNovo) {
    const { data, error: insertError } = await supabase
      .from("tomadores")
      .insert({
        prestador_id: prestador.id,
        documento: body.tomadorNovo.documento,
        nome: body.tomadorNovo.nome,
        email: body.tomadorNovo.email ?? null,
      })
      .select()
      .single();
    if (insertError || !data) return erro("Falha ao cadastrar o tomador.", 500);
    tomador = data;
  } else {
    return erro("Informe tomadorId ou tomadorNovo.", 400);
  }

  const tributacaoInput = {
    regime: prestador.regime_tributario as RegimeTributario,
    issRetidoPeloTomador: body.issRetidoPeloTomador ?? false,
    aliquotaIss: body.aliquotaIss ?? prestador.aliquota_iss_padrao ?? undefined,
    percentualTotalTributosSN: prestador.percentual_total_tributos_sn ?? undefined,
    retencoesFederais: body.retencoesFederais,
  };
  try {
    // Valida cedo, antes de consumir um numero_dps - as mesmas regras rodam
    // de novo dentro de buildDps (puro/idempotente, custo desprezível).
    montarTributacao(tributacaoInput);
  } catch (err) {
    return erro(err instanceof Error ? err.message : "Regra fiscal inválida.", 400);
  }

  const { data: numeroDps, error: numeroError } = await supabase.rpc("obter_proximo_numero_dps", {
    p_prestador_id: prestador.id,
  });
  if (numeroError || numeroDps === null || numeroDps === undefined) {
    return erro("Falha ao obter o próximo número da DPS.", 500);
  }

  let dps;
  try {
    dps = buildDps({
      prestador: {
        cnpj: prestador.cnpj,
        inscricaoMunicipal: prestador.inscricao_municipal ?? undefined,
        razaoSocial: prestador.razao_social,
        codigoMunicipio: prestador.codigo_municipio,
        regime: prestador.regime_tributario as RegimeTributario,
        regApTribSN: prestador.reg_ap_trib_sn,
      },
      tomador: {
        documento: tomador.documento,
        nome: tomador.nome,
        email: tomador.email ?? undefined,
      },
      codigoTributacaoNacional,
      codigoTributacaoMunicipal: body.codigoTributacaoMunicipal,
      codigoNBS: body.codigoNBS,
      codigoMunicipioPrestacao: body.codigoMunicipioPrestacao,
      descricaoServico: body.descricaoServico,
      valorServico: body.valorServico,
      valorDesconto: body.valorDesconto,
      tributacao: tributacaoInput,
      dataCompetencia: body.dataCompetencia ? new Date(body.dataCompetencia) : hojeComoDataUtc(),
      serie: SERIE_PADRAO,
      numeroDps: String(numeroDps),
      ambiente: prestador.ambiente,
      versaoAplicacao: VERSAO_APLICACAO,
    });
  } catch (err) {
    // numero_dps já foi consumido aqui - aceitável: erro de input do próprio
    // usuário (não de rede/Sefin), buraco na numeração é raro e inofensivo.
    return erro(err instanceof Error ? err.message : "Falha ao montar a DPS.", 400);
  }

  const xmlDps = buildDpsXml(dps);

  let certificate;
  try {
    certificate = decryptCertificadoPem({
      ciphertext: pgByteaToBuffer(prestador.certificado_pem_criptografado),
      iv: pgByteaToBuffer(prestador.certificado_iv),
      authTag: pgByteaToBuffer(prestador.certificado_auth_tag),
    });
  } catch (err) {
    console.error("Falha ao descriptografar certificado do prestador", prestador.id, err);
    return erro("Falha ao descriptografar o certificado do prestador.", 500);
  }

  const xmlAssinado = signDpsXml(xmlDps, certificate);

  // Grava o rascunho ANTES de chamar a Sefin: se a chamada cair sem resposta,
  // sobra o idDps para reconciliar via consultarStatusPorIdDps() depois, em
  // vez de simplesmente perder o registro do envio.
  const { data: notaRascunho, error: notaError } = await supabase
    .from("notas_fiscais")
    .insert({
      prestador_id: prestador.id,
      tomador_id: tomador.id,
      numero_dps: numeroDps,
      status: "enviando",
      valor_servico: body.valorServico,
      descricao_servico: body.descricaoServico,
      codigo_tributacao_nacional: codigoTributacaoNacional,
      xml_dps: xmlAssinado,
    })
    .select()
    .single();
  if (notaError || !notaRascunho) {
    return erro("Falha ao registrar o rascunho da nota antes do envio.", 500);
  }

  const sefinClient = new SefinClient({ ambiente: prestador.ambiente, certificate });
  try {
    const resultado = await sefinClient.emitir(gzipBase64(xmlAssinado));

    await supabase
      .from("notas_fiscais")
      .update({
        status: "autorizada",
        chave_acesso: resultado.chaveAcesso,
        xml_nfse: resultado.xmlNfse,
      })
      .eq("id", notaRascunho.id);

    return NextResponse.json({
      id: notaRascunho.id,
      chaveAcesso: resultado.chaveAcesso,
      status: "autorizada",
    });
  } catch (err) {
    if (err instanceof SefinRejectionError) {
      await supabase
        .from("notas_fiscais")
        .update({ status: "erro", erro_mensagem: err.message })
        .eq("id", notaRascunho.id);
      return erro(err.message, 422);
    }

    // Rede/timeout/HTTP inesperado: não sabemos se a Sefin chegou a processar.
    // Status fica "enviando" de propósito - NÃO marcar "erro" aqui, porque
    // reenviar sem reconciliar primeiro (via GET /dps/{idDps}) arrisca duplicar
    // a nota na Receita.
    const mensagemBase =
      err instanceof SefinNetworkError || err instanceof SefinHttpError
        ? err.message
        : "Erro inesperado ao emitir a NFS-e.";
    const mensagem = `${mensagemBase} Verifique o status (idDps=${dps.infDPS.Id}) antes de tentar novamente - pode já ter sido processada.`;

    await supabase.from("notas_fiscais").update({ erro_mensagem: mensagem }).eq("id", notaRascunho.id);

    return erro(mensagem, 502);
  } finally {
    await sefinClient.close();
  }
}
