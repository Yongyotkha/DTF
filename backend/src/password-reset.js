import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const accountsFile = path.join(root, "accounts.json");
const outboxFile = path.join(root, "outbox.json");

const otpTtlMs = 5 * 60 * 1000;
const resetTtlMs = 10 * 60 * 1000;
const requestWindowMs = 15 * 60 * 1000;
const maxRequests = 3;
const maxAttempts = 5;

const challenges = new Map();
const requestLog = new Map();

const roleLabel = {
  corporate: "ผู้ยื่นคำขอ",
  individual: "บุคคลธรรมดา",
  association: "สมาคมการค้า",
  staff: "เจ้าหน้าที่รับเรื่อง",
  director: "ผู้อำนวยการ",
  head: "หัวหน้ากลุ่ม",
  officer: "เจ้าหน้าที่",
  bureau: "เจ้าหน้าที่ บท.",
  committee: "คณะกรรมการ",
  interest: "ผู้มีส่วนได้เสีย",
  external: "หน่วยงานที่เกี่ยวข้อง",
  admin: "ผู้ดูแลระบบ",
};

function hash(value) {
  return createHash("sha256").update(value).digest("hex");
}

function same(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  mkdirSync(root, { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function accounts() {
  const rows = readJson(accountsFile, []);
  return Array.isArray(rows) ? rows : [];
}

function saveAccounts(rows) {
  writeJson(accountsFile, rows);
}

function deliver(message) {
  const box = readJson(outboxFile, []);
  const next = Array.isArray(box) ? box : [];
  next.push({ ...message, at: new Date().toISOString() });
  writeJson(outboxFile, next);
}

function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function emailOk(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(value));
}

function passwordOk(value) {
  return (
    value.length >= 8 &&
    value.length <= 16 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9]/.test(value)
  );
}

function maskEmail(email) {
  const [local, domain] = email.split("@");
  if (!domain) return "••••";
  const head = local.slice(0, 1);
  const tail = local.length > 2 ? local.slice(-1) : "";
  return `${head}•••${tail}@${domain}`;
}

function maskUsername(username) {
  const id = String(username);
  if (id.length <= 4) return "••••";
  return `${id.slice(0, 4)}••••${id.slice(-2)}`;
}

function isSsoOnly(account) {
  return account.auth === "sso" || (!account.password && !!account.provider);
}

function eligible(account, email) {
  return account.active !== false && normalizeEmail(account.email) === email;
}

function labelOf(account) {
  if (account.person) return account.person;
  return roleLabel[account.role] || "บัญชีผู้ใช้";
}

function publicAccount(account, handle) {
  return {
    handle,
    masked: maskUsername(account.username),
    label: labelOf(account),
  };
}

function pruneRequests(key, now) {
  const stamps = (requestLog.get(key) || []).filter((at) => now - at < requestWindowMs);
  requestLog.set(key, stamps);
  return stamps;
}

function tooManyRequests(email, ip, now, scope = "") {
  const prefix = scope ? `${scope}:` : "";
  return pruneRequests(`${prefix}email:${email}`, now).length >= maxRequests || pruneRequests(`${prefix}ip:${ip}`, now).length >= maxRequests * 4;
}

function markRequest(email, ip, now, scope = "") {
  const prefix = scope ? `${scope}:` : "";
  for (const key of [`${prefix}email:${email}`, `${prefix}ip:${ip}`]) {
    const stamps = pruneRequests(key, now);
    stamps.push(now);
    requestLog.set(key, stamps);
  }
}

function newOtp() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function requestReset(email, ip) {
  const normalized = normalizeEmail(email);
  if (!emailOk(normalized)) return { status: 400, body: { error: "email" } };
  const now = Date.now();
  if (tooManyRequests(normalized, ip, now)) return { status: 429, body: { error: "rate" } };
  markRequest(normalized, ip, now);

  const matches = accounts().filter((account) => eligible(account, normalized));
  const passwordAccounts = matches.filter((account) => !isSsoOnly(account));
  if (matches.length && !passwordAccounts.length) {
    challenges.delete(normalized);
    return {
      status: 200,
      body: {
        accepted: true,
        recovery: "sso",
        provider: matches.find((account) => account.provider)?.provider || "",
      },
    };
  }

  const otp = passwordAccounts.length ? newOtp() : "";
  const expiresAt = now + otpTtlMs;
  if (!otp) challenges.delete(normalized);
  if (otp) {
    challenges.set(normalized, {
      otpHash: hash(otp),
      expiresAt,
      attempts: 0,
      used: false,
      accounts: passwordAccounts.map((account) => ({
        username: account.username,
        handle: randomBytes(8).toString("hex"),
      })),
      reset: null,
    });
    deliver({
      kind: "otp",
      to: normalized,
      subject: "รหัส OTP สำหรับตั้งรหัสผ่านใหม่",
      text: `รหัส OTP ของท่านคือ ${otp} ใช้ได้ภายใน 5 นาที และใช้ได้เพียงครั้งเดียว`,
    });
  }

  return {
    status: 200,
    body: {
      accepted: true,
      recovery: "otp",
      maskedEmail: maskEmail(normalized),
      expiresIn: Math.floor(otpTtlMs / 1000),
    },
  };
}

export function verifyReset(email, otp) {
  const normalized = normalizeEmail(email);
  const code = String(otp ?? "").replace(/\D/g, "");
  const challenge = challenges.get(normalized);
  const now = Date.now();
  const failed = { status: 400, body: { error: "otp" } };
  if (!challenge || challenge.used || !challenge.otpHash) return failed;
  if (challenge.expiresAt <= now || challenge.attempts >= maxAttempts) return failed;
  challenge.attempts += 1;
  if (code.length !== 6 || !same(challenge.otpHash, hash(code))) return failed;

  challenge.used = true;
  const token = randomBytes(32).toString("hex");
  challenge.reset = {
    tokenHash: hash(token),
    expiresAt: now + resetTtlMs,
    used: false,
    username: "",
  };
  const rows = accounts();
  const choices = challenge.accounts
    .map((item) => {
      const account = rows.find((row) => row.username === item.username && row.active !== false && !isSsoOnly(row));
      return account ? publicAccount(account, item.handle) : null;
    })
    .filter(Boolean);
  if (!choices.length) return failed;
  return {
    status: 200,
    body: {
      resetToken: token,
      expiresIn: Math.floor(resetTtlMs / 1000),
      accounts: choices,
    },
  };
}

export function completeReset(email, token, handle, password) {
  const normalized = normalizeEmail(email);
  const challenge = challenges.get(normalized);
  const now = Date.now();
  const failed = { status: 400, body: { error: "reset" } };
  if (!challenge?.reset || challenge.reset.used || challenge.reset.expiresAt <= now) return failed;
  if (!token || !same(challenge.reset.tokenHash, hash(token))) return failed;
  if (!passwordOk(String(password ?? ""))) return { status: 400, body: { error: "password" } };

  const chosen = challenge.accounts.find((item) => item.handle === handle);
  if (!chosen) return failed;
  const rows = accounts();
  const account = rows.find((row) => row.username === chosen.username);
  if (!account || account.active === false || isSsoOnly(account)) return failed;

  account.password = String(password);
  account.sessionVersion = Number(account.sessionVersion || 0) + 1;
  challenge.reset.used = true;
  challenge.reset.username = account.username;
  saveAccounts(rows);
  deliver({
    kind: "password-changed",
    to: normalized,
    subject: "แจ้งเตือนการเปลี่ยนรหัสผ่านสำเร็จ",
    text: "รหัสผ่านของท่านถูกเปลี่ยนแปลงแล้ว หากท่านไม่ได้เป็นผู้ดำเนินการ กรุณาติดต่อกรมการค้าต่างประเทศ",
  });
  return { status: 200, body: { ok: true, username: account.username } };
}

export { hash, same, deliver, newOtp, maskEmail, accounts as loadAccounts, saveAccounts, tooManyRequests, markRequest, otpTtlMs, maxAttempts };

export function registerPasswordReset(app) {
  app.post("/api/password-reset/request", (req, res) => {
    const result = requestReset(req.body?.email, req.ip || "");
    res.status(result.status).json(result.body);
  });
  app.post("/api/password-reset/verify", (req, res) => {
    const result = verifyReset(req.body?.email, req.body?.otp);
    res.status(result.status).json(result.body);
  });
  app.post("/api/password-reset/complete", (req, res) => {
    const result = completeReset(req.body?.email, req.body?.resetToken, req.body?.handle, req.body?.password);
    res.status(result.status).json(result.body);
  });
}
