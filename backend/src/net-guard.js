import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const metadataNames = new Set([
  "metadata.google.internal",
  "metadata.google.com",
  "metadata",
  "instance-data",
]);

export const smtpPorts = new Set([25, 465, 587, 2525, 1025]);

export function blockedAddress(ip) {
  const value = String(ip || "").toLowerCase().split("%")[0];
  if (!value) return true;
  if (value === "0.0.0.0" || value === "::" || value === "255.255.255.255") return true;
  if (value.startsWith("169.254.")) return true;
  if (value.startsWith("fe80:") || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("ff")) return true;
  return false;
}

export async function assertAllowedHost(hostname) {
  const host = String(hostname || "").trim().toLowerCase().replace(/\.$/, "");
  if (!host || host.length > 253 || /[\s/\\@#?]/.test(host) || metadataNames.has(host)) {
    throw Object.assign(new Error("เซิร์ฟเวอร์ปลายทางไม่อยู่ในรายการที่อนุญาต"), { code: "host" });
  }
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") return host;
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true, verbatim: true })).map((item) => item.address);
  if (!addresses.length || addresses.some((address) => blockedAddress(address))) {
    throw Object.assign(new Error("เซิร์ฟเวอร์ปลายทางไม่อยู่ในรายการที่อนุญาต"), { code: "host" });
  }
  return host;
}

export function redact(message, secrets = []) {
  let text = String(message || "ไม่สามารถดำเนินการได้").replace(/[\r\n]+/g, " ").trim();
  for (const secret of secrets) {
    if (typeof secret === "string" && secret.length >= 4) text = text.split(secret).join("••••");
  }
  return text.slice(0, 280);
}
