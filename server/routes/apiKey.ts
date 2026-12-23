import { publicAiError } from "../utils/aiError";
import { Router } from "express";
import { getGeminiClient } from "../geminiClient";

export const apiKeyRouter = Router();

// Verify an API key works (used by the Settings "Test key" button)
apiKeyRouter.post("/verify-key", async (req, res) => {
  try {
    const ai = getGeminiClient(req);
    const pager = await ai.models.list({ config: { pageSize: 1 } });
    res.json({ ok: true, sampleModel: pager.page?.[0]?.name || null });
  } catch (error) {
    const failure = publicAiError(error);
    res.status(failure.status).json({ ok: false, error: failure.error });
  }
});
