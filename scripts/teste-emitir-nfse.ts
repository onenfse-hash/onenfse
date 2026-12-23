import { createClient } from "@supabase/supabase-js";
import { decryptCertificadoPem } from "../lib/crypto/certificado";
import { buildDpsXml } from "../lib/nfse/build-xml";
import { buildDps } from "../lib/nfse/dps-builder";
import { gzipBase64 } from "../lib/nfse/gzip-base64";
import type { RegimeTributario } from "../lib/nfse/regras-fiscais";
import {
  SefinClient,
  SefinHttpError,
  SefinNetworkError,
  SefinRejectionError,
} from "../lib/nfse/sefin-client";
import { signDpsXml } from "../lib/nfse/sign";
import { pgByteaToBuffer } from "../lib/supabase/bytea";

// Script de teste ÚNICO - roda LOCALMENTE, envia uma DPS real para a Sefin
// Nacional em HOMOLOGAÇÃO (Produção Restrita). Não toca produção.
//
// Pré-requisito: rodar teste-upload-certificado.ts antes (o prestador precisa
// ter um certificado salvo).
//
// Uso (PowerShell, no diretório C:\dev\onenfse):
//   $env:TOMADOR_DOCUMENTO = "..."
//   $env:TOMADOR_NOME = "..."
//   npx tsc scripts/teste-emitir-nfse.ts --outDir .teste-out --module commonjs --target es2020 --esModuleInterop --skipLibCheck --moduleResolution node
//   node .teste-out/scripts/teste-emitir-nfse.js

const CNPJ_PRESTADOR = "56071476000178";

// Combinado: este é um teste TÉCNICO (valida assinatura/envio/resposta da
// Sefin), não um evento fiscal real - os valores de serviço/código são
// placeholders. Ajustáveis por variável de ambiente se quiser outros.
const CODIGO_TRIBUTACAO_NACIONAL = process.env.CODIGO_SERVICO ?? "010701";
const DESCRICAO_SERVICO =
  process.env.DESCRICAO_SERVICO ?? "Servico de teste tecnico - homologacao (nao representa prestacao real)";
const VALOR_SERVICO = Number(process.env.VALOR_SERVICO ?? "1");
// Combinado com o usuário: valor de teste técnico, NÃO é o percentual real
// da faixa do Simples Nacional da empresa - só serve pra validar o fluxo.
const PERCENTUAL_TOTAL_TRIBUTOS_SN_TESTE = 6;

// dCompet é "date-only" e é lido pelos campos UTC do Date (ver build-xml.ts).
// `new Date()` tem hora real e, perto da virada do dia em UTC (Brasília é
// UTC-3, então entre ~21h e meia-noite UTC já é "amanhã"), isso faz a
// competência vazar pro dia seguinte - gerando o erro E0015 (competência
// posterior à emissão). Esta função ancora a data de HOJE em Brasília na
// meia-noite UTC, exatamente como um campo date-only espera.
function hojeEmBrasiliaComoDataUtc(): Date {
  const agora = new Date();
  const brt = new Date(agora.getTime() - 3 * 60 * 60 * 1000);
  return new Date(Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate()));
}

async function main() {
  const tomadorDocumento = process.env.TOMADOR_DOCUMENTO;
  const tomadorNome = process.env.TOMADOR_NOME;
  if (!tomadorDocumento || !tomadorNome) {
    throw new Error("Defina TOMADOR_DOCUMENTO e TOMADOR_NOME no ambiente antes de rodar.");
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY precisam estar no ambiente.");
  }
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("*")
    .eq("cnpj", CNPJ_PRESTADOR)
    .single();
  if (prestadorError || !prestador) {
    throw new Error(`Prestador não encontrado: ${prestadorError?.message}`);
  }
  if (!prestador.certificado_pem_criptografado) {
    throw new Error("Prestador sem certificado - rode teste-upload-certificado.ts primeiro.");
  }

  const certificate = decryptCertificadoPem({
    ciphertext: pgByteaToBuffer(prestador.certificado_pem_criptografado),
    iv: pgByteaToBuffer(prestador.certificado_iv),
    authTag: pgByteaToBuffer(prestador.certificado_auth_tag),
  });
  console.log("[1/6] Certificado descriptografado.");

  let { data: tomador } = await supabase
    .from("tomadores")
    .select("*")
    .eq("prestador_id", prestador.id)
    .eq("documento", tomadorDocumento)
    .maybeSingle();

  if (!tomador) {
    const { data: inserted, error: insertError } = await supabase
      .from("tomadores")
      .insert({ prestador_id: prestador.id, documento: tomadorDocumento, nome: tomadorNome })
      .select()
      .single();
    if (insertError || !inserted) throw new Error(`Falha ao cadastrar tomador: ${insertError?.message}`);
    tomador = inserted;
  }
  console.log("[2/6] Tomador pronto:", tomador.nome);

  const { data: numeroDps, error: numeroError } = await supabase.rpc("obter_proximo_numero_dps", {
    p_prestador_id: prestador.id,
  });
  if (numeroError || numeroDps === null || numeroDps === undefined) {
    throw new Error(`Falha ao obter numero_dps: ${numeroError?.message}`);
  }
  console.log("[3/6] numero_dps:", numeroDps);

  const dps = buildDps({
    prestador: {
      cnpj: prestador.cnpj,
      // Omitido de propósito (E0120): Rio de Janeiro não tem complemento
      // cadastral no CNC NFS-e nacional pra esse CNPJ - a Sefin rejeita se
      // vier preenchido. IM continua salva no banco pra outros usos, só não
      // é enviada na DPS.
      razaoSocial: prestador.razao_social,
      codigoMunicipio: prestador.codigo_municipio,
      regime: prestador.regime_tributario as RegimeTributario,
    },
    tomador: {
      documento: tomador.documento,
      nome: tomador.nome,
      email: tomador.email ?? undefined,
    },
    codigoTributacaoNacional: CODIGO_TRIBUTACAO_NACIONAL,
    descricaoServico: DESCRICAO_SERVICO,
    valorServico: VALOR_SERVICO,
    tributacao: {
      regime: prestador.regime_tributario as RegimeTributario,
      issRetidoPeloTomador: false,
      percentualTotalTributosSN: PERCENTUAL_TOTAL_TRIBUTOS_SN_TESTE,
    },
    dataCompetencia: hojeEmBrasiliaComoDataUtc(),
    serie: "1",
    numeroDps: String(numeroDps),
    ambiente: "homologacao",
    versaoAplicacao: "onenfse-0.1.0",
  });
  console.log("[4/6] DPS montada. Id:", dps.infDPS.Id, "| versao:", dps.versao);

  const xmlAssinado = signDpsXml(buildDpsXml(dps), certificate);
  console.log("[5/6] XML assinado.");

  const sefinClient = new SefinClient({ ambiente: "homologacao", certificate });
  try {
    const resultado = await sefinClient.emitir(gzipBase64(xmlAssinado));
    console.log("[6/6] ✅ Sefin aceitou! Chave de acesso:", resultado.chaveAcesso);
    if (resultado.alertas.length > 0) console.log("Alertas:", resultado.alertas);

    await supabase.from("notas_fiscais").insert({
      prestador_id: prestador.id,
      tomador_id: tomador.id,
      numero_dps: numeroDps,
      status: "autorizada",
      valor_servico: VALOR_SERVICO,
      descricao_servico: DESCRICAO_SERVICO,
      codigo_tributacao_nacional: CODIGO_TRIBUTACAO_NACIONAL,
      xml_dps: xmlAssinado,
      xml_nfse: resultado.xmlNfse,
      chave_acesso: resultado.chaveAcesso,
    });
    console.log("Registro salvo em notas_fiscais.");
  } catch (err) {
    if (err instanceof SefinRejectionError) {
      console.error("❌ Sefin REJEITOU a DPS:");
      for (const e of err.erros) {
        console.error(`  ${e.codigo}: ${e.descricao}`);
        if (e.complemento) console.error(`    -> ${e.complemento}`);
      }
    } else if (err instanceof SefinNetworkError) {
      console.error("❌ Falha de rede/mTLS:", err.message);
    } else if (err instanceof SefinHttpError) {
      console.error("❌ HTTP inesperado:", err.message);
    } else {
      console.error("❌ Erro inesperado:", err);
    }
    throw err;
  } finally {
    await sefinClient.close();
  }
}

main().catch((err) => {
  console.error("❌ Falhou:", err instanceof Error ? err.message : err);
  process.exit(1);
});
