// Gera um novo código de acesso e insere em `codigos_acesso` (ainda sem
// prestador_id - vira "resgatável" por quem o receber, em Configurações).
// Uso: node scripts/gerar-codigo-acesso.mjs
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import fs from "fs";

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

const { error } = await admin.from("codigos_acesso").insert({ codigo });
if (error) {
  console.error("ERRO ao gerar código:", error.message);
  process.exit(1);
}

console.log("Código gerado:", codigo);
