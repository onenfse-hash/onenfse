import { NextResponse } from "next/server";
import { resolverPrestadorAtual } from "@/lib/prestador-atual";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const STATUS_LABEL: Record<string, string> = {
  rascunho: "Rascunho",
  enviando: "Enviando",
  autorizada: "Autorizada",
  erro: "Erro",
  cancelada: "Cancelada",
};

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

// Escapa pro formato CSV (RFC 4180): aspas duplas quando o valor tem vírgula,
// aspas ou quebra de linha.
function csvCampo(valor: string): string {
  if (/[",\n]/.test(valor)) {
    return `"${valor.replace(/"/g, '""')}"`;
  }
  return valor;
}

export async function GET(request: Request) {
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
    return erro("Selecione uma empresa em /empresas antes de exportar.", 409);
  }
  const prestador = { id: atual.id };

  const url = new URL(request.url);
  const inicio = url.searchParams.get("inicio");
  const fim = url.searchParams.get("fim");

  let query = supabase
    .from("notas_fiscais")
    .select(
      "numero_dps, status, valor_servico, descricao_servico, chave_acesso, created_at, tomadores(nome, documento)",
    )
    .eq("prestador_id", prestador.id)
    .order("created_at", { ascending: true });

  if (inicio) {
    query = query.gte("created_at", `${inicio}T00:00:00.000Z`);
  }
  if (fim) {
    query = query.lte("created_at", `${fim}T23:59:59.999Z`);
  }

  const { data: notas, error: notasError } = await query;
  if (notasError) {
    return erro(notasError.message, 500);
  }

  const cabecalho = [
    "Numero DPS",
    "Data de emissao",
    "Competencia",
    "Tomador",
    "Documento do tomador",
    "Valor do servico",
    "Situacao",
    "Chave de acesso",
  ];

  const linhas = (notas ?? []).map((nota) => {
    const tomador = Array.isArray(nota.tomadores)
      ? (nota.tomadores[0] as { nome?: string; documento?: string } | undefined)
      : (nota.tomadores as { nome?: string; documento?: string } | null);
    const dataEmissao = new Date(nota.created_at);
    const dataFormatada = dataEmissao.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
    const competencia = dataEmissao.toLocaleDateString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      month: "2-digit",
      year: "numeric",
    });

    return [
      String(nota.numero_dps),
      dataFormatada,
      competencia,
      tomador?.nome ?? "",
      tomador?.documento ?? "",
      nota.valor_servico.toFixed(2).replace(".", ","),
      STATUS_LABEL[nota.status] ?? nota.status,
      nota.chave_acesso ?? "",
    ]
      .map(csvCampo)
      .join(",");
  });

  const csv = [cabecalho.join(","), ...linhas].join("\r\n");
  // BOM UTF-8 - sem isso o Excel abre acentos quebrados.
  const BOM_UTF8 = String.fromCharCode(0xfeff);
  const corpo = BOM_UTF8 + csv;

  return new NextResponse(corpo, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="notas-emitidas.csv"`,
    },
  });
}
