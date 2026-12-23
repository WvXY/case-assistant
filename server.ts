import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { geminiRouter } from "./server/routes";
import { brandingMiddleware } from "./server/config/branding";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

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

// Vite / Static Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    // Only serve frontend assets, never the server bundle or its source map.
    app.use('/assets', express.static(path.join(distPath, 'assets')));
    app.get('/{*all}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Case Assistant server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
