import { ShieldCheck } from 'lucide-react';

export const STORAGE = {
  input: 'tsr_factcheck_input',
  result: 'tsr_factcheck_result',
  pendingAutoRun: 'tsr_factcheck_pending_autorun',
  minimizedPanel: 'tsr_fact_minimized_panel',
} as const;

export const factCheckerSkill = {
  id: 'factChecker',
  label: 'Fact Checker',
  Icon: ShieldCheck,
  defaultColor: 'emerald',
  group: 'Investigate',
  key: 8,
  keywords: 'verify claims sources documentation citations',
  load: () => import('./FactChecker').then(m => ({ default: m.FactChecker })),
  prepareTransfer(text: string, autoRun = true) {
    if (!text.trim()) return 'No text available to send to Fact Checker.';
    return {
      [STORAGE.result]: null,
      [STORAGE.input]: text,
      [STORAGE.pendingAutoRun]: autoRun ? 'true' : null,
      [STORAGE.minimizedPanel]: null,
    };
  },
} as const;
