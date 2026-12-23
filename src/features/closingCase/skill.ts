import { FileCheck } from 'lucide-react';

export const STORAGE = {
  instructions: 'tsr_closing_instructions',
  email: 'case_assistant_closing_email',
  minimizedPanel: 'tsr_closing_minimized_panel',
} as const;

export const closingCaseSkill = {
  id: 'closingCase',
  label: 'Closing Case',
  Icon: FileCheck,
  defaultColor: 'amber',
  group: 'Write',
  key: 5,
  keywords: 'close resolved no response',
  load: () => import('./ClosingCase').then(m => ({ default: m.ClosingCase })),
  noteSources: [{ key: STORAGE.instructions, label: 'Closing Case instructions' }],
  draftSource: {
    value: 'closing',
    read: (storage: Pick<Storage, 'getItem'> = sessionStorage) => storage.getItem(STORAGE.email) || '',
  },
} as const;
