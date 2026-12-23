import { teamName } from '../config/branding';
import { buildToneInstructions } from '../../shared/toneStages';
import {
  ZERO_MODIFICATION_MANDATE,
  NO_AI_CLICHES_MANDATE,
  DOCUMENTATION_FORMAT_DIRECTIVE,
  APAC_LOCALIZATION_MANDATE,
} from './commonDirectives';

export function buildRewriteDraftPrompt(params: {
  draftText: string;
  clarityScore?: number;
  toneScore?: number;
  liabilityScore?: number;
  reorderForFlow?: boolean;
  selectedSuggestions?: string[];
  userComments?: string;
  detectedLanguage?: string;
  casePresetDirective?: string;
}): string {
  const {
    draftText = '',
    clarityScore = 50,
    toneScore = 50,
    liabilityScore = 50,
    reorderForFlow = true,
    selectedSuggestions = [],
    userComments = '',
    detectedLanguage = 'AUTO',
    casePresetDirective = ''
  } = params;

  const suggestionsBlock = selectedSuggestions.length > 0
    ? `APPLY THESE SPECIFIC REFINEMENT IMPROVEMENTS:\n${selectedSuggestions.map((s: string) => `- ${s}`).join('\n')}`
    : '';
  const commentsBlock = userComments.trim() ? `USER REVISION COMMENTS:\n${userComments.trim()}` : '';
  const casePresetBlock = casePresetDirective.trim() ? `\n\nCASE HANDLING STRATEGY (the engineer chose this for the case; follow it alongside the tone settings):\n${casePresetDirective.trim()}` : '';
  const directivesCombined = [suggestionsBlock, commentsBlock].filter(Boolean).join('\n\n');

  const toneGuide = buildToneInstructions({ directness: clarityScore, sympathy: toneScore, liability: liabilityScore });

  return `You are a world-class customer support communication editor and technical writer for ${teamName()}. Your goal is to rewrite the provided draft into a 100% polished, professional, human-written, and READY-TO-SEND email that requires ZERO manual modification by the engineer.${casePresetBlock}

${toneGuide}

${ZERO_MODIFICATION_MANDATE}

${APAC_LOCALIZATION_MANDATE()}

${NO_AI_CLICHES_MANDATE()}

${DOCUMENTATION_FORMAT_DIRECTIVE}

CRITICAL CONSTRAINTS:
1. READY TO SEND WITHOUT EDITING: Eliminate all bracketed placeholders (e.g. "[Insert link]", "[Account ID]", "[Name]"), markdown formatting artifacts, and canned AI tropes. If the draft contains bracketed requests or missing details, convert them into natural, polite inquiries directed to the customer.
2. CONTENT PRESERVATION: You MUST preserve ALL original facts, figures, dates, commitments, names, technical items, and key information points. DO NOT add unsubstantiated new facts. DO NOT remove key factual details.
3. LANGUAGE MATCH: You MUST reply in the EXACT SAME LANGUAGE as the input draft (${detectedLanguage || "original language"}). Do NOT translate into another language.
4. FLOW & REORDERING: ${reorderForFlow ? "You ARE ENCOURAGED to reorder sentences and paragraphs to create seamless transitions, logical cause-and-effect flow, and a cleaner narrative." : "Maintain the original structural order closely."}
5. TONE: Rewrite the wording to match the tone settings above, even where the draft's tone differs. Tone changes never license adding or dropping facts.
6. SPECIFIC REFINEMENTS & REVISION DIRECTIVES: ${directivesCombined ? `\n"""\n${directivesCombined}\n"""` : "None provided."}

Return ONLY the polished, ready-to-send rewritten draft text directly. Do not include introductory conversational commentary.

ORIGINAL DRAFT TO REWRITE:
"""
${draftText}
"""`;
}
