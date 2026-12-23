import express from "express";
import { geminiRouter } from "./routes";
import { brandingMiddleware } from "./config/branding";

/** The API, without static files. Shared by the Node server (server.ts) and Cloudflare Pages (functions/api). */
export const app = express();

app.use(express.json({ limit: "50mb" }));
// Do not return the parser's error (which can quote private request text).
const handleInvalidBody: express.ErrorRequestHandler = (err, _req, res, _next) => {
  const tooLarge = err.status === 413;
  res.status(tooLarge ? 413 : 400).json({ error: tooLarge ? "Request is too large." : "Invalid JSON request." });
};
app.use(handleInvalidBody);

// Health Check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", geminiKeyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
});

// Gemini API Routes
app.use("/api/gemini", brandingMiddleware, geminiRouter);
