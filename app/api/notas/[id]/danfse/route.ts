import { NextResponse } from "next/server";
import { gerarDanfsePdf } from "@/lib/nfse/danfse";
import { extrairCamposOficiais } from "@/lib/nfse/parse-nfse-xml";
import { createClient } from "@/lib/supabase/server";

// pdfkit usa APIs de Node - não roda no Edge.
export const runtime = "nodejs";

function erro(mensagem: string, status: number) {
  return NextResponse.json({ erro: mensagem }, { status });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    return erro("Não autenticado.", 401);
  }

  const { data: prestador, error: prestadorError } = await supabase
    .from("prestadores")
    .select("id, razao_social, cnpj, inscricao_municipal, ambiente")
    .eq("user_id", user.id)
    .single();
  if (prestadorError || !prestador) {
    return erro("Prestador não encontrado.", 404);
  }

  // RLS já restringe a nota ao prestador do usuário autenticado, mas
  // filtramos explicitamente por prestador_id também (defesa em profundidade).
  const { data: nota, error: notaError } = await supabase
    .from("notas_fiscais")
    .select("chave_acesso, status, valor_servico, descricao_servico, codigo_tributacao_nacional, xml_nfse, created_at, tomador_id")
    .eq("id", id)
    .eq("prestador_id", prestador.id)
    .single();
  if (notaError || !nota) {
    return erro("Nota não encontrada.", 404);
  }
  if (nota.status !== "autorizada" || !nota.chave_acesso) {
    return erro("Esta nota ainda não foi autorizada - sem DANFSe disponível.", 400);
  }

  const { data: tomador } = await supabase
    .from("tomadores")
    .select("nome, documento")
    .eq("id", nota.tomador_id)
    .maybeSingle();

  const camposOficiais = nota.xml_nfse ? extrairCamposOficiais(nota.xml_nfse) : {};

  try {
    const pdf = await gerarDanfsePdf({
      chaveAcesso: nota.chave_acesso,
      ambiente: prestador.ambiente,
      prestadorNome: prestador.razao_social,
      prestadorDocumento: prestador.cnpj,
      prestadorIM: prestador.inscricao_municipal ?? undefined,
      tomadorNome: tomador?.nome,
      tomadorDocumento: tomador?.documento,
      descricaoServico: nota.descricao_servico,
      codigoTributacaoNacional: nota.codigo_tributacao_nacional,
      valorServico: nota.valor_servico,
      dataEmissao: new Date(nota.created_at),
      oficial: camposOficiais,
    });

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `inline; filename="danfse-${nota.chave_acesso}.pdf"`,
      },
    });
  } catch (err) {
    console.error("Falha ao gerar DANFSe", err);
    // TODO(temporario): remover depois de confirmar a causa.
    const detalhe = err instanceof Error ? `${err.message} | ${err.stack?.slice(0, 500)}` : String(err);
    return erro(`Falha ao gerar o DANFSe. [diag: ${detalhe}]`, 500);
  }
}
