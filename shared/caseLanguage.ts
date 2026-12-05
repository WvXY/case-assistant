export const CASE_LANGUAGES = ['EN', 'JP', 'TC', 'SC', 'KR'] as const;
export type CaseLanguage = typeof CASE_LANGUAGES[number];

/**
 * Guesses a support case's language from its notes, preferring the customer's own messages
 * when the notes mix languages (e.g. English engineer notes with a Japanese customer email).
 */
export function detectInboundCaseLanguage(rawNotes: string): CaseLanguage {
  if (!rawNotes) return 'EN';

  // Extract customer inbound/reply segments if labeled, otherwise inspect full text
  const customerSegments: string[] = [];
  const inboundRegex = /(?:Initial Inbound|Customer Reply|Customer Message|Client Email|From Customer|Customer says|Inbound)[^\n]*:\s*([\s\S]*?)(?=\n\s*(?:\[Official|\[Internal|===|---|\n\n\[|$))/gi;
  let match: RegExpExecArray | null;
  while ((match = inboundRegex.exec(rawNotes)) !== null) {
    if (match[1]?.trim()) {
      customerSegments.push(match[1].trim());
    }
  }

  const targetText = customerSegments.length > 0 ? customerSegments.join('\n') : rawNotes;

  // Count character scripts
  const jpKanaCount = (targetText.match(/[\u3040-\u309F\u30A0-\u30FF]/g) || []).length;
  const krHangulCount = (targetText.match(/[\uAC00-\uD7AF\u1100-\u11FF]/g) || []).length;
  const cjkCount = (targetText.match(/[\u4E00-\u9FFF]/g) || []).length;

  if (jpKanaCount > 2) return 'JP';
  if (krHangulCount > 2) return 'KR';
  if (cjkCount > 3) {
    // Distinguish Traditional vs Simplified Chinese via common characters
    const tcChars = /[體國為與發開關連網路伺服器專案記憶體預設連結檔案資訊軟體支援案件請謝謝問題確認]/g;
    const scChars = /[体国为与发开关连网络服务器项目内存默认链接文件信息软件工单请谢谢问题确认]/g;
    const tcMatches = (targetText.match(tcChars) || []).length;
    const scMatches = (targetText.match(scChars) || []).length;
    return scMatches > tcMatches ? 'SC' : 'TC';
  }
  return 'EN';
}
