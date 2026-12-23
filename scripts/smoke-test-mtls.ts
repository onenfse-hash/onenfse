import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import { Agent, fetch } from "undici";

// Valida o mecanismo de mTLS (Agent + fetch do undici) contra um servidor
// HTTPS local que exige certificado de cliente - sem tocar em nenhum
// certificado real. Certificados de teste gerados em /tmp/mtls-test.
const DIR = "C:/Users/Andre/AppData/Local/Temp/mtls-test";
const read = (f: string) => readFileSync(`${DIR}/${f}`, "utf-8");

async function main() {
  const server = createServer(
    {
      key: read("server.key"),
      cert: read("server.crt"),
      ca: read("ca.crt"),
      requestCert: true,
      rejectUnauthorized: true,
    },
    (req, res) => {
      const peerCert = (req.socket as import("node:tls").TLSSocket).getPeerCertificate();
      console.log("[servidor] peer autenticado:", (req.socket as import("node:tls").TLSSocket).authorized, "CN:", peerCert.subject?.CN);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, path: req.url }));
    },
  );

  await new Promise<void>((resolve) => server.listen(8443, "127.0.0.1", resolve));
  console.log("[servidor] escutando em https://127.0.0.1:8443 (mTLS obrigatório)");

  const dispatcher = new Agent({
    allowH2: false,
    connect: {
      key: read("client.key"),
      cert: read("client.crt"),
      ca: read("ca.crt"),
      ALPNProtocols: ["http/1.1"],
    },
  });

  try {
    const res = await fetch("https://127.0.0.1:8443/nfse", {
      method: "POST",
      dispatcher,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ dpsXmlGZipB64: "teste" }),
    });
    console.log("[cliente] status:", res.status);
    console.log("[cliente] body:", await res.text());

    if (res.status !== 200) throw new Error("Handshake mTLS falhou ou servidor rejeitou.");
    console.log("\n✅ Handshake mTLS (Agent + fetch do undici) funcionou ponta a ponta.");
  } finally {
    await dispatcher.close();
    server.close();
  }
}

main().catch((err) => {
  console.error("❌ Falhou:", err);
  process.exit(1);
});
