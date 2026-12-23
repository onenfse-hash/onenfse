// PostgREST devolve colunas `bytea` como string no formato hex do Postgres
// ("\x<hex>"). Converte de volta para Buffer.
export function pgByteaToBuffer(value: string): Buffer {
  const hex = value.startsWith("\\x") ? value.slice(2) : value;
  return Buffer.from(hex, "hex");
}

// Inverso: Buffer -> string no formato hex do Postgres, para enviar em um
// insert/update de coluna `bytea` via PostgREST.
export function bufferToPgBytea(value: Buffer): string {
  return `\\x${value.toString("hex")}`;
}
