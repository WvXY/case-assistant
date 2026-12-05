import type { FactCheckResult } from '@/src/lib/gemini';

export type CitationOutputFormat = 'FOOTNOTES' | 'INLINE_URLS' | 'PROOF_SHEET' | 'CLEAN_VERIFIED';
export type ActiveToolMode = 'AUDITOR' | 'QUICK_CLAIM' | 'NOTES_TO_EMAIL' | 'SAVED_DOCS';
export type LeftViewMode = 'editor' | 'preScan' | 'highlighted';
export type RightTab = 'sentences' | 'citedEmail' | 'docsList';
export type StatusFilter = 'ALL' | 'MEANINGFUL' | 'VERIFIED' | 'ATTENTION';
export type WorkspaceSource = 'quickReply' | 'rewriter' | 'closing' | 'escalation';

export interface DomainPreset {
  id: string;
  label: string;
  value: string;
}

export interface FactCheckStats {
  total: number;
  meaningful: number;
  backedByDoc: number;
  verified: number;
  needsNuance: number;
  inaccurate: number;
  unverified: number;
  conversational: number;
}

export interface UniqueDoc {
  refIndex: number;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  sentenceIds: number[];
}

export type { FactCheckResult };
