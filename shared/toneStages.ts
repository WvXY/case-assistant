/**
 * The three tone sliders (directness, sympathy, liability), shared by the UI and the prompts.
 *
 * Each slider has five stages at 0, 25, 50, 75 and 100. The UI shows the labels; the
 * server turns the chosen stages into prompt directives with buildToneInstructions().
 * Keep both in this one file so what the user picks is exactly what the model is told.
 */

export type ToneDimension = 'directness' | 'sympathy' | 'liability';

export interface ToneStage {
  /** Slider position: 0, 25, 50, 75 or 100. */
  value: number;
  /** Name used in the prompt. */
  name: string;
  /** Name shown beside the slider. */
  badgeTitle: string;
  /** Short name used in summaries, e.g. "Clear & Direct". */
  shortLabel: string;
  /** One-word label for the slider ends. */
  pillLabel: string;
  /** Tooltip text. */
  desc: string;
  /** What the model is told to do at this stage. */
  directive: string;
}

export const DIRECTNESS_STAGES: ToneStage[] = [
  {
    value: 0,
    name: 'Guarded',
    badgeTitle: 'Guarded',
    shortLabel: 'Vague & Guarded',
    pillLabel: 'Vague',
    desc: 'States only what is confirmed and frames everything else as still under review.',
    directive: 'State only what is confirmed and present everything else as still under review. Do not name a root cause, confirm a defect, or commit to a fix or a date. Describe what was observed and what is being done, not what it means. Still respond to every question the customer asked, even when the answer is that it is not known yet.',
  },
  {
    value: 25,
    name: 'Hedged',
    badgeTitle: 'Softened & Hedged',
    shortLabel: 'Softened & Hedged',
    pillLabel: 'Softened',
    desc: 'Shares the likely explanation, clearly marked as preliminary.',
    directive: 'Share the likely explanation, marked as preliminary ("this looks related to...", "we are still confirming"). State confirmed facts plainly and hedge only the unconfirmed ones, with one hedge per claim.',
  },
  {
    value: 50,
    name: 'Balanced',
    badgeTitle: 'Balanced Stance',
    shortLabel: 'Balanced Stance',
    pillLabel: 'Balanced',
    desc: 'Clear answers on what is confirmed, qualifiers only on what is not.',
    directive: 'Answer directly where the facts are confirmed and qualify only what is not. Put the answer first, then the reasoning, then the next step.',
  },
  {
    value: 75,
    name: 'Direct',
    badgeTitle: 'Clear & Direct',
    shortLabel: 'Clear & Direct',
    pillLabel: 'Direct',
    desc: 'Leads with the answer, names the cause when known, gives explicit next steps.',
    directive: 'Open with the answer or the fix in the first sentence. Name the cause when it is known, give explicit next steps, and drop qualifiers from confirmed facts.',
  },
  {
    value: 100,
    name: 'Explicit',
    badgeTitle: 'Direct & Explicit',
    shortLabel: 'Direct & Explicit',
    pillLabel: 'Explicit',
    desc: 'Plain declarative statements of situation, cause, fix and who does what next.',
    directive: 'State the situation, the cause and the fix in plain declarative sentences with no softening. When something is unknown, say so outright ("we do not know yet") instead of hedging around it. Spell out exactly who does what next.',
  },
];

export const SYMPATHY_STAGES: ToneStage[] = [
  {
    value: 0,
    name: 'Fact-based',
    badgeTitle: 'Strictly Reasonable',
    shortLabel: 'Strictly Reasonable',
    pillLabel: 'Reasonable',
    desc: 'Cause-and-effect reasoning only; constraints stated without apologies.',
    directive: 'Explain in cause-and-effect terms with no apologies or emotional language. If the request cannot be done, give the constraint and the reason, then the alternative if one exists.',
  },
  {
    value: 25,
    name: 'Objective',
    badgeTitle: 'Objective Business',
    shortLabel: 'Logical Business',
    pillLabel: 'Objective',
    desc: 'Calm, neutral business tone focused on the technical rationale.',
    directive: 'Use a calm, neutral business tone. Acknowledge the issue in a few words at most, then move to the technical rationale.',
  },
  {
    value: 50,
    name: 'Balanced',
    badgeTitle: 'Balanced Professional',
    shortLabel: 'Balanced Business',
    pillLabel: 'Balanced',
    desc: 'Courteous and plain; acknowledges impact briefly, then explains.',
    directive: 'Be courteous and plain. Where it fits, acknowledge the impact in one sentence, then focus on the explanation and next steps.',
  },
  {
    value: 75,
    name: 'Empathetic',
    badgeTitle: 'Empathetic',
    shortLabel: 'Empathetic & Warm',
    pillLabel: 'Empathetic',
    desc: 'Acknowledges the specific impact on the customer before the technical content.',
    directive: 'Before the technical content, acknowledge the specific impact on the customer (their deadline, their users, the downtime) in your own words. Tie the warmth to what the customer actually said rather than generic sympathy.',
  },
  {
    value: 100,
    name: 'Deeply sympathetic',
    badgeTitle: 'Deep Sympathy',
    shortLabel: 'Deep Sympathy',
    pillLabel: 'Sympathetic',
    desc: 'Leads with sincere, specific regret, especially when the answer is no.',
    directive: 'Lead with a sincere, specific acknowledgment of the disruption, and an apology where one is due, before anything else, especially when the answer is no. Say why it matters to them, then explain the limit and offer every real alternative. Make the sympathy specific to their situation; a stock apology reads as insincere.',
  },
];

export const LIABILITY_STAGES: ToneStage[] = [
  {
    value: 0,
    name: 'Accountable',
    badgeTitle: 'Direct Ownership',
    shortLabel: 'Open & Committed',
    pillLabel: 'Accountable',
    desc: 'Owns the problem plainly and commits to the fix and follow-up.',
    directive: 'Own the problem plainly. If the issue is on our side, say so, apologize once, and commit to the concrete fix and follow-up that the source material supports.',
  },
  {
    value: 25,
    name: 'Transparent',
    badgeTitle: 'Factual Context',
    shortLabel: 'Transparent',
    pillLabel: 'Pragmatic',
    desc: 'Shares verified findings openly, including our part in them.',
    directive: 'Share verified findings openly, including our part in them, and own the remediation. Commit only to what is already planned.',
  },
  {
    value: 50,
    name: 'Balanced',
    badgeTitle: 'Balanced Prudence',
    shortLabel: 'Balanced Prudence',
    pillLabel: 'Standard',
    desc: 'Acknowledges what is confirmed; no commitments beyond what the source supports.',
    directive: 'Acknowledge what is confirmed, qualify what is not, and make no commitments (dates, credits, guarantees) beyond what the source material supports.',
  },
  {
    value: 75,
    name: 'Guarded',
    badgeTitle: 'Guarded Qualifiers',
    shortLabel: 'Diplomatic Stance',
    pillLabel: 'Diplomatic',
    desc: 'Describes observations rather than conclusions; no fault or deadlines unless confirmed.',
    directive: 'Describe observations rather than conclusions ("errors were observed between 08:10 and 08:40 UTC"). Do not concede fault, confirm a defect, or give firm deadlines unless the source material already confirms them. Use neutral phrasing for causes still under review.',
  },
  {
    value: 100,
    name: 'No liability',
    badgeTitle: 'Politician (Zero Liability)',
    shortLabel: 'Politician Stance',
    pillLabel: 'Politician',
    desc: 'Answers fully and confidently without admitting fault or promising outcomes.',
    directive: 'Answer every question fully and confidently, but do not admit fault, confirm a defect, accept responsibility, or promise dates, credits or outcomes. Present causes as observations and the current state as what monitoring shows. Put weight on what has been done and what the customer can do next. Deflection must stay truthful: never invent causes, telemetry, or investigations to fill a gap.',
  },
];

export const TONE_STAGES: Record<ToneDimension, ToneStage[]> = {
  directness: DIRECTNESS_STAGES,
  sympathy: SYMPATHY_STAGES,
  liability: LIABILITY_STAGES,
};

/** The stage nearest to a 0-100 score. */
export function stageFor(dimension: ToneDimension, score: number): ToneStage {
  const s = Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 50;
  return TONE_STAGES[dimension][Math.round(s / 25)];
}

export const getClarityLevel = (score: number) => stageFor('directness', score);
export const getToneLevel = (score: number) => stageFor('sympathy', score);
export const getLiabilityLevel = (score: number) => stageFor('liability', score);

const DIMENSION_TITLES: Record<ToneDimension, string> = {
  directness: 'Directness (how plainly findings are stated)',
  sympathy: 'Warmth (reasoning versus sympathy)',
  liability: 'Liability (how much fault and commitment to accept)',
};

/** One-line description of a slider's scale, for prompts that score a draft on it. */
export function describeScale(dimension: ToneDimension): string {
  return TONE_STAGES[dimension].map((s) => `${s.value} = ${s.name.toLowerCase()}`).join('; ');
}

/**
 * The tone block for a prompt. Liability is included only when given, since only the
 * draft rewriter exposes that slider.
 */
export function buildToneInstructions(scores: { directness?: number; sympathy?: number; liability?: number }): string {
  const lines = (['directness', 'sympathy', 'liability'] as const)
    .filter((d) => d !== 'liability' || scores.liability !== undefined)
    .map((d) => {
      const stage = stageFor(d, scores[d] ?? 50);
      const position = TONE_STAGES[d].indexOf(stage) + 1;
      return `- ${DIMENSION_TITLES[d]}: ${stage.name} (${position}/5). ${stage.directive}`;
    });

  return `TONE SETTINGS (chosen by the engineer; apply them together):
${lines.join('\n')}
Tone shapes wording only. It never overrides accuracy: do not invent facts, causes, actions or commitments to fit a tone.`;
}
