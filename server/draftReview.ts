import type { GoogleGenAI } from "@google/genai";
import { buildDraftReviewPrompt } from "./prompts/draftReviewPrompt";
import { cleanPlainTextOutput, generateJson } from "./routes/helpers";

export interface DraftReview {
  /** Why each correction was made. */
  changes: string[];
  /** Unanswered questions and dropped facts, for the engineer to handle. */
  missing: string[];
  /** True when the check could not run; the draft is unchanged. */
  failed?: boolean;
}

/**
 * Checks a draft against the material it was written from and corrects unsupported claims.
 * Only exact, unambiguous replacements are applied. A failed check never loses the draft.
 */
export async function reviewDraft(ai: GoogleGenAI, model: string, source: string, draft: string): Promise<{ text: string; review?: DraftReview }> {
  if (!draft.trim()) return { text: draft };
  try {
    const parsed = await generateJson(ai, model, buildDraftReviewPrompt(source, draft), "Empty response from draft check.");
    let text = draft;
    const changes: string[] = [];
    for (const edit of Array.isArray(parsed?.edits) ? parsed.edits : []) {
      const find = typeof edit?.find === "string" ? edit.find : "";
      if (!find.trim() || typeof edit.replace !== "string" || edit.replace === find) continue;
      const at = text.indexOf(find);
      if (at === -1 || text.indexOf(find, at + 1) !== -1) continue;
      text = text.slice(0, at) + edit.replace + text.slice(at + find.length);
      changes.push(String(edit.reason || `Corrected "${find}"`));
    }
    const missing = (Array.isArray(parsed?.missing) ? parsed.missing : []).map(String).filter((m: string) => m.trim());
    return text.trim() ? { text: cleanPlainTextOutput(text), review: { changes, missing } } : { text: draft, review: { changes: [], missing } };
  } catch (error: any) {
    console.error("Draft check failed:", error?.message || error);
    return { text: draft, review: { changes: [], missing: [], failed: true } };
  }
}
