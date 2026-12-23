import { FileStack } from 'lucide-react';

export const STORAGE = {
  notes: 'escalation_raw_notes',
  minimizedPanel: 'tsr_escalation_minimized_panel',
} as const;

export const escalationSkill = {
  id: 'escalation',
  legacyIds: ['consult'],
  label: 'Escalation',
  Icon: FileStack,
  defaultColor: 'rose',
  group: 'Escalate & reuse',
  key: 6,
  keywords: 'consult bug incident handover template',
  load: () => import('./EscalationDrafter').then(m => ({ default: m.EscalationDrafter })),
  noteSources: [{ key: STORAGE.notes, label: 'Escalation notes' }],
} as const;
