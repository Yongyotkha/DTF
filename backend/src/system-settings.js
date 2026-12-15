import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emailOk } from "./password-reset.js";
import { redact, smtpPorts } from "./net-guard.js";
import { probeStorage, readPrivateObject } from "./s3-client.js";
import { checkSmtp, mailText, sendSmtp } from "./smtp-client.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const accountsFile = path.join(root, "accounts.json");
const settingsFile = path.join(root, "system-settings.json");
const secretsFile = path.join(root, "secrets.json");
const auditFile = path.join(root, "settings-audit.json");
const proofFile = path.join(root, "settings-proofs.json");
const proofTtlMs = 15 * 60 * 1000;

const s3Defaults = {
  provider: "amazon",
  region: "ap-southeast-1",
  bucket: "",
  endpoint: "",
  auth: "access-key",
  prefix: "",
  forcePathStyle: false,
};

const smtpDefaults = {
  host: "",
  port: 587,
  encryption: "starttls",
  auth: "password",
  username: "",
  fromName: "",
  fromEmail: "",
  replyTo: "",
  tokenUrl: "",
};

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value, mode = 0o600) {
  mkdirSync(root, { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, { encoding: "utf8", mode });
}

function settings() {
  const value = readJson(settingsFile, {});
  return {
    s3: value.s3 && typeof value.s3 === "object" ? value.s3 : {},
    smtp: value.smtp && typeof value.smtp === "object" ? value.smtp : {},
  };
}

function secrets() {
  const value = readJson(secretsFile, {});
  return {
    s3: value.s3 && typeof value.s3 === "object" ? value.s3 : {},
    s3Previous: value.s3Previous && typeof value.s3Previous === "object" ? value.s3Previous : {},
    smtp: value.smtp && typeof value.smtp === "object" ? value.smtp : {},
    smtpPrevious: value.smtpPrevious && typeof value.smtpPrevious === "object" ? value.smtpPrevious : {},
  };
}

function proofs() {
  const value = readJson(proofFile, {});
  return value && typeof value === "object" ? value : {};
}

function fingerprint(payload) {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

function text(value, max) {
  const next = String(value ?? "");
  if (/[\u0000-\u001f]/.test(next) || next.length > max) return null;
  return next.trim();
}

function credential(value) {
  const next = text(value, 256);
  if (next === null || (next && !/^[\x21-\x7e]+$/.test(next))) return null;
  return next;
}

function requireAdmin(req, res) {
  const username = String(req.headers["x-dft-user"] || "");
  const session = String(req.headers["x-dft-session"] || "");
  if (!/^\d{10,20}$/.test(username) || !/^\d+$/.test(session)) {
    res.status(401).json({ message: "ไม่มีสิทธิ์ผู้ดูแลระบบ" });
    return null;
  }
  const rows = readJson(accountsFile, []);
  const account = Array.isArray(rows) ? rows.find((item) => item && item.username === username) : null;
  const version = account && Number.isInteger(account.sessionVersion) ? account.sessionVersion : 0;
  if (!account || account.role !== "admin" || account.active === false || String(version) !== session) {
    res.status(403).json({ message: "ไม่มีสิทธิ์ผู้ดูแลระบบ" });
    return null;
  }
  return account;
}

function audit(actor, area, action, ok, fields, message) {
  const rows = readJson(auditFile, []);
  const next = Array.isArray(rows) ? rows : [];
  next.push({
    at: new Date().toISOString(),
    actor,
    area,
    action,
    ok,
    fields,
    message: redact(message),
  });
  writeJson(auditFile, next.slice(-200));
}

function publicS3(record) {
  const source = record && record.config ? record.config : s3Defaults;
  return {
    ...s3Defaults,
    provider: source.provider || s3Defaults.provider,
    region: source.region || s3Defaults.region,
    bucket: source.bucket || "",
    endpoint: source.endpoint || "",
    auth: source.auth || s3Defaults.auth,
    prefix: source.prefix || "",
    forcePathStyle: source.forcePathStyle === true,
    accessKeySet: !!(record && record.accessKeySet),
    secretSet: !!(record && record.secretSet),
    status: record && record.config ? "active" : "unconfigured",
    lastTest: record && record.lastTest ? record.lastTest : null,
    hasPrevious: !!(record && record.hasPrevious),
    updatedAt: record && record.updatedAt ? record.updatedAt : null,
    liveLabel: record && record.config ? record.config.bucket : "",
  };
}

function publicSmtp(record) {
  const source = record && record.config ? record.config : smtpDefaults;
  return {
    ...smtpDefaults,
    host: source.host || "",
    port: Number(source.port) || smtpDefaults.port,
    encryption: source.encryption || smtpDefaults.encryption,
    auth: source.auth || smtpDefaults.auth,
    username: source.username || "",
    fromName: source.fromName || "",
    fromEmail: source.fromEmail || "",
    replyTo: source.replyTo || "",
    tokenUrl: source.tokenUrl || "",
    passwordSet: !!(record && record.passwordSet),
    clientIdSet: !!(record && record.clientIdSet),
    clientSecretSet: !!(record && record.clientSecretSet),
    refreshTokenSet: !!(record && record.refreshTokenSet),
    status: record && record.config ? "active" : "unconfigured",
    lastTest: record && record.lastTest ? record.lastTest : null,
    hasPrevious: !!(record && record.hasPrevious),
    updatedAt: record && record.updatedAt ? record.updatedAt : null,
    liveLabel: record && record.config ? `${record.config.host}:${record.config.port}` : "",
  };
}

function s3View() {
  const stored = settings().s3;
  const hidden = secrets().s3;
  const active = stored.active && stored.active.config ? stored.active : null;
  return publicS3({
    config: active ? active.config : null,
    accessKeySet: !!hidden.accessKeyId,
    secretSet: !!hidden.secretAccessKey,
    lastTest: active ? active.lastTest : null,
    hasPrevious: !!(stored.previous && stored.previous.config),
    updatedAt: stored.updatedAt || null,
  });
}

function smtpView() {
  const stored = settings().smtp;
  const hidden = secrets().smtp;
  const active = stored.active && stored.active.config ? stored.active : null;
  return publicSmtp({
    config: active ? active.config : null,
    passwordSet: !!hidden.password,
    clientIdSet: !!hidden.clientId,
    clientSecretSet: !!hidden.clientSecret,
    refreshTokenSet: !!hidden.refreshToken,
    lastTest: active ? active.lastTest : null,
    hasPrevious: !!(stored.previous && stored.previous.config),
    updatedAt: stored.updatedAt || null,
  });
}

function parseS3(body, storedSecrets) {
  const provider = text(body?.provider, 20);
  const region = text(body?.region, 32);
  const bucket = text(body?.bucket, 63);
  const endpoint = text(body?.endpoint, 300);
  const auth = text(body?.auth, 20);
  const prefix = text(body?.prefix, 128);
  if (!provider || !region || bucket === null || endpoint === null || !auth || prefix === null) {
    return { error: "ข้อมูลการตั้งค่าไม่ถูกต้อง" };
  }
  if (!["amazon", "compatible", "minio"].includes(provider)) return { error: "ผู้ให้บริการที่จัดเก็บไฟล์ไม่รองรับ" };
  if (!/^[a-z0-9-]{2,32}$/.test(region)) return { error: "Region ไม่ถูกต้อง" };
  if (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)) return { error: "ชื่อ Bucket ไม่ถูกต้อง" };
  if (prefix && (!/^[A-Za-z0-9._/-]+$/.test(prefix) || prefix.includes("..") || prefix.startsWith("/"))) {
    return { error: "Folder Prefix ไม่ถูกต้อง" };
  }
  if (!["access-key", "iam"].includes(auth)) return { error: "วิธียืนยันตัวตนไม่รองรับ" };
  if (provider === "amazon" && endpoint) {
    let url;
    try { url = new URL(endpoint); } catch { return { error: "Endpoint URL ไม่ถูกต้อง" }; }
    if (url.protocol !== "https:" || !/(^|\.)amazonaws\.com(\.cn)?$/i.test(url.hostname)) {
      return { error: "Endpoint ของ Amazon S3 ต้องเป็น HTTPS ภายใต้ amazonaws.com" };
    }
  }
  if (provider !== "amazon" && !endpoint) return { error: "กรุณาระบุ Endpoint URL" };
  if (provider !== "amazon" && endpoint) {
    let url;
    try { url = new URL(endpoint); } catch { return { error: "Endpoint URL ไม่ถูกต้อง" }; }
    const loopback = ["localhost", "127.0.0.1", "::1"].includes(url.hostname.toLowerCase());
    if (url.username || url.password || (url.protocol !== "https:" && !(url.protocol === "http:" && loopback))) {
      return { error: "Endpoint นอกเครื่องนี้ต้องใช้ HTTPS และต้องไม่มีข้อมูลยืนยันตัวตนใน URL" };
    }
  }
  const typedKey = credential(body?.accessKeyId);
  const typedSecret = credential(body?.secretAccessKey);
  if (typedKey === null || typedSecret === null) return { error: "Access Key หรือ Secret Key มีรูปแบบไม่ถูกต้อง" };
  const accessKeyId = auth === "access-key" ? typedKey || storedSecrets.accessKeyId || "" : "";
  const secretAccessKey = auth === "access-key" ? typedSecret || storedSecrets.secretAccessKey || "" : "";
  if (auth === "access-key" && (accessKeyId.length < 3 || secretAccessKey.length < 8)) {
    return { error: "กรุณาระบุ Access Key ID และ Secret Access Key" };
  }
  const config = {
    provider,
    region,
    bucket,
    endpoint: provider === "amazon" ? endpoint : endpoint,
    auth,
    prefix,
    forcePathStyle: provider !== "amazon" && body?.forcePathStyle === true,
  };
  return { config, secrets: { accessKeyId, secretAccessKey }, typedKey: !!typedKey, typedSecret: !!typedSecret };
}

function parseSmtp(body, storedSecrets) {
  const host = text(body?.host, 253);
  const port = Number(body?.port);
  const encryption = text(body?.encryption, 20);
  const auth = text(body?.auth, 20);
  const username = text(body?.username, 128);
  const fromName = text(body?.fromName, 80);
  const fromEmail = text(body?.fromEmail, 128);
  const replyTo = text(body?.replyTo, 128);
  const tokenUrl = text(body?.tokenUrl, 300);
  if (!host || !encryption || !auth || username === null || !fromName || !fromEmail || replyTo === null || tokenUrl === null) {
    return { error: "ข้อมูลการตั้งค่าอีเมลไม่ถูกต้อง" };
  }
  if (!/^[a-z0-9.-]+$/i.test(host) && host !== "::1") return { error: "SMTP Host ไม่ถูกต้อง" };
  if (!smtpPorts.has(port)) return { error: "พอร์ตของ Mail Server ไม่อยู่ในรายการที่อนุญาต" };
  if (!["starttls", "ssl", "none"].includes(encryption)) return { error: "รูปแบบการเข้ารหัสไม่รองรับ" };
  if (!["password", "app-password", "oauth2", "trusted-relay"].includes(auth)) return { error: "วิธียืนยันตัวตนไม่รองรับ" };
  const loopback = host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (encryption === "none" && !(auth === "trusted-relay" && loopback)) {
    return { error: "การเชื่อมต่อที่ไม่เข้ารหัสใช้ได้เฉพาะ Trusted Relay บนเครื่องนี้" };
  }
  if (encryption === "ssl" && port === 587) return { error: "SSL/TLS ใช้กับพอร์ต 465 กรุณาเลือก STARTTLS สำหรับพอร์ต 587" };
  if (!emailOk(fromEmail) || (replyTo && !emailOk(replyTo))) return { error: "รูปแบบอีเมลผู้ส่งหรือ Reply-To ไม่ถูกต้อง" };
  if (auth !== "trusted-relay" && !username) return { error: "กรุณาระบุ Username" };
  const password = credential(body?.password);
  const clientId = credential(body?.clientId);
  const clientSecret = credential(body?.clientSecret);
  const refreshToken = credential(body?.refreshToken);
  if (password === null || clientId === null || clientSecret === null || refreshToken === null) {
    return { error: "ข้อมูลลับมีรูปแบบไม่ถูกต้อง" };
  }
  const resolved = {
    password: auth === "password" || auth === "app-password" ? password || storedSecrets.password || "" : "",
    clientId: auth === "oauth2" ? clientId || storedSecrets.clientId || "" : "",
    clientSecret: auth === "oauth2" ? clientSecret || storedSecrets.clientSecret || "" : "",
    refreshToken: auth === "oauth2" ? refreshToken || storedSecrets.refreshToken || "" : "",
  };
  if ((auth === "password" || auth === "app-password") && resolved.password.length < 1) return { error: "กรุณาระบุรหัสผ่านของ Mail Server" };
  if (auth === "oauth2" && (!resolved.clientId || !resolved.clientSecret || !resolved.refreshToken || !tokenUrl)) {
    return { error: "กรุณาระบุข้อมูล OAuth2 ให้ครบ" };
  }
  if (auth === "oauth2") {
    try {
      const url = new URL(tokenUrl);
      if (url.protocol !== "https:") return { error: "Token URL ของ OAuth2 ต้องเป็น HTTPS" };
    } catch {
      return { error: "Token URL ของ OAuth2 ไม่ถูกต้อง" };
    }
  }
  return {
    config: { host, port, encryption, auth, username: auth === "trusted-relay" ? "" : username, fromName, fromEmail, replyTo, tokenUrl: auth === "oauth2" ? tokenUrl : "" },
    secrets: resolved,
  };
}

function s3Print(config, hidden) {
  return { ...config, accessKeyId: hidden.accessKeyId || "", secretAccessKey: hidden.secretAccessKey || "" };
}

function smtpPrint(config, hidden) {
  return { ...config, ...hidden };
}

function rememberProof(area, payload, message) {
  const next = proofs();
  next[area] = { fingerprint: fingerprint(payload), at: new Date().toISOString(), expiresAt: Date.now() + proofTtlMs, message };
  writeJson(proofFile, next);
  return next[area];
}

function proofMatches(area, payload) {
  const proof = proofs()[area];
  if (!proof || proof.fingerprint !== fingerprint(payload) || Number(proof.expiresAt) < Date.now()) return null;
  return proof;
}

function changedFields(before, after, secretNames, previousSecrets, nextSecrets) {
  const names = Object.keys(after).filter((key) => JSON.stringify(before?.[key] ?? "") !== JSON.stringify(after[key]));
  for (const key of secretNames) {
    if ((previousSecrets[key] || "") !== (nextSecrets[key] || "")) names.push(key);
  }
  return names;
}

function saveArea(area, config, hidden, proof, actor) {
  const current = settings();
  const hiddenAll = secrets();
  const previous = current[area].active && current[area].active.config ? current[area].active : null;
  const previousSecrets = area === "s3" ? hiddenAll.s3 : hiddenAll.smtp;
  const fields = changedFields(previous ? previous.config : null, config, Object.keys(hidden), previousSecrets, hidden);
  current[area] = {
    active: { config, lastTest: { ok: true, at: proof.at, message: proof.message } },
    previous,
    updatedAt: new Date().toISOString(),
  };
  if (area === "s3") {
    hiddenAll.s3Previous = previousSecrets;
    hiddenAll.s3 = hidden;
  } else {
    hiddenAll.smtpPrevious = previousSecrets;
    hiddenAll.smtp = hidden;
  }
  writeJson(settingsFile, current);
  writeJson(secretsFile, hiddenAll);
  const pending = proofs();
  pending[area] = null;
  writeJson(proofFile, pending);
  audit(actor, area, "save", true, fields, "บันทึกการตั้งค่าหลังทดสอบผ่าน");
}

function rollbackArea(area, actor) {
  const current = settings();
  if (!current[area].previous || !current[area].previous.config) return false;
  const hiddenAll = secrets();
  const active = current[area].active;
  const previous = current[area].previous;
  current[area] = {
    active: previous,
    previous: active,
    updatedAt: new Date().toISOString(),
  };
  if (area === "s3") {
    const activeSecrets = hiddenAll.s3;
    hiddenAll.s3 = hiddenAll.s3Previous;
    hiddenAll.s3Previous = activeSecrets;
  } else {
    const activeSecrets = hiddenAll.smtp;
    hiddenAll.smtp = hiddenAll.smtpPrevious;
    hiddenAll.smtpPrevious = activeSecrets;
  }
  writeJson(settingsFile, current);
  writeJson(secretsFile, hiddenAll);
  audit(actor, area, "rollback", true, [], "ย้อนกลับไปใช้การตั้งค่าชุดก่อนหน้า");
  return true;
}

function fail(res, error, hiddenValues, actor, area, action) {
  const message = redact(error?.message || "ไม่สามารถดำเนินการได้", hiddenValues);
  audit(actor, area, action, false, [], message);
  res.status(400).json({ message });
}

export function registerSystemSettings(app) {
  app.get("/api/system-settings/s3", (req, res) => {
    if (!requireAdmin(req, res)) return;
    res.setHeader("Cache-Control", "no-store");
    res.json(s3View());
  });

  app.get("/api/system-settings/smtp", (req, res) => {
    if (!requireAdmin(req, res)) return;
    res.setHeader("Cache-Control", "no-store");
    res.json(smtpView());
  });

  app.post("/api/system-settings/s3/test", async (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const parsed = parseS3(req.body, secrets().s3);
    if (parsed.error) {
      res.status(400).json({ message: parsed.error });
      return;
    }
    try {
      const message = await probeStorage(parsed.config, parsed.secrets);
      const proof = rememberProof("s3", s3Print(parsed.config, parsed.secrets), message);
      audit(admin.username, "s3", "test", true, [], message);
      res.json({ ok: true, message, testedAt: proof.at });
    } catch (error) {
      fail(res, error, [parsed.secrets.accessKeyId, parsed.secrets.secretAccessKey], admin.username, "s3", "test");
    }
  });

  app.post("/api/system-settings/s3/save", (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const parsed = parseS3(req.body, secrets().s3);
    if (parsed.error) {
      res.status(400).json({ message: parsed.error });
      return;
    }
    const proof = proofMatches("s3", s3Print(parsed.config, parsed.secrets));
    if (!proof) {
      res.status(400).json({ message: "กรุณาทดสอบการเชื่อมต่อให้ผ่านก่อนบันทึก หากแก้ไขค่าหลังการทดสอบ ต้องทดสอบใหม่" });
      return;
    }
    saveArea("s3", parsed.config, parsed.secrets, proof, admin.username);
    res.json({ ok: true, settings: s3View() });
  });

  app.post("/api/system-settings/s3/rollback", (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    if (!rollbackArea("s3", admin.username)) {
      res.status(409).json({ message: "ไม่มีการตั้งค่าเดิมให้ย้อนกลับ" });
      return;
    }
    res.json({ ok: true, settings: s3View() });
  });

  app.get("/api/system-settings/s3/object", async (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const storedActive = settings().s3.active;
    const active = storedActive && storedActive.config ? storedActive.config : null;
    if (!active) {
      res.status(409).json({ message: "ยังไม่มีการตั้งค่าที่จัดเก็บไฟล์ที่ใช้งานได้" });
      return;
    }
    const key = text(Array.isArray(req.query.key) ? "" : req.query.key, 512);
    const prefix = active.prefix ? `${active.prefix.replace(/\/+$/, "")}/` : "";
    if (!key || key.includes("..") || key.includes("\\") || !key.startsWith(prefix) || key.endsWith("/")) {
      res.status(403).json({ message: "ไม่มีสิทธิ์เปิดดูหรือดาวน์โหลดไฟล์นี้" });
      return;
    }
    try {
      const body = await readPrivateObject(active, secrets().s3, key);
      audit(admin.username, "s3", "read", true, ["key"], "เปิดอ่านเอกสารส่วนตัว");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Disposition", "attachment");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.type("application/octet-stream").send(body);
    } catch (error) {
      fail(res, error, [secrets().s3.accessKeyId, secrets().s3.secretAccessKey], admin.username, "s3", "read");
    }
  });

  app.post("/api/system-settings/smtp/test", async (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const parsed = parseSmtp(req.body, secrets().smtp);
    if (parsed.error) {
      res.status(400).json({ message: parsed.error });
      return;
    }
    try {
      const message = await checkSmtp(parsed.config, parsed.secrets);
      const proof = rememberProof("smtp", smtpPrint(parsed.config, parsed.secrets), message);
      audit(admin.username, "smtp", "test", true, [], message);
      res.json({ ok: true, message, testedAt: proof.at });
    } catch (error) {
      fail(res, error, Object.values(parsed.secrets), admin.username, "smtp", "test");
    }
  });

  app.post("/api/system-settings/smtp/send", async (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const parsed = parseSmtp(req.body, secrets().smtp);
    if (parsed.error) {
      res.status(400).json({ message: parsed.error });
      return;
    }
    const to = text(req.body?.to, 128);
    if (!to || !emailOk(to)) {
      res.status(400).json({ message: "รูปแบบอีเมลผู้รับไม่ถูกต้อง" });
      return;
    }
    try {
      const message = await sendSmtp(parsed.config, parsed.secrets, mailText(parsed.config, to));
      rememberProof("smtp", smtpPrint(parsed.config, parsed.secrets), message);
      audit(admin.username, "smtp", "send", true, ["to"], message);
      res.json({ ok: true, message, testedAt: new Date().toISOString() });
    } catch (error) {
      fail(res, error, Object.values(parsed.secrets), admin.username, "smtp", "send");
    }
  });

  app.post("/api/system-settings/smtp/save", (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    const parsed = parseSmtp(req.body, secrets().smtp);
    if (parsed.error) {
      res.status(400).json({ message: parsed.error });
      return;
    }
    const proof = proofMatches("smtp", smtpPrint(parsed.config, parsed.secrets));
    if (!proof) {
      res.status(400).json({ message: "กรุณาทดสอบการเชื่อมต่อให้ผ่านก่อนบันทึก หากแก้ไขค่าหลังการทดสอบ ต้องทดสอบใหม่" });
      return;
    }
    saveArea("smtp", parsed.config, parsed.secrets, proof, admin.username);
    res.json({ ok: true, settings: smtpView() });
  });

  app.post("/api/system-settings/smtp/rollback", (req, res) => {
    const admin = requireAdmin(req, res);
    if (!admin) return;
    if (!rollbackArea("smtp", admin.username)) {
      res.status(409).json({ message: "ไม่มีการตั้งค่าเดิมให้ย้อนกลับ" });
      return;
    }
    res.json({ ok: true, settings: smtpView() });
  });
}
