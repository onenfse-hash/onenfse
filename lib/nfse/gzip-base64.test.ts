import { describe, expect, it } from "vitest";
import { gzipBase64, ungzipBase64 } from "./gzip-base64";

describe("gzipBase64 / ungzipBase64", () => {
  it("ida e volta preserva o conteudo original", () => {
    const original = "<DPS>conteudo de teste com acentuação é, ç, ã</DPS>";
    const comprimido = gzipBase64(original);
    expect(comprimido).not.toBe(original);
    expect(ungzipBase64(comprimido)).toBe(original);
  });

  it("produz uma string base64 valida", () => {
    const comprimido = gzipBase64("teste");
    expect(comprimido).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });
});
