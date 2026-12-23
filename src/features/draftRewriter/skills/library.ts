import { ruleError, type SkillRule } from '@/shared/draftSkills';
import type { StorageCodec } from '@/src/hooks/usePersistentState';

export interface DraftRule extends SkillRule {
  id: string;
  rewriteHint: string;
}

export const BUILT_INS: DraftRule[] = [
  {
    id: 'commitments', name: 'Commitments', rewriteHint: '',
    instructions: 'Look for guarantees, deadlines and statements of certainty that go beyond the evidence in the message. Preserve any explicit commitments the writer has already made.',
  },
  {
    id: 'steps', name: 'Technical steps', rewriteHint: '',
    instructions: 'Check that directions are ordered, prerequisites are clear, and each action has a way to tell if it worked. Flag ambiguity rather than inventing a missing step.',
  },
  {
    id: 'brevity', name: 'Brevity', rewriteHint: '',
    instructions: 'Find repetition or background that hides the answer. Identify the shortest phrasing that keeps essential conditions, next steps and qualifications.',
  },
  {
    id: 'language', name: 'Global readability', rewriteHint: '',
    instructions: 'Find idioms, unexplained abbreviations and dates or times that could confuse an international reader. Keep the original language and avoid guessing missing details.',
  },
];

export type DraftSkill = DraftRule | { id: 'customer' | 'facts'; name: string };

export interface Library {
  selected: string[];
  edits: DraftRule[];
  parallelRewrite: boolean;
}

export const PACKS = [
  { label: 'Quick', ids: ['commitments'] },
  { label: 'Standard', ids: ['customer', 'commitments'] },
  { label: 'Detailed', ids: ['customer', ...BUILT_INS.map((rule) => rule.id)] },
];

export const DEFAULT_LIBRARY: Library = { selected: PACKS[1].ids, edits: [], parallelRewrite: false };
export const LIBRARY_KEY = 'case_assistant_draft_skills';
export const MAX_CUSTOM = 10;
export const MAX_HINT = 500;

export function listSkills(edits: DraftRule[]): DraftSkill[] {
  return [
    { id: 'customer', name: 'Customer’s view' },
    ...BUILT_INS.map((rule) => edits.find((edit) => edit.id === rule.id) ?? rule),
    ...edits.filter((rule) => rule.id.startsWith('custom-')),
    { id: 'facts', name: 'Fact check (web)' },
  ];
}

/** Store only changes, so untouched rules can receive future improvements. */
export const libraryCodec: StorageCodec<Library> = {
  serialize: JSON.stringify,
  parse(raw) {
    let saved: Partial<Library>;
    try { saved = JSON.parse(raw); } catch { return; }
    if (!Array.isArray(saved?.edits) || !Array.isArray(saved.selected)) return;
    const edits: DraftRule[] = [];
    let customCount = 0;
    for (const edit of saved.edits) {
      if (!edit || typeof edit.id !== 'string' || ruleError(edit) || typeof edit.rewriteHint !== 'string' || edit.rewriteHint.length > MAX_HINT) continue;
      const { id, name, instructions, rewriteHint } = edit;
      if (edits.some((rule) => rule.id === id)) continue;
      if (/^custom-[a-z0-9-]{1,48}$/.test(id)) {
        if (++customCount > MAX_CUSTOM) continue;
      } else if (!BUILT_INS.some((rule) => rule.id === id)) continue;
      edits.push({ id, name, instructions, rewriteHint });
    }
    const selected = listSkills(edits).map((s) => s.id).filter((id) => saved.selected.includes(id));
    return { edits, selected: selected.length ? selected : DEFAULT_LIBRARY.selected, parallelRewrite: saved.parallelRewrite === true };
  },
};

export function updateRule(library: Library, id: string, next?: DraftRule): Library {
  const edits = library.edits.filter((edit) => edit.id !== id);
  if (next) edits.push(next);
  let selected = library.selected;
  if (next && !listSkills(library.edits).some((s) => s.id === id)) selected = [...selected, id];
  if (!next && id.startsWith('custom-')) selected = selected.filter((item) => item !== id);
  return { ...library, edits, selected: selected.length ? selected : DEFAULT_LIBRARY.selected };
}

/** Analysis instructions stay out of the rewrite. Only explicit hints for active skills are included. */
export function rewriteNotes(comments: string, library: Library): string {
  const hints = listSkills(library.edits).flatMap((skill) =>
    library.selected.includes(skill.id) && 'rewriteHint' in skill && skill.rewriteHint.trim() ? [skill.rewriteHint.trim()] : []
  );
  return [...new Set([comments.trim(), ...hints])].filter(Boolean).join('\n');
}
