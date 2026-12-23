import { Zap } from 'lucide-react';
import { splitQuickReply } from '@/shared/quickReplyVariants';

export const STORAGE = {
  previousEmail: 'tsr_quick_prev_email',
  notes: 'tsr_quick_notes',
  history: 'tsr_quick_history',
  minimizedPanel: 'tsr_quick_minimized_panel',
  directness: 'tsr_quick_directness',
  empathy: 'tsr_quick_empathy',
  leftWidth: 'tsr_quick_split_left_width',
  leftTopHeight: 'tsr_quick_split_left_top_height',
  rightTopHeight: 'tsr_quick_split_right_top_height',
} as const;

export const quickReplySkill = {
  id: 'quickReply',
  label: 'Quick Reply',
  Icon: Zap,
  defaultColor: 'blue',
  group: 'Write',
  key: 2,
  keywords: 'email notes concise default extended',
  load: () => import('./QuickEmailWriter').then(m => ({ default: m.QuickEmailWriter })),
  newSession: { label: 'New draft', event: 'tsr:new-quick-reply' },
  noteSources: [
    { key: STORAGE.previousEmail, label: 'Quick Reply email' },
    { key: STORAGE.notes, label: 'Quick Reply notes' },
  ],
  draftSource: {
    value: 'quickReply',
    read(storage: Pick<Storage, 'getItem'> = localStorage) {
      try {
        const history = JSON.parse(storage.getItem(STORAGE.history) || 'null');
        const output = Array.isArray(history) && history[0]?.outputEmail;
        if (typeof output === 'string') {
          const { email } = splitQuickReply(output);
          if (email) return email;
        }
      } catch { /* Unreadable history: use the notes instead. */ }
      return storage.getItem(STORAGE.notes) || '';
    },
  },
  prepareTransfer(email: string, notes: string) {
    return { [STORAGE.previousEmail]: email, [STORAGE.notes]: notes, [STORAGE.minimizedPanel]: null };
  },
} as const;
