import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Emissor NFS-e | One Act",
  description: "Emissão de NFS-e Padrão Nacional em poucos cliques",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
