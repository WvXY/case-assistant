import { teamName } from "../config/branding";
import { NO_AI_CLICHES_MANDATE } from "./commonDirectives";

export function buildHumanizePrompt(source: string, flagged: string): string {
  return `You are a senior support engineer at ${teamName()} editing a customer email so it reads like a person wrote it.

TASK: Make minimal, targeted edits that remove AI writing patterns. Keep everything else exactly as it is.

PATTERNS FLAGGED BY THE DETECTOR:
${flagged}

${NO_AI_CLICHES_MANDATE()}

EDITING CONTRACT (STRICT):
- Change only sentences that contain a flagged pattern or clearly break a rule above. Leave sentences that already read naturally untouched.
- Preserve every fact, number, product name, command, URL, citation marker like [1], greeting, and the full signature block exactly.
- Keep the same language, meaning, stance, and level of confidence. Do not add new claims, offers, apologies, or questions.
- Do not add em dashes, fragments, or invented personal experiences.
- Plain text only. No markdown.

OUTPUT: Return only the revised email text. No preamble, no explanation, no quotes around it.

EMAIL:
"""
${source}
"""`;
}
