import { parseTemplateSuggestions, type EmailTemplate, type TemplateSuggestion } from '@/shared/emailTemplates';
import { postJson } from './http';

/** Only unfilled templates go to the model. Both routes return pending suggestions. */
export async function optimizeTemplatesApi(
  params: { templates: EmailTemplate[]; feedback?: string; model?: string },
  signal?: AbortSignal,
): Promise<TemplateSuggestion[]> {
  const path = params.templates.length === 1 ? '/optimize-template' : '/batch-optimize-templates';
  const result = await postJson<{ suggestions: unknown }>(path, params, 'Could not optimize templates.', signal);
  const suggestions = parseTemplateSuggestions(result?.suggestions, params.templates);
  if (!suggestions) throw new Error('Invalid suggestions. The templates were not changed.');
  return suggestions;
}
