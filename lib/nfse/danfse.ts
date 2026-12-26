import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import type { CamposOficiaisNfse } from "./parse-nfse-xml";

// CONFIRMADO em 2026-12-24: a API de PDF da ADN foi desativada em 2026-08-03
// (NT 008 v1.02) - o emissor agora gera o DANFSe localmente a partir do XML
// autorizado. Não tenta reproduzir pixel-perfect o template oficial; mantém
// os campos legalmente relevantes legíveis em uma folha A4.

export interface DadosDanfse {
  readonly chaveAcesso: string;
  readonly ambiente: "homologacao" | "producao";
  readonly prestadorNome: string;
  readonly prestadorDocumento: string;
  readonly prestadorIM?: string;
  readonly tomadorNome?: string;
  readonly tomadorDocumento?: string;
  readonly descricaoServico: string;
  readonly codigoTributacaoNacional: string;
  readonly valorServico: number;
  readonly dataEmissao: Date;
  readonly oficial: CamposOficiaisNfse;
}

const URL_CONSULTA_PRODUCAO = "https://www.nfse.gov.br/consultapublica";
const URL_CONSULTA_HOMOLOGACAO = "https://www.producaorestrita.nfse.gov.br/consultapublica";

const COLOR_BORDER = "#888";
const COLOR_LABEL = "#555";
const FONT_REGULAR = "Helvetica";
const FONT_BOLD = "Helvetica-Bold";

type Doc = InstanceType<typeof PDFDocument>;

function formatarChave(chave: string): string {
  return chave.match(/.{1,4}/g)?.join(" ") ?? chave;
}

function formatarDocumento(valor: string): string {
  const digitos = valor.replace(/[^0-9A-Z]/g, "");
  if (digitos.length === 14) {
    return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8, 12)}-${digitos.slice(12)}`;
  }
  if (digitos.length === 11) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
  }
  return valor;
}

function moeda(n: number | undefined): string {
  if (n === undefined) return "—";
  return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
}

function box(doc: Doc, label: string, x: number, y: number, w: number, h: number): void {
  doc.lineWidth(0.5).strokeColor(COLOR_BORDER).rect(x, y, w, h).stroke();
  if (label) {
    doc.fillColor(COLOR_LABEL).fontSize(6).font(FONT_BOLD).text(label.toUpperCase(), x + 3, y + 2, {
      lineBreak: false,
    });
  }
  doc.fillColor("black");
}

function campo(doc: Doc, label: string, valor: string, x: number, y: number, w: number): void {
  doc.fillColor(COLOR_LABEL).fontSize(6).font(FONT_BOLD).text(label.toUpperCase(), x, y, {
    width: w,
    lineBreak: false,
  });
  doc.fillColor("black").fontSize(9).font(FONT_REGULAR).text(valor || "—", x, y + 8, { width: w });
}

export async function gerarDanfsePdf(dados: DadosDanfse): Promise<Buffer> {
  const urlConsultaBase = dados.ambiente === "producao" ? URL_CONSULTA_PRODUCAO : URL_CONSULTA_HOMOLOGACAO;
  const urlConsulta = `${urlConsultaBase}?chave=${dados.chaveAcesso}`;
  const qrPng = await QRCode.toBuffer(urlConsulta, { errorCorrectionLevel: "M", margin: 1, width: 160 });

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 32,
      info: { Title: `DANFSe ${dados.chaveAcesso}` },
    });
    const partes: Buffer[] = [];
    doc.on("data", (c: Buffer) => partes.push(c));
    doc.on("end", () => resolve(Buffer.concat(partes)));
    doc.on("error", reject);

    try {
      const x = 32;
      const w = 531;

      // Cabeçalho
      box(doc, "", x, 32, w, 54);
      doc.fillColor("black").font(FONT_BOLD).fontSize(14).text("DANFS-e", x + 10, 40);
      doc
        .fontSize(8)
        .font(FONT_REGULAR)
        .text("Documento Auxiliar da Nota Fiscal de Serviço Eletrônica - Padrão Nacional", x + 10, 58);
      campo(doc, "Chave de Acesso", formatarChave(dados.chaveAcesso), x + 260, 40, 260);
      if (dados.oficial.nNFSe) {
        doc
          .fontSize(7)
          .fillColor(COLOR_LABEL)
          .text(`Nº NFS-e: ${dados.oficial.nNFSe}`, x + 260, 72);
      }

      // Prestador
      const yPrest = 96;
      box(doc, "Prestador de Serviços", x, yPrest, w, 50);
      campo(doc, "CNPJ/CPF", formatarDocumento(dados.prestadorDocumento), x + 6, yPrest + 14, 160);
      campo(doc, "Inscrição Municipal", dados.prestadorIM ?? "—", x + 175, yPrest + 14, 140);
      campo(doc, "Nome / Razão Social", dados.prestadorNome, x + 325, yPrest + 14, 200);

      // Tomador
      const yToma = 156;
      box(doc, "Tomador de Serviços", x, yToma, w, 40);
      if (dados.tomadorNome) {
        campo(
          doc,
          "CNPJ/CPF",
          dados.tomadorDocumento ? formatarDocumento(dados.tomadorDocumento) : "—",
          x + 6,
          yToma + 14,
          160,
        );
        campo(doc, "Nome / Razão Social", dados.tomadorNome, x + 175, yToma + 14, 350);
      } else {
        doc
          .fillColor(COLOR_LABEL)
          .fontSize(9)
          .font(FONT_REGULAR)
          .text("Tomador não identificado (consumidor final).", x + 6, yToma + 16);
        doc.fillColor("black");
      }

      // Serviço
      const yServ = 206;
      box(doc, "Descrição do Serviço", x, yServ, w, 90);
      campo(doc, "Código de Tributação Nacional", dados.codigoTributacaoNacional, x + 6, yServ + 14, 200);
      doc
        .fillColor(COLOR_LABEL)
        .fontSize(6)
        .font(FONT_BOLD)
        .text("DISCRIMINAÇÃO DO SERVIÇO", x + 6, yServ + 40);
      doc
        .fillColor("black")
        .fontSize(9)
        .font(FONT_REGULAR)
        .text(dados.descricaoServico, x + 6, yServ + 50, { width: w - 12, height: 36 });

      // Valores
      const yVal = 306;
      box(doc, "Valores", x, yVal, w, 60);
      campo(doc, "Valor do Serviço", `R$ ${moeda(dados.valorServico)}`, x + 6, yVal + 14, 120);
      campo(doc, "Alíquota ISSQN", dados.oficial.aliquotaIss !== undefined ? `${moeda(dados.oficial.aliquotaIss)}%` : "—", x + 135, yVal + 14, 100);
      campo(doc, "Valor ISSQN", `R$ ${moeda(dados.oficial.valorIss)}`, x + 245, yVal + 14, 120);
      doc.fillColor(COLOR_LABEL).fontSize(7).font(FONT_BOLD).text("VALOR LÍQUIDO", x + 380, yVal + 12);
      doc
        .fillColor("black")
        .fontSize(14)
        .font(FONT_BOLD)
        .text(`R$ ${moeda(dados.oficial.valorLiquido ?? dados.valorServico)}`, x + 380, yVal + 22);

      // QR Code / consulta
      const yQr = 378;
      box(doc, "Consulta da Autenticidade", x, yQr, w, 110);
      doc.image(qrPng, x + 8, yQr + 14, { width: 90, height: 90 });
      doc
        .fontSize(8)
        .font(FONT_REGULAR)
        .fillColor("black")
        .text(
          "Leia o QR Code ou acesse o link abaixo com a chave de acesso para validar a autenticidade desta NFS-e no Portal Nacional:",
          x + 108,
          yQr + 20,
          { width: w - 118 },
        );
      doc
        .fillColor("#0066cc")
        .fontSize(8)
        .text(urlConsulta, x + 108, yQr + 55, { width: w - 118, link: urlConsulta, underline: true });
      doc.fillColor("black");

      // Rodapé
      const yRod = 498;
      box(doc, "Autorização", x, yRod, w, 56);
      campo(doc, "Chave de Acesso", formatarChave(dados.chaveAcesso), x + 6, yRod + 14, 380);
      if (dados.oficial.nDFSe) campo(doc, "Protocolo DF-e", dados.oficial.nDFSe, x + 400, yRod + 14, 140);
      campo(
        doc,
        "Data/Hora de Processamento",
        dados.oficial.dhProc ?? dados.dataEmissao.toISOString(),
        x + 6,
        yRod + 36,
        260,
      );
      if (dados.oficial.verAplic) campo(doc, "Versão Aplicativo", dados.oficial.verAplic, x + 270, yRod + 36, 260);

      // Marca d'água por cima de tudo, bem fraca - PDFKit não entende alfa
      // embutido num hex de 8 dígitos (`#ff000022` virava opaco/escuro na
      // prática), por isso usamos fillOpacity() explicitamente e desfazemos
      // logo depois para não vazar pro resto do documento.
      if (dados.ambiente === "homologacao") {
        doc.save();
        doc.fillOpacity(0.12);
        doc.rotate(-25, { origin: [300, 420] });
        doc.fillColor("#ff0000").fontSize(60).font(FONT_BOLD).text("HOMOLOGAÇÃO", 60, 390, {
          width: 480,
          align: "center",
        });
        doc.restore();
        doc.fillOpacity(1).fillColor("black");
      }

      doc.end();
    } catch (err) {
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}
