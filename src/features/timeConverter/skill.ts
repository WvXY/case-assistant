import { Clock } from 'lucide-react';

export const timeConverterSkill = {
  id: 'time',
  label: 'Time converter',
  Icon: Clock,
  keywords: 'timezone date timestamps convert',
  load: () => import('./TimeConverterModal').then(m => ({ default: m.TimeConverterModal })),
} as const;
