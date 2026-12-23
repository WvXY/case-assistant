import type { SettingsTab } from '@/src/components/SettingsView';
import type { ActiveModuleType } from '@/src/skills/registry';

export interface TutorialStep {
  title: string;
  body: string;
  /** Tool or Settings section to open for this step. */
  screen?: ActiveModuleType;
  settingsTab?: SettingsTab;
  /** Highlights the visible element with a matching `data-tour` attribute. */
  target?: string;
  /** Which bottom corner the card sits in on wide screens. Defaults to the right. */
  side?: 'left';
}

/** The first-run tour. The first step needs no key, so new users see a result before any setup. */
export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    title: 'Welcome to Case Assistant',
    body: 'Turn a support thread into a case brief, a customer reply and an internal note. This short tour shows you where to start.',
  },
  {
    title: 'Pick a tool',
    body: 'Investigate a case, write to the customer, or escalate. Each tool does one job, and you can send results from one to another.',
    target: 'tools',
  },
  {
    title: 'Try a sample case',
    body: 'Choose View sample to open a finished analysis. No API key needed. Select a finding to see the note it came from, then choose Back to my notes.',
    screen: 'caseUnderstander',
    target: 'sample',
    side: 'left', // Keeps the case map and finding details clear.
  },
  {
    title: 'Write a reply from rough notes',
    body: 'In Quick Reply, jot down what you want to say and generate. You get three lengths to choose from and a separate internal note. Review the text before you send it.',
    screen: 'quickReply',
    target: 'reply-notes',
  },
  {
    title: 'Connect Gemini',
    body: 'The AI tools need a Gemini API key. Choose Get a key, paste it here and save. If the panel says it is using the server key, you can skip this step.',
    screen: 'settings',
    settingsTab: 'preferences',
    target: 'api-key',
  },
  {
    title: 'Add your name',
    body: 'Replies are signed with this name. Enter it, then choose Save changes. In Products, replace the sample products with the ones you support.',
    screen: 'settings',
    settingsTab: 'signatures',
    target: 'signatures',
  },
  {
    title: 'You’re ready to go',
    body: 'Search finds any tool or action (Ctrl/⌘ + K), including this tutorial. Paste your notes into Understand Case to begin.',
    screen: 'caseUnderstander',
    target: 'search',
  },
];
