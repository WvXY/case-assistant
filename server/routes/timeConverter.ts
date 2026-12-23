import { Router } from 'express';
import { buildTimePreview, getTimeZone, MAX_TIME_NOTE_LENGTH } from '../../shared/timeConverter';
import { ESCALATION_TIMEZONE } from '../config/branding';
import { DEFAULT_MODEL } from '../config/models';
import { getGeminiClient } from '../geminiClient';
import { TIME_CONVERTER_PROMPT, TIME_MATCH_SCHEMA } from '../prompts/timeConverterPrompt';
import { jsonRoute } from './helpers';

export const timeConverterRouter = Router();

timeConverterRouter.post('/convert-time', jsonRoute('convert-time', async (req, res) => {
  const { text, targetTimezone = ESCALATION_TIMEZONE, model } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_TIME_NOTE_LENGTH) {
    return res.status(400).json({ error: `Enter notes up to ${MAX_TIME_NOTE_LENGTH} characters.` });
  }
  const target = typeof targetTimezone === 'string' && getTimeZone(targetTimezone);
  if (!target) return res.status(400).json({ error: 'Choose a valid target time zone.' });
  if (model != null && (typeof model !== 'string' || !/^[\w.-]{0,128}$/.test(model))) {
    return res.status(400).json({ error: 'Choose a valid model.' });
  }

  const response = await getGeminiClient(req).models.generateContent({
    model: model || DEFAULT_MODEL,
    contents: text,
    config: {
      systemInstruction: TIME_CONVERTER_PROMPT,
      responseMimeType: 'application/json',
      responseJsonSchema: TIME_MATCH_SCHEMA,
    },
  });
  const matches: unknown = JSON.parse(response.text ?? '');
  res.json(buildTimePreview(text, target, matches));
}));
