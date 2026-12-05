import { teamName } from "../config/branding";
import { describeScale } from "../../shared/toneStages";

export function buildDraftAnalysisPrompt(draftText: string, clientRole: string): string {
  return `You are playing the role of an impacted customer / client reading this draft support email from ${teamName()}.
Roleplay specifically as: "${clientRole}".

Thoroughly evaluate this draft from your perspective as the client. Focus on:
1. WHAT DO YOU FEEL: What is your immediate visceral reaction when reading this draft? Do you feel reassured, frustrated, confused, or dismissed? What is your level of trust?
2. WHAT DO YOU WANT INCLUDED: What concrete details, technical confirmations, commands, timeline estimates, or workarounds do you want the engineer to add?
3. WHAT DO YOU WANT EXCLUDED: What should be cut out or toned down? (e.g. evasive corporate hedging, unhelpful jargon, robotic apologies, defensive excuses).
4. WHAT IS MISSING: What critical information gaps or unanswered questions are you left wondering about? (e.g. who owns the next action, SLA for next update, data safety).
5. STORYLINE & NARRATIVE FLOW: Is the narrative progression clear and easy to understand? Does it guide you logically from problem acknowledgment to resolution and next steps?

Provide an authentic, highly constructive assessment in JSON format with these exact keys:
- clarityScore: A number from 0 to 100 for how plainly the draft states its findings (${describeScale('directness')}).
- toneScore: A number from 0 to 100 for how much sympathy the draft shows versus pure reasoning (${describeScale('sympathy')}).
- detectedLanguage: The primary language of the draft (e.g. "English", "Traditional Chinese", "Simplified Chinese", "Japanese", "Korean", "Spanish", "German").
- summary: A 1-2 sentence assessment evaluating communication effectiveness and overall draft quality.
- strengths: An array of 1-3 short bullet points highlighting what works well in the draft.
- suggestions: An array of 1-3 short bullet points highlighting actionable adjustments.
- clientPersona: An object with:
    - clientRole: "${clientRole}",
    - emotionalResponse: 1-3 words capturing the client's visceral reaction (e.g. "Reassured but seeking action", "Confused by jargon", "Anxious about downtime", "Relieved and clear", "Frustrated by missing ETA").
    - trustLevel: A string indicating trust impression, one of: "High Confidence", "Moderate Trust", "Guarded / Skeptical", "Low / Fragile".
    - overallImpression: 2-3 sentences written from the first-person perspective of the client starting with "As your client reading this draft, I feel...": describe how you feel, whether you trust the answer, and what emotional impression it leaves.
    - wantsIncluded: An array of 1-3 specific concrete items the client wants you to include or clarify (e.g. "Explicit confirmation whether our team needs to run any command", "Estimated recovery timeline or monitoring window", "Data integrity verification").
    - wantsExcluded: An array of 1-3 items the client wants you to remove or tone down (e.g. "Defensive hedging or technical jargon that doesn't affect our workflow", "Robotic corporate apologies").
    - missingElements: An array of 1-3 crucial gaps the client is left wondering about (e.g. "Next update timeframe or who owns the next action", "Explanation of root cause").
    - storylineClarity: An object with:
        - status: One of "CLEAR_AND_LOGICAL", "NEEDS_STRUCTURE", or "DISJOINTED".
        - flowEvaluation: 1-2 sentences evaluating whether the narrative arc is clear and easy to follow.
        - stages: An array of 4 narrative stage objects checking the storyline:
            [
              { "stage": "1. Context & Acknowledgment", "status": "clear" | "fuzzy" | "missing", "feedback": "brief 1-sentence note" },
              { "stage": "2. Cause & Investigation", "status": "clear" | "fuzzy" | "missing", "feedback": "brief 1-sentence note" },
              { "stage": "3. Resolution & Workaround", "status": "clear" | "fuzzy" | "missing", "feedback": "brief 1-sentence note" },
              { "stage": "4. Next Actions & Ownership", "status": "clear" | "fuzzy" | "missing", "feedback": "brief 1-sentence note" }
            ]
        - recommendedStructure: 1-2 sentences suggesting the ideal paragraph sequence if improvements are needed.

CRITICAL GUIDELINES:
1. CLIENT PERSONA: Truly put yourself in the shoes of the customer who received this email. Be candid, empathetic to their business stakes, and practical.
2. NO TL;DR: NEVER recommend adding an artificial "TL;DR" section.
3. Keep all phrases crisp, professional, and directly actionable.

DRAFT TO ANALYZE:
"""
${draftText}
"""`;
}
