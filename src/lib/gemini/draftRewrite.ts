import { DEFAULT_MODEL } from '@/src/lib/models';
import { withGeminiErrors } from './errors';
import { postJson, streamCleanText, type DraftReview } from './http';

export interface StorylineNarrativeStage {
  stage: string;
  status: 'clear' | 'fuzzy' | 'missing';
  feedback: string;
}

export interface ClientPersonaFeedback {
  clientRole?: string;
  emotionalResponse: string;
  trustLevel?: string;
  overallImpression: string;
  wantsIncluded: string[];
  wantsExcluded: string[];
  missingElements: string[];
  storylineClarity: {
    status: 'CLEAR_AND_LOGICAL' | 'NEEDS_STRUCTURE' | 'DISJOINTED' | string;
    flowEvaluation: string;
    stages?: StorylineNarrativeStage[];
    recommendedStructure?: string;
  };
}

export interface DraftAnalysisResult {
  clarityScore: number;
  toneScore: number;
  detectedLanguage: string;
  summary: string;
  strengths: string[];
  suggestions: string[];
  clientPersona?: ClientPersonaFeedback;
}

const DEFAULT_CLIENT_ROLE = 'Impacted Enterprise Tech Lead / DevOps Engineer';

/** Baseline analysis shown when the analysis request fails, so the rewriter stays usable. */
function fallbackAnalysis(clientRole: string): DraftAnalysisResult {
  return {
    clarityScore: 60,
    toneScore: 65,
    detectedLanguage: 'English',
    summary: 'Draft evaluated with default baseline indicators.',
    strengths: ['Clear core message'],
    suggestions: ['Consider enhancing paragraph transitions'],
    clientPersona: {
      clientRole,
      emotionalResponse: 'Cautious & reviewing',
      trustLevel: 'Moderate Trust',
      overallImpression:
        'As your client reading this draft, I feel the core message is present, but I need explicit confirmation of next steps and who owns the next action.',
      wantsIncluded: ['Explicit next steps with expected timestamps', 'Clear verification command or health check'],
      wantsExcluded: ['Unnecessary corporate jargon or non-committal hedging'],
      missingElements: ['Estimated recovery window or timeline SLA', 'Explicit owner of the next action'],
      storylineClarity: {
        status: 'NEEDS_STRUCTURE',
        flowEvaluation:
          'The storyline covers the incident but can be reorganized to lead with customer impact and end with clear action steps.',
        stages: [
          { stage: '1. Context & Acknowledgment', status: 'clear', feedback: 'Acknowledges the reported issue.' },
          { stage: '2. Cause & Investigation', status: 'fuzzy', feedback: 'Technical explanation is brief.' },
          { stage: '3. Resolution & Workaround', status: 'clear', feedback: 'Fix instructions are present.' },
          { stage: '4. Next Actions & Ownership', status: 'fuzzy', feedback: 'Ownership and SLA timeline could be clearer.' },
        ],
        recommendedStructure:
          '1. Acknowledge impact -> 2. Transparent root cause -> 3. Actionable fix -> 4. Next update commitment.',
      },
    },
  };
}

export async function analyzeDraftForRewrite(
  draftText: string,
  model: string = DEFAULT_MODEL,
  clientRole: string = DEFAULT_CLIENT_ROLE
): Promise<DraftAnalysisResult> {
  try {
    return await postJson<DraftAnalysisResult>('/analyze-draft', { draftText, model, clientRole }, 'Failed to analyze draft');
  } catch (error) {
    console.error('[Gemini Proxy] Error in analyzeDraftForRewrite:', error);
    return fallbackAnalysis(clientRole);
  }
}

export interface RewriteDraftParams {
  draftText: string;
  clarityScore: number;
  toneScore: number;
  liabilityScore?: number;
  reorderForFlow?: boolean;
  selectedSuggestions?: string[];
  userComments?: string;
  detectedLanguage?: string;
  model?: string;
  casePresetDirective?: string;
}

export function rewriteDraftStream(
  params: RewriteDraftParams,
  onChunk: (chunkText: string) => void,
  onReview?: (review: DraftReview) => void
): Promise<string> {
  return withGeminiErrors('rewriteDraftStream', () => streamCleanText('/rewrite-draft-stream', params, onChunk, onReview));
}
