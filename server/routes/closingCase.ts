import { Router } from 'express';
import { CASE_LANGUAGES, detectInboundCaseLanguage, type CaseLanguage } from '../../shared/caseLanguage';
import { splitQuickReply } from '../../shared/quickReplyVariants';
import { DEFAULT_MODEL } from '../config/models';
import { getGeminiClient } from '../geminiClient';
import { buildClosingCasePrompt, closingEmailPrompt, closingSource, type ClosingInput } from '../prompts/closingCasePrompt';
import { reviewDraft } from '../draftReview';
import { cleanPlainTextOutput, generateJson, jsonRoute, score, sseRoute, streamTextToSSE } from './helpers';

export const closingCaseRouter = Router();

const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
const asLanguage = (value: unknown) => CASE_LANGUAGES.find(code => code === text(value).toUpperCase());
const labels = { EN: 'English', JP: 'Japanese', TC: 'Traditional Chinese', SC: 'Simplified Chinese', KR: 'Korean' };

function readInput(body: Record<string, unknown>): ClosingInput {
  const names = body.userNamesByLanguage as Record<string, unknown> | undefined;
  return {
    caseNotes: text(body.caseNotes),
    closingType: body.closingType === 'GHOST' ? 'GHOST' : 'NORMAL',
    agentName: text(body.agentName),
    userNamesByLanguage: Object.fromEntries(CASE_LANGUAGES.map(code => [code, text(names?.[code])])),
    lastContactDate: text(body.lastContactDate),
    instructions: text(body.instructions),
    closingNoteTemplate: text(body.closingNoteTemplate),
    directness: score(body.directness, 50), empathy: score(body.empathy, 50), liability: score(body.liability, 50),
  };
}

// Existing API clients still receive all languages; the workspace requests one and caches later choices.
closingCaseRouter.post('/closing-case', jsonRoute('closing-case', async (req, res) => {
  const body = req.body ?? {};
  const input = readInput(body);
  if (!input.caseNotes) return res.status(400).json({ error: 'Case history is required.' });
  const ai = getGeminiClient(req);
  const model = text(body.model) || DEFAULT_MODEL;
  const requested = asLanguage(body.customerLanguage);
  const single = body.singleLanguage === true;
  const prompt = buildClosingCasePrompt(input, requested || 'AUTO', single);
  const parsed = await generateJson(ai, model, prompt, 'Empty closing response');
  const language = requested || asLanguage(parsed.detectedLanguage) || detectInboundCaseLanguage(input.caseNotes);
  const languages: readonly CaseLanguage[] = single ? [language] : CASE_LANGUAGES;
  const source = closingSource(input);
  const checked = await Promise.all(languages.map(async code => {
    const draft = text(single ? parsed.closingEmail : parsed[`closingEmail${code}`]);
    return reviewDraft(ai, model, source, cleanPlainTextOutput(splitQuickReply(draft).email));
  }));
  const email = checked[languages.indexOf(language)].text;
  if (!email) return res.status(502).json({ error: 'No closing email was returned for the selected language.' });
  const emails = Object.fromEntries(languages.map((code, i) => [`closingEmail${code}`, checked[i].text]));
  res.json({
    ...emails, closingEmail: email, closingEmailCN: language === 'SC' ? emails.closingEmailSC : emails.closingEmailTC,
    detectedLanguage: language, detectedLanguageLabel: labels[language], closingType: input.closingType,
    internalClosingNote: text(parsed.internalClosingNote), ticketSummary: text(parsed.ticketSummary),
    impactedService: text(parsed.impactedService), issueSolved: text(parsed.issueSolved),
    workPerformed: text(parsed.workPerformed), documentation: cleanPlainTextOutput(text(parsed.documentation)),
    reviews: Object.fromEntries(languages.map((code, i) => [code, checked[i].review])),
  });
}));

closingCaseRouter.post('/closing-case/email-stream', sseRoute('Closing email', async (req, res) => {
  const body = req.body ?? {};
  const input = readInput(body);
  const language = asLanguage(body.customerLanguage);
  if (!language || !input.caseNotes) throw new Error('Language and case history required');
  const ai = getGeminiClient(req);
  const model = text(body.model) || DEFAULT_MODEL;
  const prompt = `${closingEmailPrompt(input, language)}\nReturn only the email, without any internal note or commentary.`;
  await streamTextToSSE(res, ai, model, prompt, {
    finalize: draft => reviewDraft(ai, model, closingSource(input), splitQuickReply(draft).email),
  });
}));
