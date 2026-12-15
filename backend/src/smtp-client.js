import { once } from "node:events";
import net from "node:net";
import tls from "node:tls";
import { assertAllowedHost } from "./net-guard.js";

function reader(socket) {
  let buffer = "";
  const waiters = [];
  const push = (chunk) => {
    buffer += chunk.toString("utf8");
    flush();
  };
  const fail = (error) => {
    while (waiters.length) waiters.shift().reject(error);
  };
  const closed = () => fail(Object.assign(new Error("การเชื่อมต่อ Mail Server ถูกปิด"), { code: "closed" }));
  function flush() {
    if (!waiters.length) return;
    const lines = buffer.split("\r\n");
    const complete = lines.slice(0, -1);
    const last = complete[complete.length - 1] || "";
    if (!complete.length || !/^\d{3} /.test(last)) return;
    buffer = lines[lines.length - 1] || "";
    waiters.shift().resolve({ code: Number(last.slice(0, 3)), lines: complete });
  }
  socket.on("data", push);
  socket.on("error", fail);
  socket.on("close", closed);
  return {
    next() {
      return new Promise((resolve, reject) => {
        waiters.push({ resolve, reject });
        flush();
      });
    },
    stop() {
      socket.off("data", push);
      socket.off("error", fail);
      socket.off("close", closed);
    },
  };
}

function connectPlain(host, port) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port, timeout: 10000 }, () => resolve(socket));
    socket.once("error", (error) => reject(mapSocketError(error)));
    socket.once("timeout", () => {
      socket.destroy();
      reject(Object.assign(new Error("หมดเวลารอการตอบกลับจาก Mail Server"), { code: "timeout" }));
    });
  });
}

function mapSocketError(error) {
  if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND" || error.code === "EHOSTUNREACH") {
    return Object.assign(new Error("ไม่สามารถเชื่อมต่อ Mail Server ตาม Host และ Port ที่ระบุ"), { code: "connect" });
  }
  const code = String(error.code || "");
  if (code.startsWith("CERT") || code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" || code === "DEPTH_ZERO_SELF_SIGNED_CERT" || code === "ERR_TLS_CERT_ALTNAME_INVALID") {
    return Object.assign(new Error("ใบรับรอง TLS ของ Mail Server ไม่ผ่านการตรวจสอบ"), { code: "tls" });
  }
  if (error.code === "timeout") return Object.assign(new Error("หมดเวลารอการตอบกลับจาก Mail Server"), { code: "timeout" });
  return error;
}

async function upgrade(socket, host) {
  const secure = tls.connect({ socket, servername: host, rejectUnauthorized: true, minVersion: "TLSv1.2" });
  secure.setTimeout(10000);
  try {
    await once(secure, "secure");
  } catch (error) {
    throw mapSocketError(error);
  }
  return secure;
}

function smtpError(reply) {
  if (reply.code === 535 || reply.code === 534 || reply.code === 530) return "การยืนยันตัวตนกับ Mail Server ไม่สำเร็จ";
  if (reply.code === 454) return "Mail Server ขอให้ใช้การเชื่อมต่อที่เข้ารหัส";
  return `Mail Server ตอบกลับรหัส ${reply.code}`;
}

function connectTls(host, port) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port, servername: host, rejectUnauthorized: true, minVersion: "TLSv1.2" }, () => resolve(socket));
    socket.setTimeout(10000, () => {
      socket.destroy();
      reject(Object.assign(new Error("หมดเวลารอการตอบกลับจาก Mail Server"), { code: "timeout" }));
    });
    socket.once("error", (error) => reject(mapSocketError(error)));
  });
}

async function session(config, secrets) {
  await assertAllowedHost(config.host);
  let socket = config.encryption === "ssl" ? await connectTls(config.host, config.port) : await connectPlain(config.host, config.port);
  let read = reader(socket);
  const send = async (line, codes) => {
    socket.write(`${line}\r\n`);
    const reply = await read.next();
    if (!codes.includes(reply.code)) {
      throw Object.assign(new Error(smtpError(reply)), { code: "smtp", reply });
    }
    return reply;
  };
  try {
    const greet = await read.next();
    if (greet.code !== 220) throw Object.assign(new Error(smtpError(greet)), { code: "smtp", reply: greet });
    await send("EHLO dft.local", [250]);
    if (config.encryption === "starttls") {
      await send("STARTTLS", [220]);
      read.stop();
      socket = await upgrade(socket, config.host);
      read = reader(socket);
      await send("EHLO dft.local", [250]);
    }
    if (config.auth === "password" || config.auth === "app-password") {
      await send("AUTH LOGIN", [334]);
      await send(Buffer.from(config.username, "utf8").toString("base64"), [334]);
      await send(Buffer.from(secrets.password, "utf8").toString("base64"), [235]);
    } else if (config.auth === "oauth2") {
      const token = await refreshToken(config, secrets);
      const raw = `user=${config.username}\u0001auth=Bearer ${token}\u0001\u0001`;
      await send(`AUTH XOAUTH2 ${Buffer.from(raw, "utf8").toString("base64")}`, [235]);
    }
    return {
      async mail(message) {
        await send(`MAIL FROM:<${message.from}>`, [250]);
        await send(`RCPT TO:<${message.to}>`, [250, 251]);
        await send("DATA", [354]);
        const data = message.data.replace(/^\./gm, "..");
        socket.write(`${data}\r\n.\r\n`);
        const reply = await read.next();
        if (reply.code !== 250) throw Object.assign(new Error(smtpError(reply)), { code: "smtp", reply });
      },
      async quit() {
        try { await send("QUIT", [221, 250]); } catch { /* ปิดการเชื่อมต่อแม้ปลายทางไม่ตอบ */ }
        socket.end();
      },
    };
  } catch (error) {
    socket.destroy();
    throw error.code ? error : mapSocketError(error);
  }
}

async function refreshToken(config, secrets) {
  const url = new URL(config.tokenUrl);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw Object.assign(new Error("Token URL ของ OAuth2 ต้องเป็น HTTPS"), { code: "host" });
  }
  await assertAllowedHost(url.hostname);
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: secrets.refreshToken,
    client_id: secrets.clientId,
    client_secret: secrets.clientSecret,
  });
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw Object.assign(new Error("ไม่สามารถติดต่อเซิร์ฟเวอร์ OAuth2 ได้"), { code: "oauth" });
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || typeof payload.access_token !== "string" || !payload.access_token) {
    throw Object.assign(new Error("ไม่สามารถขอ Access Token สำหรับ OAuth2 ได้"), { code: "oauth" });
  }
  return payload.access_token;
}

export async function checkSmtp(config, secrets) {
  const open = await session(config, secrets);
  await open.quit();
  return config.auth === "trusted-relay"
    ? "เชื่อมต่อ Mail Server แบบ Trusted Relay ได้"
    : "เชื่อมต่อ Mail Server และยืนยันตัวตนได้";
}

export async function sendSmtp(config, secrets, message) {
  const open = await session(config, secrets);
  try {
    await open.mail(message);
  } finally {
    await open.quit();
  }
  return "ส่งอีเมลทดสอบแล้ว";
}

export function mailText(config, to) {
  const subject = `=?UTF-8?B?${Buffer.from("ทดสอบการส่งอีเมลจากระบบ DFT", "utf8").toString("base64")}?=`;
  const name = String(config.fromName).replace(/["\r\n]/g, "").trim();
  const lines = [
    `From: "${name}" <${config.fromEmail}>`,
    `To: <${to}>`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 8bit",
  ];
  if (config.replyTo) lines.push(`Reply-To: <${config.replyTo}>`);
  lines.push("", "นี่คืออีเมลทดสอบการตั้งค่า SMTP ของระบบ DFT", "หากท่านไม่ได้เป็นผู้ขอให้ทดสอบ กรุณาติดต่อผู้ดูแลระบบ");
  return { from: config.fromEmail, to, data: lines.join("\r\n") };
}
