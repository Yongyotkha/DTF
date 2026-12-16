import { createHash, createHmac, randomBytes } from "node:crypto";
import http from "node:http";
import https from "node:https";
import { assertAllowedHost } from "./net-guard.js";

const emptyHash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

function encodeRfc3986(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

function encodeKey(key) {
  return key.split("/").map((part) => encodeRfc3986(part)).join("/");
}

function hostHeader(hostname, protocol, port) {
  const name = hostname.includes(":") && !hostname.startsWith("[") ? `[${hostname}]` : hostname;
  const normal = protocol === "https:" ? "443" : "80";
  if (!port || String(port) === normal) return name;
  return `${name}:${port}`;
}

function sign({ method, host, path, region, accessKeyId, secretAccessKey, sessionToken, extra, body, now }) {
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const payloadHash = body.length ? sha256(body) : emptyHash;
  const headers = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    ...extra,
  };
  if (sessionToken) headers["x-amz-security-token"] = sessionToken;
  const names = Object.keys(headers).map((name) => name.toLowerCase()).sort();
  const canonicalHeaders = names.map((name) => `${name}:${String(headers[name]).trim().replace(/\s+/g, " ")}\n`).join("");
  const signedHeaders = names.join(";");
  const canonical = [method, path, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${date}/${region}/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  let key = `AWS4${secretAccessKey}`;
  for (const part of [date, region, "s3", "aws4_request"]) key = createHmac("sha256", key).update(part).digest();
  const signature = createHmac("sha256", key).update(stringToSign).digest("hex");
  headers.authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  if (body.length) headers["content-length"] = String(body.length);
  return headers;
}

function request({ protocol, hostname, port, method, path, headers, body, maxBytes }) {
  const lib = protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request({
      protocol,
      hostname,
      port: port || undefined,
      method,
      path,
      headers,
      timeout: 10000,
      rejectUnauthorized: true,
    }, (res) => {
      const chunks = [];
      let size = 0;
      res.on("data", (chunk) => {
        size += chunk.length;
        if (size > maxBytes) {
          req.destroy(Object.assign(new Error("ไฟล์มีขนาดใหญ่เกินกว่าที่ระบบอนุญาต"), { code: "size" }));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", () => resolve({
        status: res.statusCode || 0,
        body: Buffer.concat(chunks),
      }));
    });
    req.on("timeout", () => req.destroy(Object.assign(new Error("หมดเวลารอการตอบกลับจากที่จัดเก็บไฟล์"), { code: "timeout" })));
    req.on("error", (error) => {
      if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND" || error.code === "EHOSTUNREACH") {
        reject(Object.assign(new Error("ไม่สามารถเชื่อมต่อ Endpoint ที่ระบุ"), { code: "connect" }));
        return;
      }
      if (String(error.message || "").includes("certificate") || String(error.code || "").startsWith("CERT") || error.code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" || error.code === "DEPTH_ZERO_SELF_SIGNED_CERT") {
        reject(Object.assign(new Error("ใบรับรอง TLS ของ Endpoint ไม่ผ่านการตรวจสอบ"), { code: "tls" }));
        return;
      }
      reject(error);
    });
    if (body.length) req.write(body);
    req.end();
  });
}

async function targetOf(config) {
  const pathStyle = config.provider !== "amazon" || config.forcePathStyle;
  if (config.provider === "amazon" && !config.endpoint) {
    const hostname = pathStyle ? `s3.${config.region}.amazonaws.com` : `${config.bucket}.s3.${config.region}.amazonaws.com`;
    await assertAllowedHost(hostname);
    return { protocol: "https:", hostname, port: "", pathStyle, host: hostHeader(hostname, "https:", "") };
  }
  const url = new URL(config.endpoint);
  await assertAllowedHost(url.hostname);
  const hostname = !pathStyle && config.provider === "amazon" ? `${config.bucket}.${url.hostname}` : url.hostname;
  return {
    protocol: url.protocol,
    hostname,
    port: url.port,
    pathStyle,
    host: hostHeader(hostname, url.protocol, url.port),
  };
}

function objectPath(target, bucket, key) {
  const encoded = encodeKey(key);
  return target.pathStyle ? `/${encodeRfc3986(bucket)}/${encoded}` : `/${encoded}`;
}

function bucketPath(target, bucket) {
  return target.pathStyle ? `/${encodeRfc3986(bucket)}` : "/";
}

function explain(status, body) {
  const code = body.toString("utf8").match(/<Code>([^<]{1,80})<\/Code>/)?.[1] || "";
  if (status === 301 || status === 307 || code === "PermanentRedirect" || code === "TemporaryRedirect") {
    return "Region หรือ Endpoint ไม่ตรงกับ Bucket และระบบไม่ติดตามการเปลี่ยนเส้นทาง";
  }
  if (status === 404 || code === "NoSuchBucket" || code === "NotFound") return "ไม่พบ Bucket ตามชื่อที่ระบุ";
  if (status === 403 || code === "AccessDenied" || code === "SignatureDoesNotMatch" || code === "InvalidAccessKeyId") {
    return "ที่จัดเก็บไฟล์ปฏิเสธการเข้าถึง กรุณาตรวจสอบสิทธิ์และข้อมูลยืนยันตัวตน";
  }
  if (status >= 200 && status < 300) return "";
  return code ? `ที่จัดเก็บไฟล์ตอบกลับ ${code}` : `ที่จัดเก็บไฟล์ตอบกลับรหัส ${status}`;
}

async function call(config, credentials, method, path, extra, body, maxBytes) {
  const target = await targetOf(config);
  const headers = sign({
    method,
    host: target.host,
    path,
    region: config.region,
    accessKeyId: credentials.accessKeyId,
    secretAccessKey: credentials.secretAccessKey,
    sessionToken: credentials.sessionToken || "",
    extra,
    body,
    now: new Date(),
  });
  const result = await request({
    protocol: target.protocol,
    hostname: target.hostname,
    port: target.port,
    method,
    path,
    headers,
    body,
    maxBytes,
  });
  if (result.status >= 300 && result.status < 400) {
    throw Object.assign(new Error("เซิร์ฟเวอร์ตอบกลับด้วยการเปลี่ยนเส้นทาง ซึ่งไม่อนุญาต"), { code: "redirect" });
  }
  return result;
}

async function credentialsFor(config, supplied) {
  if (config.auth === "iam") return loadIamCredentials();
  return {
    accessKeyId: supplied.accessKeyId,
    secretAccessKey: supplied.secretAccessKey,
    sessionToken: "",
  };
}

export async function loadIamCredentials() {
  if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
    return {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      sessionToken: process.env.AWS_SESSION_TOKEN || "",
    };
  }
  const relative = process.env.AWS_CONTAINER_CREDENTIALS_RELATIVE_URI || "";
  if (relative.startsWith("/") && !relative.includes("..")) {
    try {
      const response = await fetch(`http://169.254.170.2${relative}`, { redirect: "error", signal: AbortSignal.timeout(1500) });
      const payload = await response.json();
      if (response.ok && payload.AccessKeyId && payload.SecretAccessKey) {
        return { accessKeyId: payload.AccessKeyId, secretAccessKey: payload.SecretAccessKey, sessionToken: payload.Token || "" };
      }
    } catch {
      /* ลองอ่านจาก instance metadata ต่อ */
    }
  }
  try {
    const tokenResponse = await fetch("http://169.254.169.254/latest/api/token", {
      method: "PUT",
      headers: { "X-aws-ec2-metadata-token-ttl-seconds": "60" },
      redirect: "error",
      signal: AbortSignal.timeout(1500),
    });
    if (!tokenResponse.ok) throw new Error("iam");
    const token = await tokenResponse.text();
    const roleResponse = await fetch("http://169.254.169.254/latest/meta-data/iam/security-credentials/", {
      headers: { "X-aws-ec2-metadata-token": token },
      redirect: "error",
      signal: AbortSignal.timeout(1500),
    });
    if (!roleResponse.ok) throw new Error("iam");
    const roleName = (await roleResponse.text()).split("\n")[0].trim();
    if (!/^[A-Za-z0-9+=,.@_-]{1,128}$/.test(roleName)) throw new Error("iam");
    const credsResponse = await fetch(`http://169.254.169.254/latest/meta-data/iam/security-credentials/${encodeURIComponent(roleName)}`, {
      headers: { "X-aws-ec2-metadata-token": token },
      redirect: "error",
      signal: AbortSignal.timeout(1500),
    });
    const creds = await credsResponse.json();
    if (!credsResponse.ok || !creds.AccessKeyId || !creds.SecretAccessKey) throw new Error("iam");
    return { accessKeyId: creds.AccessKeyId, secretAccessKey: creds.SecretAccessKey, sessionToken: creds.Token || "" };
  } catch {
    throw Object.assign(new Error("ไม่พบ IAM Role หรือ Server Credentials บนเครื่องที่ให้บริการ"), { code: "iam" });
  }
}

export async function probeStorage(config, supplied) {
  const credentials = await credentialsFor(config, supplied);
  const target = await targetOf(config);
  const head = await call(config, credentials, "HEAD", bucketPath(target, config.bucket), {}, Buffer.alloc(0), 20000);
  const headError = explain(head.status, head.body);
  if (headError) throw Object.assign(new Error(headError), { code: "s3" });
  const key = `${config.prefix ? `${config.prefix.replace(/\/+$/, "")}/` : ""}_dft-connection-test/${randomBytes(8).toString("hex")}.txt`;
  const payload = Buffer.from(`dft-connection-test ${randomBytes(4).toString("hex")}`, "utf8");
  let put = await call(config, credentials, "PUT", objectPath(target, config.bucket, key), {
    "content-type": "text/plain",
    "x-amz-acl": "private",
  }, payload, 20000);
  const putCode = put.body.toString("utf8").match(/<Code>([^<]{1,80})<\/Code>/)?.[1] || "";
  if (put.status >= 400 && ["NotImplemented", "AccessControlListNotSupported", "InvalidArgument"].includes(putCode)) {
    put = await call(config, credentials, "PUT", objectPath(target, config.bucket, key), { "content-type": "text/plain" }, payload, 20000);
  }
  const putError = explain(put.status, put.body);
  if (putError) throw Object.assign(new Error(putError), { code: "s3" });
  let readError = null;
  try {
    const read = await call(config, credentials, "GET", objectPath(target, config.bucket, key), {}, Buffer.alloc(0), 20000);
    const reason = explain(read.status, read.body);
    if (reason) readError = Object.assign(new Error(reason), { code: "s3" });
    else if (!read.body.equals(payload)) readError = Object.assign(new Error("ไฟล์ทดสอบที่อ่านได้ไม่ตรงกับไฟล์ที่อัปโหลด"), { code: "s3" });
  } catch (error) {
    readError = error;
  }
  let removeError = null;
  try {
    const removed = await call(config, credentials, "DELETE", objectPath(target, config.bucket, key), {}, Buffer.alloc(0), 20000);
    const reason = explain(removed.status, removed.body);
    if (reason) removeError = Object.assign(new Error(reason), { code: "s3" });
  } catch (error) {
    removeError = error;
  }
  if (readError) throw readError;
  if (removeError) throw removeError;
  return "เข้าถึง Bucket อัปโหลด อ่าน และลบไฟล์ทดสอบได้ โดยไฟล์ทดสอบถูกกำหนดเป็น Private";
}

export async function readPrivateObject(config, supplied, key) {
  const credentials = await credentialsFor(config, supplied);
  const target = await targetOf(config);
  const result = await call(config, credentials, "GET", objectPath(target, config.bucket, key), {}, Buffer.alloc(0), 5000000);
  const error = explain(result.status, result.body);
  if (error) throw Object.assign(new Error(error), { code: "s3" });
  return result.body;
}
