import { Network } from 'lucide-react';

export const caseUnderstanderSkill = {
  id: 'caseUnderstander',
  label: 'Understand Case',
  Icon: Network,
  defaultColor: 'indigo',
  group: 'Investigate',
  key: 1,
  keywords: 'analyze triage timeline topology root cause graph',
  load: () => import('./CaseUnderstander').then(m => ({ default: m.CaseUnderstander })),
} as const;
