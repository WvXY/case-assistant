import { Router } from 'express';
import { auditRequestError, parseSkillAudit } from '../../shared/draftSkills';
import { DEFAULT_MODEL } from '../config/models';
import { getGeminiClient } from '../geminiClient';
import { buildSkillAuditPrompt } from '../prompts/skillPrompts';
import { generateJson, jsonRoute } from './helpers';

export const skillsRouter = Router();

skillsRouter.post('/skill/audit', jsonRoute('skill audit', async (req, res) => {
  const error = auditRequestError(req.body);
  if (error) return res.status(400).json({ error });

  const { model = DEFAULT_MODEL } = req.body;
  const prompt = buildSkillAuditPrompt(req.body);
  const raw = await generateJson(getGeminiClient(req), model, prompt, 'No skill review returned.').catch((error) => {
    if (error instanceof SyntaxError) return null;
    throw error;
  });
  const report = parseSkillAudit(raw);
  if (!report) return res.status(502).json({ error: 'Incomplete skill review. Try running this check again.' });
  res.json(report);
}));
