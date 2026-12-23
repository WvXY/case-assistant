import { Router } from 'express';
import { MAX_CASE_NOTES, MAX_CASE_QUESTION, parseCaseAnalysis } from '../../shared/caseAnalysis';
import { DEFAULT_MODEL } from '../config/models';
import { getGeminiClient } from '../geminiClient';
import { caseAnalysisPrompt, caseAnalysisSchema } from '../prompts/caseAnalysisPrompt';
import { jsonRoute } from './helpers';

export const caseAnalysisRouter = Router();

caseAnalysisRouter.post('/understand-case', jsonRoute('understand-case', async (req, res) => {
  const { rawCaseNotes, focusQuestion = '', model = '' } = req.body ?? {};
  if (typeof rawCaseNotes !== 'string' || rawCaseNotes.length > MAX_CASE_NOTES || !rawCaseNotes.trim()) {
    return res.status(400).json({ error: `Provide case notes of up to ${MAX_CASE_NOTES} characters.` });
  }
  if (typeof focusQuestion !== 'string' || focusQuestion.length > MAX_CASE_QUESTION) {
    return res.status(400).json({ error: `Use a focus question of up to ${MAX_CASE_QUESTION} characters.` });
  }
  if (typeof model !== 'string' || (model && !/^[a-z0-9][\w.-]{0,127}$/i.test(model))) {
    return res.status(400).json({ error: 'Invalid model selection.' });
  }

  const response = await getGeminiClient(req).models.generateContent({
    model: model || DEFAULT_MODEL,
    contents: JSON.stringify({ rawCaseNotes: rawCaseNotes.trim(), focusQuestion: focusQuestion.trim() }),
    config: {
      systemInstruction: caseAnalysisPrompt,
      responseMimeType: 'application/json',
      responseJsonSchema: caseAnalysisSchema,
    },
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(response.text ?? '');
  } catch {
    return res.status(502).json({ error: 'The analysis was incomplete. Please try again.' });
  }
  const analysis = parseCaseAnalysis(parsed, rawCaseNotes);
  if (!analysis) return res.status(502).json({ error: 'No supporting excerpts were found in the notes. Add more context and retry.' });
  return res.json(analysis);
}));
