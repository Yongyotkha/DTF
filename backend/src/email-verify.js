import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  deliver,
  emailOk,
  loadAccounts,
  markRequest,
  maskEmail,
  maxAttempts,
  newOtp,
  otpTtlMs,
  same,
  hash,
  saveAccounts,
  tooManyRequests,
} from "./password-reset.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const stateFile = path.join(root, "dev-email-verify.json");
const scope = "email-verify";

/** บัญชีทดสอบ — ใช้ได้เฉพาะเมื่อไม่ใช่ production และไม่ถูกเขียนลง accounts.json */
const testAccount = {
  username: "1990000000001",
  password: "Demo@123",
  role: "corporate",
  email: "unverified.test@dft.go.th",
  person: "นายทดสอบ ยังไม่ยืนยันอีเมล",
  group: "ผู้ยื่นคำขอ",
  active: true,
  auth: "password",
  emailVerified: false,
  identityVerified: false,
  sessionVersion: 0,
};

const challenges = new Map();

export function isProduction() {
  return process.env.NODE_ENV === "production";
}

function readState() {
  try {
    const parsed = JSON.parse(readFileSync(stateFile, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeState(value) {
  mkdirSync(root, { recursive: true });
  writeFileSync(stateFile, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function devRecord() {
  if (isProduction()) return null;
  const saved = readState();
  return {
    ...testAccount,
    emailVerified: saved.emailVerified === true,
    identityVerified: saved.identityVerified === true,
    active: saved.active === false ? false : true,
    dev: true,
  };
}

function rememberDev(patch) {
  const saved = readState();
  writeState({
    emailVerified: saved.emailVerified === true,
    identityVerified: saved.identityVerified === true,
    active: saved.active === false ? false : true,
    ...patch,
  });
}

function findAccount(username) {
  const id = String(username ?? "").trim();
  const dev = devRecord();
  if (dev && dev.username === id) return dev;
  return loadAccounts().find((row) => row.username === id) || null;
}

function noStore(res) {
  res.setHeader("Cache-Control", "no-store");
}

function send(res, result) {
  noStore(res);
  res.status(result.status).json(result.body);
}

export function loginGate(username, password) {
  const account = findAccount(username);
  if (!account) return { status: 200, body: { ok: true, gate: "skip" } };
  const secret = String(password ?? "");
  if (account.dev && account.password !== secret) {
    return { status: 401, body: { ok: false, error: "credentials" } };
  }
  if (!account.dev && account.password !== secret) {
    return { status: 200, body: { ok: true, gate: "skip" } };
  }
  if (account.active === false) return { status: 403, body: { ok: false, error: "inactive" } };
  if (account.emailVerified === false) {
    return {
      status: 403,
      body: { ok: false, error: "email-unverified", maskedEmail: maskEmail(String(account.email || "")) },
    };
  }
  return { status: 200, body: { ok: true, gate: "pass" } };
}

function eligibleAccount(username, password) {
  const account = findAccount(username);
  if (!account || String(account.password ?? "") !== String(password ?? "")) return null;
  return account;
}

export function requestEmailOtp(username, password, ip) {
  const account = eligibleAccount(username, password);
  if (!account) return { status: 401, body: { ok: false, error: "credentials" } };
  if (account.active === false) return { status: 403, body: { ok: false, error: "inactive" } };
  if (account.emailVerified !== false) return { status: 409, body: { ok: false, error: "verified" } };
  const email = String(account.email || "");
  if (!emailOk(email)) return { status: 400, body: { ok: false, error: "email" } };

  const now = Date.now();
  if (tooManyRequests(email, ip, now, scope)) return { status: 429, body: { ok: false, error: "rate" } };
  markRequest(email, ip, now, scope);

  const otp = newOtp();
  const id = String(account.username);
  challenges.set(id, {
    otpHash: hash(otp),
    expiresAt: now + otpTtlMs,
    attempts: 0,
    used: false,
  });
  try {
    deliver({
      kind: "email-verify",
      to: email,
      subject: "รหัส OTP สำหรับยืนยันอีเมล",
      text: `รหัส OTP ของท่านคือ ${otp} ใช้ได้ภายใน 5 นาที และใช้ได้เพียงครั้งเดียว`,
    });
  } catch {
    challenges.delete(id);
    return { status: 502, body: { ok: false, error: "mail" } };
  }
  return {
    status: 200,
    body: {
      ok: true,
      maskedEmail: maskEmail(email),
      expiresIn: Math.floor(otpTtlMs / 1000),
    },
  };
}

export function confirmEmailOtp(username, otp) {
  const id = String(username ?? "").trim();
  const account = findAccount(id);
  const challenge = challenges.get(id);
  const code = String(otp ?? "").replace(/\D/g, "");
  const now = Date.now();
  if (!account || account.emailVerified !== false) return { status: 400, body: { ok: false, error: "otp" } };
  if (!challenge || challenge.used || !challenge.otpHash) return { status: 400, body: { ok: false, error: "otp" } };
  if (challenge.expiresAt <= now) return { status: 400, body: { ok: false, error: "expired" } };
  if (challenge.attempts >= maxAttempts) return { status: 400, body: { ok: false, error: "attempts" } };
  challenge.attempts += 1;
  if (code.length !== 6 || !same(challenge.otpHash, hash(code))) {
    return { status: 400, body: { ok: false, error: "otp" } };
  }

  challenge.used = true;
  challenges.delete(id);
  if (account.dev) {
    rememberDev({ emailVerified: true });
  } else {
    const rows = loadAccounts();
    const row = rows.find((item) => item.username === id);
    if (!row) return { status: 400, body: { ok: false, error: "otp" } };
    row.emailVerified = true;
    saveAccounts(rows);
  }
  const saved = findAccount(id);
  return {
    status: 200,
    body: {
      ok: true,
      emailVerified: saved?.emailVerified === true,
      identityVerified: saved?.identityVerified === true,
      active: saved?.active !== false,
    },
  };
}

export function resetDevEmail(username) {
  if (isProduction()) return { status: 404, body: { ok: false, error: "unavailable" } };
  const dev = devRecord();
  const id = String(username ?? "").trim();
  if (!dev || dev.username !== id) return { status: 404, body: { ok: false, error: "unavailable" } };
  challenges.delete(id);
  rememberDev({ emailVerified: false });
  return { status: 200, body: { ok: true, emailVerified: false, identityVerified: dev.identityVerified === true, active: dev.active !== false } };
}

export function devLogin() {
  if (isProduction()) return { status: 404, body: { ok: false } };
  const dev = devRecord();
  if (!dev) return { status: 404, body: { ok: false } };
  return {
    status: 200,
    body: {
      ok: true,
      username: dev.username,
      password: dev.password,
      email: dev.email,
      person: dev.person,
      role: dev.role,
      group: dev.group,
      emailVerified: dev.emailVerified === true,
      identityVerified: dev.identityVerified === true,
      active: dev.active !== false,
    },
  };
}

export function registerEmailVerify(app) {
  app.post("/api/auth/login", (req, res) => {
    send(res, loginGate(req.body?.username, req.body?.password));
  });
  app.get("/api/auth/unverified-demo", (_req, res) => {
    send(res, devLogin());
  });
  app.post("/api/email-verify/request", (req, res) => {
    send(res, requestEmailOtp(req.body?.username, req.body?.password, req.ip || ""));
  });
  app.post("/api/email-verify/confirm", (req, res) => {
    send(res, confirmEmailOtp(req.body?.username, req.body?.otp));
  });
  app.post("/api/email-verify/reset", (req, res) => {
    send(res, resetDevEmail(req.body?.username));
  });
}
