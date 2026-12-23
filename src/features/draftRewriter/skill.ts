import { Wand2 } from 'lucide-react';

export const STORAGE = {
  draft: 'draft_rewriter_text',
  comments: 'draft_rewriter_comments',
  minimized: 'draft_rewriter_style_minimized',
  minimizedPanel: 'draft_rewriter_minimized_panel',
  styleWidth: 'draft_rewriter_style_width',
  assessmentWidth: 'draft_rewriter_assessment_width',
  comparisonSplit: 'draft_rewriter_comparison_split',
} as const;

export const draftRewriterSkill = {
  id: 'draftRewriter',
  label: 'Draft Rewriter',
  Icon: Wand2,
  defaultColor: 'violet',
  group: 'Write',
  key: 3,
  keywords: 'review rewrite skills tone risk persona',
  load: () => import('./DraftRewriter').then(m => ({ default: m.DraftRewriter })),
  draftSource: {
    value: 'rewriter',
    read: (storage: Pick<Storage, 'getItem'> = localStorage) => storage.getItem(STORAGE.draft) || '',
  },
  prepareTransfer(text: string) {
    return { [STORAGE.draft]: text, [STORAGE.minimizedPanel]: null };
  },
} as const;
