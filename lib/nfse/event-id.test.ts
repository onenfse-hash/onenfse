import { describe, expect, it } from "vitest";
import { buildEventoPedidoId, EventoPedidoIdInvalidoError } from "./event-id";

describe("buildEventoPedidoId", () => {
  it("monta o Id no formato PRE + chave(50) + tipoEvento(6)", () => {
    const chaveReal = "330455722560714760001780000000000003261200001J9OK6";
    const id = buildEventoPedidoId({ chaveAcesso: chaveReal, tipoEvento: "101101" });
    expect(id).toBe(`PRE${chaveReal}101101`);
    expect(id).toHaveLength(59);
  });

  it("rejeita chave com comprimento errado", () => {
    expect(() => buildEventoPedidoId({ chaveAcesso: "123", tipoEvento: "101101" })).toThrow(
      EventoPedidoIdInvalidoError,
    );
  });

  it("rejeita tipoEvento que nao tem 6 digitos", () => {
    const chaveReal = "330455722560714760001780000000000003261200001J9OK6";
    expect(() => buildEventoPedidoId({ chaveAcesso: chaveReal, tipoEvento: "123" })).toThrow(
      EventoPedidoIdInvalidoError,
    );
  });
});
