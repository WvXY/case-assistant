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

/** A failed review must be reported, never replaced by invented feedback. */
export function analyzeDraftForRewrite(
  draftText: string,
  model: string = DEFAULT_MODEL,
  clientRole: string = DEFAULT_CLIENT_ROLE,
  signal?: AbortSignal,
): Promise<DraftAnalysisResult> {
  return postJson<DraftAnalysisResult>('/analyze-draft', { draftText, model, clientRole }, 'Failed to analyze draft', signal);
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
