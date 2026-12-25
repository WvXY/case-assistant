import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { app } from "./server/app";

const PORT = Number(process.env.PORT) || 3000;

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
    app.use('/assets', express.static(path.join(distPath, 'assets')), (_req, res) => {
      // A stale chunk URL must not fall through to the HTML entry point.
      res.status(404).set('Cache-Control', 'no-store').end();
    });
    app.get('/{*all}', (_req, res) => {
      res.set('Cache-Control', 'no-cache, must-revalidate').sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Case Assistant server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
