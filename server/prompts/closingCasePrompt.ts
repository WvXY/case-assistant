import { teamName } from "../config/branding";
import { personalName, signatureLines } from "./emailPrompts";

import { CLOSING_NOTE_MARKER, DEFAULT_CLOSING_NOTE_TEMPLATE, resolveNoteTemplate } from "../../shared/noteTemplates";
import { CASE_LANGUAGES, detectInboundCaseLanguage, type CaseLanguage } from "../../shared/caseLanguage";

export { detectInboundCaseLanguage };
export const CLOSING_LANGS = CASE_LANGUAGES;
export type ClosingLang = CaseLanguage;

export const LANGUAGE_LABELS: Record<ClosingLang, string> = {
  EN: 'English',
  JP: 'Japanese (日本語)',
  TC: 'Traditional Chinese (繁體中文)',
  SC: 'Simplified Chinese (简体中文)',
  KR: 'Korean (한국어)'
};

export interface ClosingCasePromptParams {
  caseNotes: string;
  closingType: string;
  agentName: string;
  userNamesByLanguage: Partial<Record<string, string>>;
  lastContactDate: string;
  instructions: string;
  fallbackDetectedLang: ClosingLang;
  requestedLang: string;
  isAutoMode: boolean;
  closingNoteTemplate?: string;
}

export function buildClosingCasePrompt({
  caseNotes,
  closingType,
  agentName,
  userNamesByLanguage,
  lastContactDate,
  instructions,
  fallbackDetectedLang,
  requestedLang,
  isAutoMode,
  closingNoteTemplate
}: ClosingCasePromptParams): string {
  const noteTemplate = resolveNoteTemplate(closingNoteTemplate, DEFAULT_CLOSING_NOTE_TEMPLATE);
  // Personal names only; empty means "sign as the team" (avoids "Team / Team" signatures)
  const enAgentName = personalName(userNamesByLanguage?.EN, agentName);
  const jpAgentName = personalName(userNamesByLanguage?.JP, enAgentName);
  const tcAgentName = personalName(userNamesByLanguage?.TC, enAgentName);
  const scAgentName = personalName(userNamesByLanguage?.SC, enAgentName);
  const krAgentName = personalName(userNamesByLanguage?.KR, enAgentName);
  const nameLabel = (n: string) => n || `(none: write as ${teamName()}, with no personal name)`;
  const jpIntro = jpAgentName ? `${teamName()}の${jpAgentName}でございます` : `${teamName()}でございます`;

  const languageDetectionDirective = isAutoMode
    ? `AUTOMATIC LANGUAGE DETECTION (CRITICAL):
- Mode: AUTO DETECT (Match Case Language to Output Email Language).
- Analyze the RAW CASE NOTES & COMMUNICATION HISTORY to detect the language of the case.
- MIXED-LANGUAGE RULE: When the case notes contain mixed languages (for example, internal support engineer notes/logs in English and customer messages in another language, or vice versa), ALWAYS PRIORITIZE THE CUSTOMER'S INBOUND MESSAGE / CUSTOMER REPLY LANGUAGE.
- If there are only engineer notes and no direct customer quotes, detect the primary human language of those notes.
- Set "detectedLanguage" in your JSON output to the exact code: "EN", "JP", "TC", "SC", or "KR" (Heuristic pre-check suggests: "${fallbackDetectedLang}").`
    : `MANUAL LANGUAGE OVERRIDE:
- The user explicitly selected "${requestedLang}" as the target case & output email language.
- Set "detectedLanguage" in your JSON output strictly to "${requestedLang}".`;

  return `You are a Principal Technical Support Engineer and Communication Specialist at ${teamName()}.
Analyze the following raw case notes, investigation reports, customer replies, and official communications from a support case ticket:

=== RAW CASE NOTES & COMMUNICATION HISTORY ===
"""
${caseNotes}
"""
=============================================
${instructions.trim() ? `\nENGINEER'S CLOSING INSTRUCTIONS / DIRECTIVES:
"""
${instructions.trim()}
"""
(CRITICAL MANDATE: You MUST seamlessly integrate these instructions into the closing email—such as thanking the customer for their patience/collaboration, reminding them to contact us if the issue reoccurs, and reassuring them that we are always here to help.)\n` : ''}
CONFIGURATION:
- Closing Type: ${closingType === 'GHOST' ? 'GHOST CLOSING (Customer did not reply for an extended period, so closing due to lack of response)' : 'NORMAL CLOSING (Customer confirmed issue is resolved or agreed to close)'}
${languageDetectionDirective}
- Agent Name (EN): ${nameLabel(enAgentName)}
- Agent Name (JP): ${nameLabel(jpAgentName)}
- Agent Name (TC): ${nameLabel(tcAgentName)}
- Agent Name (SC): ${nameLabel(scAgentName)}
- Agent Name (KR): ${nameLabel(krAgentName)}
- Last Contact Date reference for Ghost close: "${lastContactDate ? lastContactDate : 'auto-detect from case notes or use natural phrasing (e.g. recently / 先日)'}"

STRICT TEMPLATE OPTIMIZATION DIRECTIVE (CRITICAL - KEEP CONCISE & NON-REPETITIVE):
The customer closing email MUST be concise, crisp, and professional. Eliminate long repetitive boilerplate and verbose paragraphs.
You MUST strictly include the following 4 core elements in each language version:
1. 15-Day Reopen Policy: Reply to this email within 15 days to reopen this case; after 15 days, please submit a new support case.
2. Case Summary: Clean bullet points with:
   - Issue (concise 1-sentence description of reported issue)
   - Impacted Service (the product / service / component exactly as the case notes name it; never name one the notes don't mention. If the notes don't name one, describe the affected component in the notes' own words, e.g. "the customer's checkout API / database connection pool")
   - Resolution / Investigation Summary (concise summary of technical findings and fix)
3. Questionnaire Invitation: Mention that a simple questionnaire will be sent shortly, and invite them to complete it / share feedback.
4. Engineer Instructions: Any specific instructions from the engineer (e.g. thanking the customer, we are here to help, contact us if issue reoccurs).
5. Strict Plain Text Links: All links must be expanded using:
   [1] URL NAME(if exist)
   https://xxx

TEMPLATES BY LANGUAGE:

A) ENGLISH VERSION (EN):
${closingType === 'GHOST' ? `Hello <Customer First Name if known, else omit name>,

Following up on our previous update${lastContactDate ? ` on ${lastContactDate}` : ''}, as we have not heard back from you, we are closing this support case for now.
${instructions.trim() ? `\n<Incorporate engineer instructions naturally here>\n` : ''}
If this issue reoccurs or if you still need assistance, you can reply directly to this email within 15 days to reopen this case. After 15 days, please open a new support case.

Case Summary:
- Issue: <concise 1-sentence description of reported issue>
- Impacted Service: <impacted product / service>
- Resolution: <concise technical summary of findings and resolution>

A simple questionnaire will be sent shortly; we invite you to complete it to help us improve our support.

Best regards,
${signatureLines(enAgentName)}` : `Hello <Customer First Name if known, else omit name>,

Thank you for confirming that the issue is resolved. I will now proceed to close this support case.
${instructions.trim() ? `\n<Incorporate engineer instructions naturally here, e.g. Thank you for your partnership and cooperation throughout our investigation. We are always here to help if you need anything further.>\n` : ''}
If this issue reoccurs or if you have any questions, you can reply directly to this email within 15 days to reopen this case. After 15 days, please open a new support case.

Case Summary:
- Issue: <concise 1-sentence description of reported issue>
- Impacted Service: <impacted product / service>
- Resolution: <concise technical summary of findings and resolution>

A simple questionnaire will be sent shortly; we invite you to complete it to help us improve our support.

Best regards,
${signatureLines(enAgentName)}`}

B) JAPANESE VERSION (JP):
${closingType === 'GHOST' ? `ご担当者様 (or <Customer Name> 様 if known)

平素より大変お世話になっております。${jpIntro}。

${lastContactDate ? lastContactDate : '先日'}にお送りしたご案内につきまして、一定期間ご連絡が確認できなかったため、本ケースは一旦クローズとさせていただきます。
${instructions.trim() ? `\n<Incorporate engineer instructions naturally here in polite Japanese>\n` : ''}
万が一同様の事象が再発した場合や追加のサポートが必要な場合は、本メール送信日より15日以内にご返信いただければ本ケースを再開いたします。15日を経過した後は新規サポートケースをご起票くださいますようお願いいたします。

【ケース概要】
・事象：<Extracted concise description of issue in Japanese>
・対象サービス：<Identified product / service>
・対応結果・調査内容：<Structured concise summary of resolution in Japanese>

なお、本メール送信後まもなく簡単なアンケートをお送りいたします。ぜひご協力いただけますと幸いです。

今後ともよろしくお願い申し上げます。

${signatureLines(jpAgentName)}` : `ご担当者様 (or <Customer Name> 様 if known)

平素より大変お世話になっております。${jpIntro}。

問題が解決した旨のご連絡をいただき、誠にありがとうございます。本件をクローズとさせていただきます。
${instructions.trim() ? `\n<Incorporate engineer instructions naturally here in polite Japanese>\n` : ''}
万が一同様の事象が再発した場合は、本メール送信日より15日以内にご返信いただければ本ケースを再開いたします。15日を経過した後は、お手数ですが新規サポートケースをご起票くださいますようお願いいたします。

【ケース概要】
・事象：<Extracted concise description of issue in Japanese>
・対象サービス：<Identified product / service>
・対応結果・調査内容：<Structured concise summary of resolution in Japanese>

なお、本メール送信後まもなく簡単なアンケートをお送りいたします。ぜひご協力いただけますと幸いです。

今後ともよろしくお願い申し上げます。

${signatureLines(jpAgentName)}`}

C) TRADITIONAL CHINESE VERSION (TC - 繁體中文):
- Use Taiwan/HK enterprise IT terminology (伺服器, 網路, 記憶體, 支援案件).
- Include 15-day reopen policy (若此問題再次發生，您可在本郵件發送後 15 天內直接回覆以重新開啟此案件；若超過 15 天，請建立新的支援案件。).
- Include 【案件摘要】 (問題描述 / 受影響服務 / 處理結果與調查摘要).
- Include questionnaire invitation and engineer instructions.
- Sign off with:
祝 順心，
${signatureLines(tcAgentName)}

D) SIMPLIFIED CHINESE VERSION (SC - 简体中文):
- Use Mainland China enterprise IT terminology (项目, 服务器, 网络, 内存, 工单).
- Include 15-day reopen policy (若此问题再次发生，您可在本邮件发送后 15 天内直接回复以重新开启此工单；若超过 15 天，请提交新的支持工单。).
- Include 【案件摘要】 (问题描述 / 受影响服务 / 处理结果与调查摘要).
- Include questionnaire invitation and engineer instructions.
- Sign off with:
祝好，
${signatureLines(scAgentName)}

E) KOREAN VERSION (KR - 한국어):
- Use polite enterprise Korean (하십시오체 / 해요체).
- Include 15-day reopen policy (동일한 문제가 재발하거나 추가 지원이 필요한 경우, 본 이메일 발송일로부터 15일 이내에 회신해 주시면 케이스를 다시 열 수 있습니다. 15일이 경과한 후에는 새로운 지원 케이스를 생성해 주시기 바랍니다.).
- Include [케이스 요약] (증상 / 대상 서비스 / 조치 및 조사 내용).
- Include questionnaire invitation and engineer instructions.
- Sign off with:
감사합니다.
${signatureLines(krAgentName)}

INTERNAL CLOSING NOTE (STRICTLY IN ENGLISH ONLY):
- Format must exactly follow this template:
${CLOSING_NOTE_MARKER}

${noteTemplate}

OUTPUT FORMAT:
Respond with a single valid JSON object with the following keys:
{
  "detectedLanguage": "EN | JP | TC | SC | KR",
  "closingEmailEN": "string (English closing email)",
  "closingEmailJP": "string (Japanese closing email)",
  "closingEmailTC": "string (Traditional Chinese closing email)",
  "closingEmailSC": "string (Simplified Chinese closing email)",
  "closingEmailKR": "string (Korean closing email)",
  "internalClosingNote": "string (English internal note strictly following the template above)",
  "ticketSummary": "concise issue summary in English",
  "impactedService": "impacted service as named in the case notes, or \"\" if the notes don't name one",
  "issueSolved": "Yes or No",
  "workPerformed": "concise work summary in English",
  "documentation": "docs/playbooks list"
}`;
}
