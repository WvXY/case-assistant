/**
 * Fast client-side sentence splitter and classifier, run as the user types:
 * greetings and sign-offs vs. technical claims, claims with hard numbers or limits,
 * and sentences that already carry a citation.
 */
export interface LocalPreScanItem {
  index: number;
  text: string;
  isConversational: boolean;
  hasHighRiskNumbersOrLimits: boolean;
  hasExistingCitation: boolean;
}

/**
 * Fast client-side pre-flight sentence splitter & classifier
 * Identifies conversational greetings/sign-offs vs meaningful technical claims,
 * highlights sentences with hard numbers/quotas/errors, and checks for existing citations.
 */
export function analyzeSentencesLocally(rawText: string): LocalPreScanItem[] {
  if (!rawText || !rawText.trim()) return [];

  const lines = rawText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rawSentences: string[] = [];
  for (const line of lines) {
    // Split paragraph into sentences while preserving URLs and version numbers like 8.0
    const parts = line
      .split(/(?<=[.!?。！？])\s+(?=[A-Z0-9"“「『\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF])/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      rawSentences.push(...parts);
    } else {
      rawSentences.push(line);
    }
  }

  const greetingRegex = /^(?:hi|hello|dear|good\s+(?:morning|afternoon|evening)|thank\s+you\s+for\s+(?:contacting|reaching|your)|thanks\s+for\s+reaching|best\s+regards|kind\s+regards|sincerely|warm\s+regards|regards|hope\s+this\s+helps|please\s+let\s+us\s+know\s+if\s+you\s+have\s+any\s+questions|お世話になっております|よろしくお願いいたします|ご連絡ありがとうございます|你好|您好|感謝您的聯繫|감사합니다)/i;
  const highRiskRegex = /\b(?:\d+\s*(?:seconds?|sec|ms|minutes?|min|hours?|hr|days?|gb|mb|tb|kb|vcpu|%|percent|requests?|connections?|qps|rps)|50[0234]|40[01349]|429|timeout|quota|limit|sla|default|maximum|minimum|prestop|keepalive|max_connections|cidr|mtu)\b/i;
  const citationRegex = /(?:\[\d+\]|https?:\/\/[^\s]+)/i;

  return rawSentences.map((s, idx) => {
    const isShortSignOff = s.length < 45 && /regards|sincerely|support|team|thank|thanks|よろしく|ありがとう/i.test(s);
    const isConversational = greetingRegex.test(s) || isShortSignOff;
    const hasHighRiskNumbersOrLimits = !isConversational && highRiskRegex.test(s);
    const hasExistingCitation = citationRegex.test(s);

    return {
      index: idx + 1,
      text: s,
      isConversational,
      hasHighRiskNumbersOrLimits,
      hasExistingCitation
    };
  });
}

export interface PreScanSummary {
  items: LocalPreScanItem[];
  total: number;
  meaningfulCount: number;
  conversationalCount: number;
  highRiskCount: number;
  uncitedCount: number;
}

export function summarizePreScan(text: string): PreScanSummary {
  const items = analyzeSentencesLocally(text);
  const meaningful = items.filter((i) => !i.isConversational);
  return {
    items,
    total: items.length,
    meaningfulCount: meaningful.length,
    conversationalCount: items.length - meaningful.length,
    highRiskCount: meaningful.filter((i) => i.hasHighRiskNumbersOrLimits).length,
    uncitedCount: meaningful.filter((i) => !i.hasExistingCitation).length
  };
}
