import { publicAiError } from "./aiError";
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

export function writeSSEError(res: Response, error: unknown): void {
  writeSSE(res, { error: publicAiError(error).error });
  res.end();
}
