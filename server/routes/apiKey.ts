import { Router } from "express";
import { getGeminiClient } from "../geminiClient";

export const apiKeyRouter = Router();

// Verify an API key works (used by the Settings "Test key" button)
apiKeyRouter.post("/verify-key", async (req, res) => {
  try {
    const ai = getGeminiClient(req);
    const pager = await ai.models.list({ config: { pageSize: 1 } });
    res.json({ ok: true, sampleModel: pager.page?.[0]?.name || null });
  } catch (error: any) {
    let message = error?.message || String(error);
    try {
      // Gemini errors arrive as a JSON string; surface just the human-readable part
      message = JSON.parse(message)?.error?.message || message;
    } catch (_) {}
    const status = message.includes("No Gemini API key configured") ? 401 : 400;
    res.status(status).json({ ok: false, error: message.substring(0, 300) });
  }
});
