// Gera um novo código de acesso travado a um CNPJ específico - só a empresa
// com esse CNPJ consegue resgatar (ver migração 0011).
// Uso: node scripts/gerar-codigo-acesso.mjs <cnpj>
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import fs from "fs";

const cnpjArg = process.argv[2];
if (!cnpjArg) {
  console.error("Uso: node scripts/gerar-codigo-acesso.mjs <cnpj>");
  process.exit(1);
}
const cnpj = cnpjArg.replace(/\D/g, "");
if (cnpj.length !== 14) {
  console.error(`CNPJ inválido (esperado 14 dígitos, recebido "${cnpjArg}" -> "${cnpj}").`);
  process.exit(1);
}

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).trim()];
    }),
);

const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);

// Formato ONENFSE-XXXX-XXXX (alfanumerico maiusculo, sem caracteres ambiguos como 0/O/1/I).
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function bloco(tamanho) {
  return Array.from(crypto.randomBytes(tamanho))
    .map((b) => ALFABETO[b % ALFABETO.length])
    .join("");
}
const codigo = `ONENFSE-${bloco(4)}-${bloco(4)}`;

const { error } = await admin.from("codigos_acesso").insert({ codigo, cnpj_alvo: cnpj });
if (error) {
  console.error("ERRO ao gerar código:", error.message);
  process.exit(1);
}

console.log("Código gerado:", codigo, "(travado ao CNPJ", cnpj, ")");
