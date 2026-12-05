import { teamName } from "../config/branding";

export const languageInstructions = (): Record<string, string> => ({
  AUTO: "Detect and match the client email's language (EN, TC, SC, JP, KR). Apply strict localized APAC regional vocabulary (e.g. Taiwan/HK terminology for TC, proper Keigo for JP, mainland IT terms for SC).",
  TC: `Write strictly in Traditional Chinese (繁體中文) tailored for clients in Taiwan and Hong Kong.
- MANDATORY LOCAL VOCABULARY: 伺服器 (Server), 網路 (Network), 專案/專案 ID (Project), 記憶體 (Memory), 儲存空間/磁碟 (Storage/Disk), 預設 (Default), 連結 (Link), 檔案 (File), 資訊 (Information), 軟體 (Software), 封包/訊息 (Packet/Message), 支援案件/工單 (Support Case).
- STRICTLY PROHIBIT Mainland Chinese terms (DO NOT use 服務器, 網絡, 項目, 內存, 存儲, 默認, 鏈接, 文件, 信息, 軟件, 報文).
- TONE: Professional, warm, and courteous. Greet with "[客戶姓名] 您好：" or "您好：". Sign off with "祝 順心，".`,
  SC: `Write strictly in Simplified Chinese (简体中文) tailored for enterprise clients in Mainland China.
- LOCAL VOCABULARY: 服务器 (Server), 网络 (Network), 项目/项目 ID (Project), 内存 (Memory), 磁盘/存储 (Storage), 默认 (Default), 链接 (Link), 文件 (File), 信息 (Information), 工单 (Case).
- TONE: Professional, crisp, and respectful. Use respectful "您". Greet with "[客户姓名] 您好，" or "您好，". Sign off with "祝好，".`,
  JP: `Write strictly in Japanese (日本語) tailored for corporate enterprise clients in Japan.
- BUSINESS KEIGO: Masterful use of Keigo (Sonkeigo & Kenjougo).
- GREETING: Address customer respectfully as "[Customer Name] 様" (or "ご担当者様" if unknown), followed by "いつも大変お世話になっております。${teamName()} の [Engineer Name] でございます。".
- COURTEOUS PHRASING: "恐れ入りますが、〜をご確認いただけますでしょうか", "〜をご教示いただけますと幸いです", "弊社側にて調査を進めておりますところ、〜".
- STANDARD TERMINOLOGY: アカウント ID, サーバー/インスタンス, クラスタ, ユーザー, ロール, 権限, ファイアウォール ルール, ネットワーク.
- SIGN-OFF: "以上、ご確認のほどよろしくお願い申し上げます。"`,
  EN: `Write strictly in professional APAC-ready enterprise English.
- Clear, unambiguous, and respectful global communication without colloquial Western slang.
- Timezones must be explicit (e.g., JST, CST/HKT/SGT, UTC+8, UTC+9).
- Clean professional greeting ("Hello Alex," or "Hello,") and sign-off ("Best regards,").`,
  KR: `Write strictly in Korean (한국어) tailored for clients in South Korea.
- Natural business Korean (하십시오체 / 해요체).
- GREETING: "[Customer Name] 고객님, 안녕하세요." (or "고객님, 안녕하세요.").
- SIGN-OFF: "감사합니다."`
});

/**
 * Returns the first real personal name among the candidates. The team name doesn't count:
 * clients fall back to it when no signature name is set, and using it as a person's
 * name produces "Customer Support / Customer Support" signatures.
 */
export function personalName(...candidates: Array<string | undefined>): string {
  for (const c of candidates) {
    const v = c?.trim();
    if (v && v.toLowerCase() !== teamName().toLowerCase()) return v;
  }
  return '';
}

/** Signature lines: "<name>\n<team>" with a personal name, otherwise just "<team>" once. */
export function signatureLines(name: string): string {
  return name ? `${name}\n${teamName()}` : teamName();
}

export function buildLanguageNameDirective(
  language: string,
  fallbackUserName: string = '',
  userNamesByLanguage?: Record<string, string>
): string {
  const names = userNamesByLanguage || {};
  const nameEN = personalName(names.EN, fallbackUserName);
  const nameTC = personalName(names.TC, nameEN);
  const nameSC = personalName(names.SC, nameEN);
  const nameJP = personalName(names.JP, nameEN);
  const nameKR = personalName(names.KR, nameEN);

  const intro = {
    EN: nameEN ? `I am ${nameEN} from ${teamName()}` : `This is ${teamName()}`,
    TC: nameTC ? `我是 ${teamName()} 的 ${nameTC}` : `這裡是 ${teamName()}`,
    SC: nameSC ? `我是 ${teamName()} 的 ${nameSC}` : `这里是 ${teamName()}`,
    JP: nameJP ? `${teamName()} の ${nameJP} でございます` : `${teamName()} でございます`,
    KR: nameKR ? `${teamName()} 엔지니어 ${nameKR}입니다` : `${teamName()}입니다`,
  };
  const sign = {
    EN: `Best regards,\n${signatureLines(nameEN)}`,
    TC: `祝 順心，\n${signatureLines(nameTC)}`,
    SC: `祝好，\n${signatureLines(nameSC)}`,
    JP: `以上、よろしくお願い申し上げます。\n${signatureLines(nameJP)}`,
    KR: `감사합니다.\n${signatureLines(nameKR)}`,
  };
  const noNameRule = `If no engineer name is given, write as the team: do not invent a personal name, and write "${teamName()}" only once in the signature.`;

  const LABELS: Record<string, string> = {
    EN: 'ENGLISH (EN)',
    TC: 'TRADITIONAL CHINESE (TC - TAIWAN / HK)',
    SC: 'SIMPLIFIED CHINESE (SC - MAINLAND CHINA)',
    JP: 'JAPANESE (JP - JAPAN)',
    KR: 'KOREAN (KR - KOREA)',
  };
  const key = language as keyof typeof intro;
  if (LABELS[language]) {
    return `GREETING & SIGNATURE FOR ${LABELS[language]}:
Introduce yourself as: "${intro[key]}"
End with this exact sign-off:
${sign[key]}
${noNameRule}`;
  }

  return `GREETING & SIGNATURE FOR THE DETECTED LANGUAGE:
- Traditional Chinese (TC): introduce as "${intro.TC}", sign off with "${sign.TC}"
- Simplified Chinese (SC): introduce as "${intro.SC}", sign off with "${sign.SC}"
- Japanese (JP): introduce as "${intro.JP}", sign off with "${sign.JP}"
- Korean (KR): introduce as "${intro.KR}", sign off with "${sign.KR}"
- English (EN) or other: introduce as "${intro.EN}", sign off with "${sign.EN}"
${noNameRule}`;
}
