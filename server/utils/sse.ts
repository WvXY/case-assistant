import type { Response } from "express";

export function initSSE(res: Response): void {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
}

export function writeSSE(res: Response, data: any): void {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

export function writeSSEError(res: Response, error: any): void {
  const message = error?.message || String(error);
  res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
  res.end();
}
