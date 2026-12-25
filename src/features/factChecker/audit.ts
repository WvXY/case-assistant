import type { ClaimLookupResult, FactCheckResult, FactCheckSentenceItem } from '@/src/lib/gemini';
import type { CitationOutputFormat, FactCheckStats, StatusFilter, UniqueDoc } from './types';

/** An incomplete audit can't be shown or scored reliably. The draft is stored separately. */
export function parseSavedAudit(value: unknown): FactCheckResult | null {
  const result = value as FactCheckResult | null;
  if (!Array.isArray(result?.sentences) || !result.sentences.length ||
      typeof result.summary !== 'string' || typeof result.citedEmail !== 'string' ||
      typeof result.detectedLanguage !== 'string' || !Number.isFinite(result.overallScore)) return null;
  const valid = result.sentences.every(s =>
    Number.isFinite(s?.id) && typeof s.originalSentence === 'string' && typeof s.isMeaningful === 'boolean' &&
    ['VERIFIED', 'NEEDS_NUANCE', 'INACCURATE', 'UNVERIFIED', 'CONVERSATIONAL'].includes(s.status) &&
    Number.isFinite(s.confidence) && typeof s.explanation === 'string' && typeof s.suggestedRevision === 'string' &&
    Array.isArray(s.citationNumbers) && Array.isArray(s.officialDocs) && s.officialDocs.every(doc =>
      Number.isFinite(doc?.refIndex) && typeof doc.title === 'string' && typeof doc.url === 'string' &&
      typeof doc.domain === 'string' && typeof doc.snippet === 'string'));
  return valid ? result : null;
}

const isConversational = (s: FactCheckSentenceItem) => !s.isMeaningful || s.status === 'CONVERSATIONAL';

export function auditStats(result: FactCheckResult | null): FactCheckStats {
  const sentences = result?.sentences || [];
  const meaningfulItems = sentences.filter((s) => !isConversational(s));
  return {
    total: sentences.length,
    meaningful: meaningfulItems.length,
    backedByDoc: meaningfulItems.filter((s) => s.officialDocs && s.officialDocs.length > 0).length,
    verified: sentences.filter((s) => s.status === 'VERIFIED').length,
    needsNuance: sentences.filter((s) => s.status === 'NEEDS_NUANCE').length,
    inaccurate: sentences.filter((s) => s.status === 'INACCURATE').length,
    unverified: meaningfulItems.filter((s) => s.status === 'UNVERIFIED').length,
    conversational: sentences.filter(isConversational).length
  };
}

export function filterSentences(result: FactCheckResult | null, filter: StatusFilter): FactCheckSentenceItem[] {
  return (result?.sentences || []).filter((s) => {
    if (filter === 'MEANINGFUL') return !isConversational(s);
    if (filter === 'VERIFIED') return s.status === 'VERIFIED';
    if (filter === 'ATTENTION') return s.status === 'NEEDS_NUANCE' || s.status === 'INACCURATE' || s.status === 'UNVERIFIED';
    return true;
  });
}

/** Every cited doc once (by URL, else title), numbered in order of first use, with the sentences citing it. */
export function uniqueDocs(result: FactCheckResult | null): UniqueDoc[] {
  const seen = new Map<string, UniqueDoc>();
  let counter = 1;
  for (const s of result?.sentences || []) {
    for (const doc of s.officialDocs || []) {
      const key = doc.url || doc.title;
      if (!key) continue;
      const existing = seen.get(key);
      if (!existing) {
        seen.set(key, { refIndex: counter++, title: doc.title, url: doc.url, domain: doc.domain, snippet: doc.snippet, sentenceIds: [s.id] });
      } else if (!existing.sentenceIds.includes(s.id)) {
        existing.sentenceIds.push(s.id);
      }
    }
  }
  return Array.from(seen.values());
}

/** The audited text in the chosen citation format. */
export function formatAuditOutput(
  result: FactCheckResult | null,
  citationFormat: CitationOutputFormat,
  inputText: string,
  stats: FactCheckStats
): string {
  if (!result) return '';
  if (citationFormat === 'FOOTNOTES') {
    return result.citedEmail || inputText;
  }
  if (citationFormat === 'CLEAN_VERIFIED') {
    return result.sentences
      .map((s) => (s.isMeaningful && s.suggestedRevision ? s.suggestedRevision : s.originalSentence))
      .join('\n\n');
  }
  if (citationFormat === 'INLINE_URLS') {
    return result.sentences
      .map((s) => {
        const textToUse = s.isMeaningful && s.suggestedRevision ? s.suggestedRevision : s.originalSentence;
        if (!s.isMeaningful || !s.officialDocs || s.officialDocs.length === 0) {
          return textToUse;
        }
        const inlineLinks = s.officialDocs
          .map((d) => `[Official Doc - ${d.title}: ${d.url}]`)
          .join(' ');
        return `${textToUse} ${inlineLinks}`;
      })
      .join('\n\n');
  }
  // PROOF_SHEET format for internal case notes / QA review
  const header = `=== SENTENCE-BY-SENTENCE OFFICIAL DOCUMENTATION AUDIT ===\nOverall Accuracy Score: ${result.overallScore}% | Meaningful Claims Backed: ${stats.backedByDoc}/${stats.meaningful}\nSummary: ${result.summary}\n`;
  const body = result.sentences
    .map((s) => {
      if (!s.isMeaningful || s.status === 'CONVERSATIONAL') {
        return `[S${s.id} - CONVERSATIONAL] "${s.originalSentence}"`;
      }
      const docLines =
        s.officialDocs && s.officialDocs.length > 0
          ? s.officialDocs
              .map((d, i) => `   • Official Doc [${i + 1}]: ${d.title}\n     URL: ${d.url}${d.snippet ? `\n     Proof: "${d.snippet}"` : ''}`)
              .join('\n')
          : '   • Official Doc: None attached';
      const revLine =
        s.suggestedRevision && s.suggestedRevision !== s.originalSentence
          ? `\n   • Verified Revision: "${s.suggestedRevision}"`
          : '';
      return `[S${s.id} - ${s.status} (${s.confidence}%)] "${s.originalSentence}"\n   • Finding: ${s.explanation}${revLine}\n${docLines}`;
    })
    .join('\n\n');
  return `${header}\n${body}`;
}

/** Applies a deep single-claim lookup to one sentence, adding any new docs. A lookup that found nothing changes nothing. */
export function mergeClaimLookup(s: FactCheckSentenceItem, lookup: ClaimLookupResult): FactCheckSentenceItem {
  if (lookup.status === 'UNVERIFIED') return s;
  const existingUrls = new Set(s.officialDocs.map((d) => d.url));
  const mergedDocs = [...s.officialDocs];
  for (const newDoc of lookup.officialDocs) {
    if (!existingUrls.has(newDoc.url)) mergedDocs.push({ ...newDoc, refIndex: mergedDocs.length + 1 });
  }
  return {
    ...s,
    status: lookup.status,
    confidence: lookup.confidence,
    explanation: lookup.explanation || s.explanation,
    suggestedRevision: lookup.docBackedSentence || s.suggestedRevision,
    officialDocs: mergedDocs
  };
}
