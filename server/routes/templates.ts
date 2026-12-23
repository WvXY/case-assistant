import { Router } from 'express';
import { TEMPLATE_LIMITS, parseEmailTemplates, parseTemplateSuggestions } from '../../shared/emailTemplates';
import { DEFAULT_MODEL } from '../config/models';
import { getGeminiClient } from '../geminiClient';
import { buildTemplatePrompt } from '../prompts/templatePrompts';
import { generateJson, jsonRoute } from './helpers';

export const templatesRouter = Router();

function optimize(limit: number) {
  return jsonRoute('optimize templates', async (req, res) => {
    const { templates: input, feedback = '', model = '' } = req.body ?? {};
    const templates = Array.isArray(input) && input.length <= limit ? parseEmailTemplates(input) : null;
    if (!templates?.length || typeof feedback !== 'string' || feedback.length > TEMPLATE_LIMITS.feedback ||
        typeof model !== 'string' || !/^[\w.-]{0,100}$/.test(model)) {
      return res.status(400).json({ error: 'Check the template fields, selection size and instructions.' });
    }

    const ai = getGeminiClient(req);
    const prompt = buildTemplatePrompt(templates, feedback.trim());
    // Avoid exposing the generated email in JSON parsing errors.
    const result = await generateJson(ai, model || DEFAULT_MODEL, prompt, 'Empty template response.').catch(error => {
      if (error instanceof SyntaxError) return null;
      throw error;
    });
    const suggestions = parseTemplateSuggestions(result?.suggestions, templates);
    if (!suggestions) {
      return res.status(502).json({ error: 'Incomplete suggestions or changed placeholders. Try again with fewer templates.' });
    }
    res.json({ suggestions });
  });
}

templatesRouter.post('/optimize-template', optimize(1));
templatesRouter.post('/batch-optimize-templates', optimize(TEMPLATE_LIMITS.batch));
