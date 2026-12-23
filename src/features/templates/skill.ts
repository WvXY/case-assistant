import { Mail } from 'lucide-react';

export const templatesSkill = {
  id: 'templates',
  label: 'Email Templates',
  Icon: Mail,
  defaultColor: 'fuchsia',
  group: 'Escalate & reuse',
  key: 7,
  keywords: 'library reusable placeholders optimize',
  load: () => import('./TemplateManager').then(m => ({ default: m.TemplateManager })),
} as const;
