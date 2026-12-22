import { gzipSync, gunzipSync } from "node:zlib";

// A Sefin Nacional recebe o XML da DPS compactado em GZip e codificado em
// Base64 no corpo da requisição (campo dpsXmlGZipB64 / equivalente).
export function gzipBase64(xml: string): string {
  return gzipSync(Buffer.from(xml, "utf-8")).toString("base64");
}

export function ungzipBase64(b64: string): string {
  return gunzipSync(Buffer.from(b64, "base64")).toString("utf-8");
}
