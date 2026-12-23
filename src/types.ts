import type { ToolId } from './lib/workspaceNavigation';

export type PriorityLevel = 'P1' | 'P2-P4';
export type EmailType = 'INITIAL' | 'UPDATE' | 'CLOSE';
export type LanguageType = 'AUTO' | 'TC' | 'SC' | 'JP' | 'EN' | 'KR';
export type LengthType = 'SHORT' | 'MEDIUM' | 'LONG';
export type VariantKey = 'DIRECT' | 'BALANCED' | 'ABSTRACT';
export type QuickTonePreset = 'PROFESSIONAL' | 'CONCISE' | 'WARM' | 'TECHNICAL' | 'ESCALATION';

export interface DraftAnalysisResult {
  clarityScore: number;
  toneScore: number;
  detectedClarity: string;
  detectedTone: string;
  riskAreas: string[];
  keyStrengths: string[];
  suggestedAction: string;
}

export interface RewriteDraftParams {
  draftText: string;
  directness: number;
  empathy: number;
  customComments?: string;
  quickDirectives?: string[];
  model?: string;
  onChunk?: (text: string) => void;
}

export interface DraftHistoryEntry {
  date: number; // epoch ms
  content: string;
}

export interface Conversation {
  id: string;
  title: string;
  caseNumber?: string;
  priority?: 'P1' | 'P2' | 'P3' | 'P4';
  userId: string;
  language?: LanguageType;
  type?: EmailType;
  isArchived?: boolean;
  createdAt: number; // epoch ms
  updatedAt: number; // epoch ms
}

export interface StyleVariant {
  id: 'DIRECT' | 'BALANCED' | 'ABSTRACT';
  label: string;
  directness: number;
  empathy: number;
  aiReply: string;
  internalNote?: string;
  isStreaming?: boolean;
}

export interface Generation {
  id: string;
  conversationId: string;
  clientEmail: string;
  userDraft: string;
  aiReply: string;
  variants?: StyleVariant[];
  selectedVariantId?: 'DIRECT' | 'BALANCED' | 'ABSTRACT';
  language: LanguageType;
  internalNote?: string;
  translatedReply?: string;
  length?: LengthType;
  directness?: number;
  empathy?: number;
  instructions?: string;
  model?: string;
  blend?: number;
  type?: EmailType;
  draftHistory?: DraftHistoryEntry[];
  isDeleted?: boolean;
  createdAt: number; // epoch ms
}

/** A product or service the support team handles, set in Settings → Products. */
export interface Product {
  id: string;
  name: string;
  /** Official documentation URL, e.g. https://docs.acme.com */
  docsUrl?: string;
  /** One line on what it is, to give the AI context. */
  description?: string;
}

/** An editable preset: a short label shown in the UI and the text it inserts. */
export interface PresetItem {
  id: string;
  label: string;
  text: string;
}

export const THEME_COLORS = {
  indigo: 'Indigo', blue: 'Ocean', cyan: 'Lagoon',
  emerald: 'Emerald', amber: 'Amber', rose: 'Rose',
  violet: 'Violet', fuchsia: 'Orchid', zinc: 'Graphite',
} as const;
export type ThemeColor = keyof typeof THEME_COLORS;

export interface UserSettings {
  products?: Product[];
  /** Team / brand name in signatures and prompts. Empty = built-in default. */
  teamName?: string;
  /** Timezone escalation templates convert times to. Empty = built-in default. */
  escalationTimezone?: string;
  /** Rewriter quick directives. Undefined = built-in defaults. */
  rewriterDirectives?: PresetItem[];
  /** Fact Checker documentation scopes. Undefined = built-in defaults. */
  docScopes?: PresetItem[];
  /** Quick Email internal note format (below +++INT+++). Empty = built-in default. */
  internalNoteTemplate?: string;
  /** Closing Case internal note format (below ___Closing Note___). Empty = built-in default. */
  closingNoteTemplate?: string;
  names: Partial<Record<LanguageType, string>>;
  targetTranslationLanguage?: LanguageType;
  contextRailWidth?: number;
  sidebarWidth?: number;
  defaultLanguage?: LanguageType;
  defaultType?: EmailType;
  defaultModel?: string;
  defaultLength?: LengthType;
  defaultDirectness?: number;
  defaultEmpathy?: number;
  defaultConfidence?: number;
  defaultCustomInstructions?: string;
  layoutMode?: 'compact' | 'comfortable';
  themeColor?: ThemeColor;
  tabColorMode?: 'individual' | 'shared';
  tabColors?: Partial<Record<ToolId, ThemeColor>>;
  uiStyle?: 'modern' | 'minimalism' | 'glass' | 'neumorphism' | 'mondrian';
  uiFont?: 'geist' | 'system' | 'serif';
  monoFont?: 'system' | 'courier';
  fontScale?: 'compact' | 'default' | 'comfortable';
  websiteFavicon?: string;
}

