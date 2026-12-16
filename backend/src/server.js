import express from "express";
import { registerEmailVerify } from "./email-verify.js";
import { registerPasswordReset } from "./password-reset.js";
import { registerSystemSettings } from "./system-settings.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use((req, res, next) => {
  const origin = req.headers.origin || "";
  if (/^http:\/\/(localhost|127\.0\.0\.1):4200$/.test(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-DFT-User, X-DFT-Session");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "dft-backend" });
});

registerPasswordReset(app);
registerEmailVerify(app);
registerSystemSettings(app);

app.listen(port, () => {
  console.log(`DFT backend listening on http://127.0.0.1:${port}`);
});
