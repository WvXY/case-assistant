import { MAX_CASE_NOTES, MAX_CASE_QUESTION, parseCaseAnalysis, type CaseAnalysis } from '@/shared/caseAnalysis';
import type { StorageCodec } from '@/src/hooks/usePersistentState';

export interface CaseSession {
  rawCaseNotes: string;
  focusQuestion: string;
  analysis: CaseAnalysis | null;
}

export const emptySession: CaseSession = { rawCaseNotes: '', focusQuestion: '', analysis: null };

// Save notes and their analysis together. An invalid analysis shouldn't cost the user their notes.
export const sessionCodec: StorageCodec<CaseSession> = {
  serialize: JSON.stringify,
  parse(raw) {
    let saved: Partial<CaseSession>;
    try {
      saved = JSON.parse(raw);
    } catch {
      return undefined;
    }
    const notes = saved?.rawCaseNotes;
    if (typeof notes !== 'string' || notes.length > MAX_CASE_NOTES) return undefined;
    const question = saved.focusQuestion;
    return {
      rawCaseNotes: notes,
      focusQuestion: typeof question === 'string' && question.length <= MAX_CASE_QUESTION ? question : '',
      analysis: parseCaseAnalysis(saved.analysis, notes),
    };
  },
};

export const noteSources = [
  { key: 'tsr_quick_prev_email', label: 'Quick Reply email' },
  { key: 'tsr_quick_notes', label: 'Quick Reply notes' },
  { key: 'escalation_raw_notes', label: 'Escalation notes' },
  { key: 'tsr_closing_instructions', label: 'Closing Case instructions' },
];

/** Only import the chosen draft; other tools may be working on unrelated cases. */
export function appendNotes(session: CaseSession, sourceKey: string, storage: Pick<Storage, 'getItem'>): CaseSession {
  const source = noteSources.find(entry => entry.key === sourceKey);
  if (!source) throw new Error('Choose a note source.');
  const notes = storage.getItem(source.key)?.trim();
  if (!notes) throw new Error(`${source.label} is empty.`);
  const rawCaseNotes = [session.rawCaseNotes.trimEnd(), notes].filter(Boolean).join('\n\n');
  if (rawCaseNotes.length > MAX_CASE_NOTES) throw new Error('These notes are too long. Paste just the relevant parts.');
  return { ...session, rawCaseNotes, analysis: null };
}

export function caseBrief(analysis: CaseAnalysis): string {
  const steps = analysis.nextSteps.map(({ action, owner }) => `- ${owner ? `${owner}: ` : ''}${action}`);
  return [
    analysis.title,
    analysis.summary,
    analysis.impact && `Impact: ${analysis.impact}`,
    analysis.stage && `Status: ${analysis.stage}`,
    analysis.blockers.length && `Open questions:\n- ${analysis.blockers.join('\n- ')}`,
    steps.length && `Suggested next steps:\n${steps.join('\n')}`,
  ].filter(Boolean).join('\n\n');
}
