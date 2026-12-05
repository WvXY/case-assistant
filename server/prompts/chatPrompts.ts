import { teamName } from "../config/branding";
import { NO_AI_CLICHES_MANDATE, APAC_LOCALIZATION_MANDATE } from "./commonDirectives";
import { buildToneInstructions } from "../../shared/toneStages";
import { languageInstructions, personalName } from "./emailPrompts";

export interface ChatDialogueMessage {
  id?: string;
  role: 'customer' | 'agent' | 'system';
  text: string;
  timestamp?: number;
}

export type ChatStance = 'AUTO' | 'DIRECT_SOLUTION' | 'CLARIFY_DIAGNOSE' | 'HOLD_INVESTIGATE' | 'EMPATHY_DEESCALATE' | 'SESSION_WRAPUP';
export type ChatResponseLength = 'CONCISE' | 'BALANCED' | 'STEP_BY_STEP';

/** What each stance asks of the reply. Unknown stances fall back to AUTO. */
const CHAT_STANCES: Record<ChatStance, string> = {
  AUTO: `APPROACH: CHOOSE WHAT THIS TURN NEEDS
- The engineer's direction for this turn, when given, decides the approach.
- Otherwise, work out what the customer needs, what is already known, and what has already been tried in this chat. Never suggest again something they said they tried.
- If you can answer with confidence, lead with the answer or the most likely fix.
- If the answer depends on details you don't have, ask for the one or two that matter most, and say what to try meanwhile if something safe applies.
- If the customer asked several things, address each one.`,
  DIRECT_SOLUTION: `APPROACH: DIRECT SOLUTION
- Put the answer or fix in the first sentence.
- Follow with the exact steps or commands, if any.
- Keep the explanation to what the customer needs to act on it.`,
  CLARIFY_DIAGNOSE: `APPROACH: GATHER DIAGNOSTICS
- Acknowledge the problem in one short sentence.
- Ask only for the details that would change the next step (for example the resource ID, the exact error text, when it started, or how to reproduce it). Two or three questions at most.
- Phrase them so the customer can answer each in a line.`,
  HOLD_INVESTIGATE: `APPROACH: ASK FOR A SHORT HOLD
- Thank the customer for the details and say you are looking into it.
- Ask them to hold for a few minutes, and say you will come back with an update in this chat.
- Name what you are checking only if the engineer's notes say what it is.`,
  EMPATHY_DEESCALATE: `APPROACH: DE-ESCALATE
- Acknowledge the specific impact or urgency the customer described, calmly and in your own words.
- Skip stock apologies; show you understand by being specific.
- Say what is happening next and who is doing it, limited to what the engineer's notes support.`,
  SESSION_WRAPUP: `APPROACH: WRAP UP THE SESSION
- Summarize in a sentence or two what was resolved or agreed, and any next step that is still open and whose it is.
- Ask whether there is anything else they need on this before you close.
- End with a short, friendly sign-off suited to chat.`,
};

const CHAT_LENGTHS: Record<ChatResponseLength, string> = {
  CONCISE: 'LENGTH: Concise. One or two short paragraphs, suited to the pace of live chat.',
  BALANCED: 'LENGTH: Balanced. Enough context to be complete, still easy to read in a chat window.',
  STEP_BY_STEP: 'LENGTH: Step by step. A numbered list of actions or commands, one per step, with a one-line lead-in.',
};

export interface BuildChatSupportPromptParams {
  customerChat?: string;
  dialogueMessages?: ChatDialogueMessage[];
  agentNotes?: string;
  chatStance?: ChatStance | string;
  responseLength?: ChatResponseLength | string;
  directness?: number;
  empathy?: number;
  language?: string;
  agentName?: string;
  userNamesByLanguage?: Record<string, string>;
  customStyleDirective?: string;
  /** The reply being refined, when this is a refinement rather than a new turn. */
  previousReply?: string;
}

export function buildChatSupportPrompt(params: BuildChatSupportPromptParams): string {
  const {
    customerChat = '',
    dialogueMessages = [],
    agentNotes = '',
    chatStance = 'AUTO',
    responseLength = 'CONCISE',
    directness = 75,
    empathy = 55,
    language = 'AUTO',
    agentName = teamName(),
    customStyleDirective = '',
    previousReply = ''
  } = params;

  const toneGuide = buildToneInstructions({ directness, sympathy: empathy });
  const langGuide = languageInstructions()[language] || languageInstructions().AUTO;
  const stanceInstruction = CHAT_STANCES[chatStance as ChatStance] ?? CHAT_STANCES.AUTO;
  const lengthInstruction = CHAT_LENGTHS[responseLength as ChatResponseLength] ?? CHAT_LENGTHS.BALANCED;

  let dialogueSection = '';
  if (dialogueMessages && dialogueMessages.length > 0) {
    dialogueSection = `CONTINUOUS LIVE CHAT DIALOGUE (CHRONOLOGICAL ORDER):
${dialogueMessages.map((m, idx) => {
  const speaker = m.role === 'customer' ? 'Customer' : m.role === 'agent' ? agentName : 'System';
  return `[Turn ${idx + 1}] ${speaker}: ${m.text}`;
}).join('\n\n')}

CRITICAL INSTRUCTION FOR CONTINUOUS CHAT:
- Continue this active conversation naturally based on the latest message from the customer.
- Do NOT repeat greetings or introductions if they have already been said earlier in the dialogue.
- Address the customer's latest question directly, maintaining continuity with all previous context and instructions exchanged above.`;
  } else {
    dialogueSection = `CUSTOMER'S CHAT MESSAGE / TRANSCRIPT:
"""
${customerChat.trim() || '(No chat text provided yet)'}
"""`;
  }

  return `You are an expert support engineer at ${teamName()} responding to a customer via LIVE CHAT / INSTANT MESSAGING.

COMMUNICATION CONTEXT: LIVE CHAT (NOT AN EMAIL)
- In live chat, communication is real-time, continuous, agile, natural, and friendly.
- DO NOT use formal email letters, "Dear [Name]", multi-line email headers, or formal closing email signatures like "Best regards, [Name], ${teamName()}".
- Write directly as the engineer speaking naturally to the customer in a live chat window.
- If introducing yourself at the start of a brand-new chat session with no prior history, use a natural opener like "${personalName(agentName) ? `Hi [Customer], thanks for reaching out. I'm ${personalName(agentName)} with ${teamName()}.` : `Hi [Customer], thanks for reaching out to ${teamName()}.`}" (or localized equivalent). If conversation is already ongoing, jump straight into answering the latest turn.
- NEVER translate "${teamName()}" into other languages; keep the team / brand name exactly as written.

${stanceInstruction}

${lengthInstruction}

${toneGuide}

LANGUAGE: ${langGuide}
${customStyleDirective ? `\nADDITIONAL DIRECTION FOR THIS REPLY (takes priority over the approach and tone above):\n${customStyleDirective}\n` : ''}

${NO_AI_CLICHES_MANDATE()}

${APAC_LOCALIZATION_MANDATE()}

ADDITIONAL LIVE CHAT FORMATTING RULES:
1. Always output strictly plain text.
2. If providing links, documentation, or references, ALWAYS expand them using this exact format:
   [1] URL NAME (if title/name exists)
   https://xxx
3. If providing terminal commands, CLI syntax, or code snippets, format them cleanly on their own line.
4. Be friendly, solution-oriented, and conversational.
5. Output ONLY the chat response ready to paste into the live chat window.

ACCURACY:
- Use Google Search to check product behavior, commands, settings, limits, and error meanings before stating them. Prefer official documentation. Skip the search when the reply needs no technical facts.
- If you can't confirm something, say so plainly or ask. Do not guess.
- Only include a link if it came from your search results, the conversation, or the engineer's notes.
- Never claim to have checked logs, accounts, or internal tools, or to have taken an action, unless the engineer's notes say so.

${dialogueSection}

${previousReply.trim() ? `YOUR PREVIOUS REPLY TO THE LATEST MESSAGE (revise this one; keep its facts and meaning unless the direction below says otherwise):\n"""\n${previousReply.trim()}\n"""\n` : ''}
${agentNotes.trim() ? `ENGINEER'S DIRECTION / FACTS FOR THIS TURN:\n"""\n${agentNotes.trim()}\n"""\n` : ''}

Generate the live chat response now:`;
}
