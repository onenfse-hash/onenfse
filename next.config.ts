import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit (e seu dependente fontkit) lê arquivos próprios do disco em
  // tempo de execução usando caminhos relativos ao próprio pacote. Quando o
  // Next empacota esse código via webpack, esses caminhos relativos ficam
  // reescritos para apontar pra pasta da rota, não pra node_modules/pdfkit -
  // daí o ENOENT em produção mesmo com build local passando. Marcando como
  // "external", o Next não empacota - carrega direto de node_modules em
  // tempo de execução, preservando os caminhos internos do próprio pacote.
  serverExternalPackages: ["pdfkit", "fontkit"],
};

export default nextConfig;
