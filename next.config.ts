import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit lê seus arquivos de métrica de fonte (.afm) do disco em tempo de
  // execução via fs.readFileSync - o output file tracing da Vercel não
  // detecta isso automaticamente (é um require dinâmico, não estático),
  // então a função serverless sobe sem esses arquivos e pdfkit quebra ao
  // tentar usar qualquer fonte padrão (Helvetica, Helvetica-Bold etc.).
  outputFileTracingIncludes: {
    "/api/notas/[id]/danfse": ["./node_modules/pdfkit/js/data/*.afm"],
  },
};

export default nextConfig;
