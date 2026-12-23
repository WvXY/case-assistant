import { Router } from 'express';
import { QUICK_VARIANTS_CONFIG, splitQuickReply } from '../../shared/quickReplyVariants';
import { DEFAULT_MODEL } from '../config/models';
import { getGeminiClient } from '../geminiClient';
import { writeSSE } from '../utils/sse';
import { publicAiError } from '../utils/aiError';
import { buildQuickEmailPrompt } from '../prompts/specializedPrompts';
import { reviewDraft } from '../draftReview';
import { cleanPlainTextOutput, score, sseRoute } from './helpers';

export const quickEmailRouter = Router();

const languages = ['AUTO', 'EN', 'TC', 'SC', 'JP', 'KR'];
const textOf = (value: unknown) => typeof value === 'string' ? value.trim() : '';

// New clients request one length per connection. Keep the original all-in-one
// request usable, without letting a failed stream end its siblings' response.
quickEmailRouter.post('/quick-email-variants-stream', sseRoute('Quick replies', async (req, res) => {
  const body = req.body ?? {};
  const quickNotes = textOf(body.quickNotes);
  const previousEmail = textOf(body.previousEmail);
  const variants = QUICK_VARIANTS_CONFIG.filter(({ id }) => body.variantId === undefined || id === body.variantId);
  if (!quickNotes || !variants.length) {
    writeSSE(res, { error: !quickNotes ? 'Add your notes first.' : 'Unknown reply length.' });
    res.end();
    return;
  }

  const ai = getGeminiClient(req);
  const model = textOf(body.model) || DEFAULT_MODEL;
  const directness = score(body.directness, 50);
  const empathy = score(body.empathy, 50);
  const userNamesByLanguage = Object.fromEntries(languages.map((lang) => [lang, textOf(body.userNamesByLanguage?.[lang])]));
  const source = [
    previousEmail && `CUSTOMER'S EMAIL:\n${previousEmail}`,
    `REPLY NOTES:\n${quickNotes}`,
  ].filter(Boolean).join('\n\n');

  const results = await Promise.all(variants.map(async ({ id, label, badge, tagline, lengthDirective }) => {
    try {
      const prompt = buildQuickEmailPrompt({
        previousEmail,
        quickNotes,
        userName: textOf(body.userName),
        userNamesByLanguage,
        directness,
        empathy,
        language: languages.includes(body.language) ? body.language : 'AUTO',
        // The existing prompt's version block follows the common tone instructions.
        toneLabel: `Reply length: ${label}`,
        toneDirective: `${lengthDirective} Apply this only to the customer email. Keep the chosen tone, facts, greeting, signature and internal note format intact.`,
        internalNoteTemplate: textOf(body.internalNoteTemplate),
      });
      const stream = await ai.models.generateContentStream({ model, contents: prompt });
      let draft = '';
      for await (const chunk of stream) {
        if (res.destroyed) return;
        const reason = chunk.candidates?.[0]?.finishReason;
        if (reason && reason !== 'STOP' && reason !== 'FINISH_REASON_UNSPECIFIED') throw new Error(reason);
        if (chunk.text) {
          draft += chunk.text;
          writeSSE(res, { variantId: id, text: cleanPlainTextOutput(draft) });
        }
      }
      if (res.destroyed) return;
      // Review the customer email in isolation. The reviewer must not rewrite the note boundary.
      const { email, note } = splitQuickReply(cleanPlainTextOutput(draft));
      if (!email.trim()) throw new Error('Empty reply');
      const reviewed = await reviewDraft(ai, model, source, email);
      const text = note ? `${reviewed.text.trimEnd()}\n\n${note}` : reviewed.text;
      const { review } = reviewed;
      if (res.destroyed) return;
      writeSSE(res, { variantId: id, text, review });
      return { id, label, badge, tagline, directness, empathy, fullText: text };
    } catch (error) {
      if (!res.destroyed) writeSSE(res, { variantId: id, variantError: publicAiError(error).error });
    }
  }));
  if (!res.destroyed) {
    writeSSE(res, { done: true, variants: results.filter(Boolean) });
    res.end();
  }
}));
