import { SignedXml } from "xml-crypto";

export interface A1Certificate {
  readonly keyPem: string;
  readonly certPem: string;
}

// Per Manual do Contribuinte (RTC v1.01): RSA-SHA256 + exc-c14n +
// enveloped-signature, digest SHA-256, Reference URI = "#<Id do elemento>".
// Mesmo padrão usado pela DPS e pelos eventos (cancelamento etc.).
const SIGNATURE_ALGORITHM = "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256";
const CANONICALIZATION_ALGORITHM = "http://www.w3.org/2001/10/xml-exc-c14n#";
const DIGEST_ALGORITHM = "http://www.w3.org/2001/04/xmlenc#sha256";
const TRANSFORM_ENVELOPED = "http://www.w3.org/2000/09/xmldsig#enveloped-signature";
const TRANSFORM_EXC_C14N = "http://www.w3.org/2001/10/xml-exc-c14n#";

export interface SignXmlElementParams {
  /** Nome do elemento raiz (wrapper). Ex.: "DPS", "pedRegEvento". */
  readonly rootElementName: string;
  /** Nome do elemento com atributo Id cujo subtree será assinado. Ex.: "infDPS", "infPedReg". */
  readonly signedElementName: string;
}

export function signXmlElement(
  xml: string,
  certificate: A1Certificate,
  params: SignXmlElementParams,
): string {
  const { rootElementName, signedElementName } = params;
  const idRegex = new RegExp(`<${signedElementName}\\b[^>]*\\bId="([^"]+)"`);
  const idMatch = idRegex.exec(xml);
  if (!idMatch) {
    throw new Error(`Atributo Id em <${signedElementName}> ausente — não é possível assinar.`);
  }
  const idValue = idMatch[1];

  const sig = new SignedXml({
    privateKey: certificate.keyPem,
    publicCert: certificate.certPem,
    signatureAlgorithm: SIGNATURE_ALGORITHM,
    canonicalizationAlgorithm: CANONICALIZATION_ALGORITHM,
  });

  sig.addReference({
    xpath: `//*[local-name(.)='${signedElementName}']`,
    transforms: [TRANSFORM_ENVELOPED, TRANSFORM_EXC_C14N],
    digestAlgorithm: DIGEST_ALGORITHM,
    uri: `#${idValue}`,
  });

  sig.computeSignature(xml, {
    location: { reference: `//*[local-name(.)='${rootElementName}']`, action: "append" },
  });

  return sig.getSignedXml();
}

export function signDpsXml(dpsXml: string, certificate: A1Certificate): string {
  return signXmlElement(dpsXml, certificate, {
    rootElementName: "DPS",
    signedElementName: "infDPS",
  });
}

export function signPedRegEventoXml(xml: string, certificate: A1Certificate): string {
  return signXmlElement(xml, certificate, {
    rootElementName: "pedRegEvento",
    signedElementName: "infPedReg",
  });
}
