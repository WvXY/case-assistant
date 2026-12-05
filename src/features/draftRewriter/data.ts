export const sampleDraft = (team: string) => `Hello team,

I think there might be an issue with your database sync that was reported earlier today. Based on our log investigation, it appears there was an intermittent network timeout between the primary database cluster and the secondary backup node at around 08:30 UTC.

We believe adjusting the connection pooling settings and restarting the sync service daemon resolved the bottleneck. Latency has returned to normal levels now.

For detailed steps on database failover configurations and sync parameters, please refer to our official guide: https://docs.example.com/guides/database-replication

Please let us know if you observe any further latency or if you have any questions.

Best regards,
${team}`;

export interface CasePresetItem {
  id: string;
  label: string;
  shortLabel: string;
  name: string;
  emoji: string;
  badge: string;
  caseScenario: string;
  caseGoal: string;
  clarity: number;
  tone: number;
  liability?: number;
  directive: string;
  keyPhrases: string[];
  colorClass: {
    activeBorder: string;
    activeBg: string;
    activeText: string;
    badgeBg: string;
    badgeText: string;
    glow: string;
  };
}

export const CASE_PRESETS: CasePresetItem[] = [
  {
    id: 'politician_diplomatic',
    label: 'Diplomatic Politician (Answer Without Liability)',
    shortLabel: 'Diplomatic / Politician',
    name: 'Diplomatic Politician',
    emoji: '🏛️',
    badge: 'Politician / Zero Liability',
    caseScenario: 'Sensitive inquiries • Avoiding fault admission • RCA demands before root cause verified',
    caseGoal: 'Answer questions thoroughly and authoritatively while scrupulously avoiding fault admission, bug concession, or premature liabilities.',
    clarity: 45,
    tone: 50,
    liability: 100,
    directive: 'Answer every question the customer asked, fully and with confidence, but do not admit fault, confirm a defect, or accept SLA or legal liability. Describe what happened as observations (what was seen, when, and the current state) rather than conclusions about cause. Put weight on what has been done and what the customer can do next. Give safe next steps without binding dates or promises. Stay truthful: never invent causes, telemetry, or investigations that the draft does not mention.',
    keyPhrases: [
      '"Telemetry records indicate that transient synchronization variations occurred under boundary conditions"',
      '"Our engineering partners are continuing comprehensive telemetry reviews to maintain platform resilience"',
      '"System telemetry has normalized, and we are closely monitoring operational metrics alongside your team"'
    ],
    colorClass: {
      activeBorder: 'border-yellow-500 ring-1 ring-yellow-500/30',
      activeBg: 'bg-yellow-50/80 dark:bg-yellow-950/40',
      activeText: 'text-yellow-800 dark:text-yellow-200',
      badgeBg: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300',
      badgeText: 'text-yellow-700 dark:text-yellow-300',
      glow: 'shadow-yellow-500/10'
    }
  },
  {
    id: 'protective',
    label: 'Protective & Guarded (Unconfirmed)',
    shortLabel: 'Protective & Guarded',
    name: 'Protective & Guarded',
    emoji: '🛡️',
    badge: 'Unconfirmed Root Cause',
    caseScenario: 'Active investigation ongoing • Root cause unconfirmed • Avoid premature liability',
    caseGoal: 'Avoid admitting premature fault or promising unverified ETAs. Reassure customer of active telemetry monitoring while using prudent technical qualifiers.',
    clarity: 15,
    tone: 30,
    liability: 90,
    directive: 'The root cause is not confirmed yet. Do not admit fault, confirm a defect, or give a firm ETA. Say what has been observed and what is being done about it, as far as the draft states, and mark anything unconfirmed as still under review. Keep the tone calm and make clear the case is being actively worked. When an update is expected, say so only if the draft gives a time.',
    keyPhrases: [
      '"Our engineering team is actively investigating telemetry logs"',
      '"Preliminary observations suggest intermittent latency fluctuations"',
      '"Investigations remain ongoing and we are closely monitoring status"'
    ],
    colorClass: {
      activeBorder: 'border-amber-500 ring-1 ring-amber-500/30',
      activeBg: 'bg-amber-50/80 dark:bg-amber-950/40',
      activeText: 'text-amber-800 dark:text-amber-200',
      badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
      badgeText: 'text-amber-700 dark:text-amber-300',
      glow: 'shadow-amber-500/10'
    }
  },
  {
    id: 'sympathetic_rejection',
    label: 'Sympathetic Rejection ("We are so sorry, however...")',
    shortLabel: 'Sympathetic Rejection',
    name: 'Sympathetic Rejection',
    emoji: '🤝',
    badge: 'Delivering Limitations',
    caseScenario: 'Unsupported requests • Quota/policy denials • Architectural limits with workarounds',
    caseGoal: 'Express genuine empathy and validate business impact first ("We are so sorry, however..."), state technical limits clearly, and offer viable alternative workarounds.',
    clarity: 65,
    tone: 95,
    directive: 'The answer to the customer\'s request is no. Open by acknowledging, in specific terms, what this means for them, with a sincere apology for the inconvenience. Then state the limit or policy clearly and without condescension, explain briefly why it exists if the draft says, and offer every real alternative the draft supports (a workaround, a different configuration, or a feature request).',
    keyPhrases: [
      '"We are deeply sorry for the disruption to your workflow, however..."',
      '"While our platform architecture currently does not permit this configuration,..."',
      '"As an alternative workaround to achieve your requirement, we recommend..."'
    ],
    colorClass: {
      activeBorder: 'border-rose-500 ring-1 ring-rose-500/30',
      activeBg: 'bg-rose-50/80 dark:bg-rose-950/40',
      activeText: 'text-rose-800 dark:text-rose-200',
      badgeBg: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
      badgeText: 'text-rose-700 dark:text-rose-300',
      glow: 'shadow-rose-500/10'
    }
  },
  {
    id: 'direct_resolution',
    label: 'Direct & Explicit Fix',
    shortLabel: 'Direct & Explicit Fix',
    name: 'Direct & Explicit Fix',
    emoji: '⚡',
    badge: 'Actionable Remediation',
    caseScenario: 'Confirmed root cause • Immediate P1/P2 resolution • Step-by-step console/CLI fix',
    caseGoal: 'Deliver immediate, crisp, actionable remediation steps. State verified cause upfront, provide 1-2-3 numbered instructions, and eliminate all conversational fluff.',
    clarity: 95,
    tone: 25,
    directive: 'The cause is confirmed. State it in one sentence at the top, then give the fix as numbered steps with the exact console paths or commands, and say what the customer should see once it works. Link documentation only if the draft includes it. No pleasantries beyond the greeting and sign-off.',
    keyPhrases: [
      '"Root cause verified: The error was caused by..."',
      '"Please follow these numbered steps to resolve the issue immediately:"',
      '"Expected outcome: Once applied, health checks will report healthy."'
    ],
    colorClass: {
      activeBorder: 'border-blue-500 ring-1 ring-blue-500/30',
      activeBg: 'bg-blue-50/80 dark:bg-blue-950/40',
      activeText: 'text-blue-800 dark:text-blue-200',
      badgeBg: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
      badgeText: 'text-blue-700 dark:text-blue-300',
      glow: 'shadow-blue-500/10'
    }
  },
  {
    id: 'balanced',
    label: 'Balanced Professional',
    shortLabel: 'Balanced Professional',
    name: 'Balanced Professional',
    emoji: '⚖️',
    badge: 'Enterprise Standard',
    caseScenario: 'Standard case updates • Routine troubleshooting • Technical consultations',
    caseGoal: 'Gold-standard enterprise support update: clear technical context, polite acknowledgments, structured explanations, and clear next steps.',
    clarity: 50,
    tone: 50,
    directive: 'A standard case update. Answer confirmed questions directly, mark anything still in progress as such, and end with a clear next step and who owns it. Courteous and plain.',
    keyPhrases: [
      '"Based on our technical analysis of your environment..."',
      '"Here is our recommended next step to validate:"',
      '"Please let us know if you observe any further anomalies."'
    ],
    colorClass: {
      activeBorder: 'border-purple-500 ring-1 ring-purple-500/30',
      activeBg: 'bg-purple-50/80 dark:bg-purple-950/40',
      activeText: 'text-purple-800 dark:text-purple-200',
      badgeBg: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
      badgeText: 'text-purple-700 dark:text-purple-300',
      glow: 'shadow-purple-500/10'
    }
  },
  {
    id: 'humane_empathetic',
    label: 'Natural & Empathetic Support',
    shortLabel: 'Natural & Empathetic',
    name: 'Natural & Empathetic Support',
    emoji: '🌿',
    badge: 'High-Touch / De-escalation',
    caseScenario: 'Frustrated customers • High-stakes escalations • Rebuilding confidence & rapport',
    caseGoal: 'De-escalate tension and rebuild trust with warm human presence, eliminating robotic boilerplate while providing reassurance and partnership.',
    clarity: 60,
    tone: 80,
    directive: 'The customer is frustrated. Write like an engineer who cares about their situation: acknowledge the specific problem and its impact in your own words, thank them for their patience if they have waited, explain what is happening and why in plain language, and say what comes next. Avoid stock apologies and boilerplate. Promise follow-up only if the draft does.',
    keyPhrases: [
      '"Thank you for your patience and cooperation while we worked through this"',
      '"We understand how stressful this situation has been for your team"',
      '"I will be personally monitoring this case with you until fully resolved"'
    ],
    colorClass: {
      activeBorder: 'border-emerald-500 ring-1 ring-emerald-500/30',
      activeBg: 'bg-emerald-50/80 dark:bg-emerald-950/40',
      activeText: 'text-emerald-800 dark:text-emerald-200',
      badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
      badgeText: 'text-emerald-700 dark:text-emerald-300',
      glow: 'shadow-emerald-500/10'
    }
  }
];

export interface ClientPersonaOption {
  id: string;
  label: string;
  shortRole: string;
  roleDescription: string;
  focusHint: string;
}

export const CLIENT_PERSONAS: ClientPersonaOption[] = [
  { 
    id: 'tech_lead', 
    label: 'DevOps / Tech Lead', 
    shortRole: 'DevOps & Cloud Lead',
    roleDescription: 'Impacted Enterprise Tech Lead / Senior DevOps Engineer', 
    focusHint: 'Cares about root cause, logs, command syntax & reproduction steps' 
  },
  { 
    id: 'vp_eng', 
    label: 'VP / Engineering Exec', 
    shortRole: 'VP of Engineering',
    roleDescription: 'Enterprise VP of Engineering / Business Sponsor', 
    focusHint: 'Cares about SLA commitments, business downtime, blast radius & timeline' 
  },
  { 
    id: 'security_risk', 
    label: 'Security & Compliance', 
    shortRole: 'Compliance Lead',
    roleDescription: 'Security & Compliance Officer / Risk Lead', 
    focusHint: 'Cares about data protection, vulnerability impact, incident containment' 
  },
  { 
    id: 'customer', 
    label: 'Business Client', 
    shortRole: 'Business Client',
    roleDescription: 'Impacted Enterprise Business Client', 
    focusHint: 'Cares about clear plain-English steps, empathetic support & reassurance' 
  },
];

/** The preset whose sliders match these values exactly, if any. */
export function presetMatching(clarity: number, tone: number, liability?: number): CasePresetItem | undefined {
  return CASE_PRESETS.find((p) => p.clarity === clarity && p.tone === tone && (liability === undefined || (p.liability ?? 50) === liability));
}

export const wordCount = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);
