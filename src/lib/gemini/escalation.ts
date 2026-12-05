import { withGeminiErrors } from './errors';
import { postJson, type DraftReview } from './http';

export interface FillTemplateParams {
  rawNotes: string;
  template: string;
  templateName?: string;
  /** Timezone all timestamps are converted to (defaults to server config). */
  timezone?: string;
  model?: string;
}

export interface FillTemplateResult {
  filledText: string;
  detectedLinks: string[];
  /** What the check against the notes corrected, and what it found missing. */
  review?: DraftReview;
}

/** Fills an escalation template (consult, bug report, incident, ...) from raw notes. */
export function fillTemplateApi(params: FillTemplateParams): Promise<FillTemplateResult> {
  return withGeminiErrors('fillTemplateApi', () =>
    postJson<FillTemplateResult>('/fill-template', params, 'Failed to fill the template.')
  );
}
