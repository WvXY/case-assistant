import { CASE_LANGUAGES, type CaseLanguage } from '@/shared/caseLanguage';
import { EMAIL_STAGES, type EmailStage, type EmailTemplate } from '@/shared/emailTemplates';

export const LANGUAGE_LABELS = { EN: 'English', JP: '日本語', TC: '繁體中文', SC: '简体中文', KR: '한국어' };
export const STAGE_LABELS = { INITIAL: 'First reply', UPDATE: 'Update', CLOSE: 'Closing' };

// One reusable reply for each stage in every supported language.
const starters: Record<CaseLanguage, Record<EmailStage, [title: string, message: string]>> = {
  EN: {
    INITIAL: ['Ask for details', 'Hello {{Customer}},\n\nThanks for reaching out about {{Topic}}. What did you expect to happen, and what did you see instead? That will help us narrow down the cause.'],
    UPDATE: ['Share progress', 'Hello {{Customer}},\n\nHere’s what we’ve learned so far:\n{{Finding}}\n\nOur next step is to {{Next step}}. Thank you for your patience.'],
    CLOSE: ['Recap a solution', 'Hello {{Customer}},\n\nI’m glad {{Solution}} worked for you. If the issue returns, please let us know what changed so we can pick up from here.'],
  },
  JP: {
    INITIAL: ['状況の確認', '{{Customer}} 様\n\n{{Topic}}についてお問い合わせいただき、ありがとうございます。原因を絞り込むため、想定されていた動作と実際の動作をお聞かせいただけますか。'],
    UPDATE: ['進捗のご報告', '{{Customer}} 様\n\nお待ちいただき、ありがとうございます。現時点で確認できた内容をご報告します。\n{{Finding}}\n\n次の作業：{{Next step}}'],
    CLOSE: ['解決策の振り返り', '{{Customer}} 様\n\n{{Solution}}で問題が解決したとのこと、安心いたしました。再発した場合は、その際の状況をお知らせください。'],
  },
  TC: {
    INITIAL: ['詢問問題詳情', '{{Customer}} 您好：\n\n感謝您來信詢問{{Topic}}。為了釐清原因，能否請您說明預期的結果，以及實際發生的情況？'],
    UPDATE: ['說明處理進度', '{{Customer}} 您好：\n\n感謝您的耐心等候。目前已確認的情況如下：\n{{Finding}}\n\n接下來的處理步驟：{{Next step}}'],
    CLOSE: ['回顧解決方式', '{{Customer}} 您好：\n\n很高興您透過{{Solution}}解決了問題。如果問題再次發生，請告訴我們當時的情況，以便進一步協助您。'],
  },
  SC: {
    INITIAL: ['询问问题详情', '{{Customer}} 您好：\n\n感谢您来信咨询{{Topic}}。为了查明原因，能否请您说明预期的结果和实际发生的情况？'],
    UPDATE: ['说明处理进度', '{{Customer}} 您好：\n\n感谢您的耐心等待。目前已确认的情况如下：\n{{Finding}}\n\n接下来的处理步骤：{{Next step}}'],
    CLOSE: ['回顾解决方法', '{{Customer}} 您好：\n\n很高兴您通过{{Solution}}解决了问题。如果问题再次出现，请告诉我们当时的情况，以便我们继续为您提供帮助。'],
  },
  KR: {
    INITIAL: ['상세 정보 요청', '{{Customer}} 님, 안녕하세요.\n\n{{Topic}} 관련 문의를 주셔서 감사합니다. 원인을 파악할 수 있도록 예상하신 결과와 실제로 나타난 결과를 알려 주시겠어요?'],
    UPDATE: ['진행 상황 안내', '{{Customer}} 님, 안녕하세요.\n\n기다려 주셔서 감사합니다. 지금까지 확인한 내용은 다음과 같습니다.\n{{Finding}}\n\n다음 단계: {{Next step}}'],
    CLOSE: ['해결 방법 정리', '{{Customer}} 님, 안녕하세요.\n\n{{Solution}} 방법으로 문제가 해결되어 다행입니다. 같은 문제가 다시 발생하면 당시 상황을 알려 주세요. 이어서 도와드리겠습니다.'],
  },
};

export const EMAIL_STARTERS: EmailTemplate[] = CASE_LANGUAGES.flatMap(language =>
  EMAIL_STAGES.map(stage => {
    const [title, message] = starters[language][stage];
    return { id: `starter-${language}-${stage}`, language, stage, title, body: `${message}\n\n{{Signature}}` };
  }),
);
