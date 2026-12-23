import { withGeminiErrors } from './errors';
import { postJson } from './http';

export type FactCheckStatus = 'VERIFIED' | 'NEEDS_NUANCE' | 'INACCURATE' | 'UNVERIFIED' | 'CONVERSATIONAL';

export interface FactCheckDocCitation {
  refIndex: number;
  title: string;
  url: string;
  domain: string;
  snippet: string;
}

export interface FactCheckSentenceItem {
  id: number;
  originalSentence: string;
  isMeaningful: boolean;
  status: FactCheckStatus;
  confidence: number;
  explanation: string;
  suggestedRevision: string;
  citationNumbers: number[];
  officialDocs: FactCheckDocCitation[];
}

export interface FactCheckResult {
  overallScore: number;
  detectedLanguage: string;
  summary: string;
  sentences: FactCheckSentenceItem[];
  citedEmail: string;
  groundedWebSources?: Array<{ title: string; url: string; domain: string }>;
}

interface FactCheckOptions {
  domainContext?: string;
  strictOfficialOnly?: boolean;
  model?: string;
}

export interface FactCheckParams extends FactCheckOptions {
  text: string;
}

export function factCheckTextApi(params: FactCheckParams, signal?: AbortSignal): Promise<FactCheckResult> {
  return withGeminiErrors('factCheckTextApi', () =>
    postJson<FactCheckResult>('/fact-check', params, 'Failed to fact-check text.', signal)
  );
}

export interface ClaimLookupResult {
  status: FactCheckStatus;
  confidence: number;
  docBackedSentence: string;
  explanation: string;
  officialDocs: FactCheckDocCitation[];
}

export function findOfficialDocForClaimApi(params: FactCheckOptions & { claim: string }): Promise<ClaimLookupResult> {
  return withGeminiErrors('findOfficialDocForClaimApi', () =>
    postJson<ClaimLookupResult>('/find-official-doc-for-claim', params, 'Failed to find official doc for claim.')
  );
}

export interface DraftDocBackedEmailResult extends FactCheckResult {
  draftedCleanEmail: string;
}

export function draftDocBackedEmailFromNotesApi(params: FactCheckOptions & { notes: string }): Promise<DraftDocBackedEmailResult> {
  return withGeminiErrors('draftDocBackedEmailFromNotesApi', () =>
    postJson<DraftDocBackedEmailResult>('/draft-doc-backed-email', params, 'Failed to draft doc-backed email.')
  );
}
