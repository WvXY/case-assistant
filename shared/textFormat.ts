/** Plain-text cleanup for AI output, shared by the browser client and the server. */
const NOTE_MARKER = /(\+\+\+INT\+\+\+|===INTERNAL NOTE===|___Closing Note___)/;
const NOTE_SECTION = /(\n*(?:\+\+\+INT\+\+\+|===INTERNAL NOTE===|___Closing Note___)[\s\S]*)$/;
const SIGNOFF_SECTION = /(\n+(?:Best regards,|Regards,|Sincerely,|祝\s*順心[，,]|祝好[，,]|以上、[^\n]*|감사합니다\.)[\s\S]*)$/i;

interface LinkItem {
  title: string;
  url: string;
  index: number;
}

/**
 * Expands markdown links [Title](url) and HTML links <a href="url">Title</a>
 * into plain-text references, listed as:
 * [1] URL NAME (if any)
 * https://xxx
 */
export function expandLinksToPlainText(text: string): string {
  if (!text) return text;

  // Continue numbering after any existing [n] references.
  const existingRefRegex = /\[(\d+)\](?:\s+([^\n]+))?\n(https?:\/\/[^\s]+)/g;
  let maxIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = existingRefRegex.exec(text)) !== null) {
    maxIndex = Math.max(maxIndex, parseInt(match[1], 10));
  }

  const foundLinks: LinkItem[] = [];
  let nextIndex = maxIndex + 1;

  const addLink = (url: string, title: string) => {
    const cleanUrl = url.trim();
    const cleanTitle = title.trim();
    const hasName =
      !!cleanTitle && cleanTitle !== cleanUrl && !cleanTitle.startsWith('http://') && !cleanTitle.startsWith('https://');
    const index = nextIndex++;
    foundLinks.push({ title: hasName ? cleanTitle : '', url: cleanUrl, index });
    return hasName ? `${cleanTitle} [${index}]` : `[${index}]`;
  };

  let cleanedText = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, title, url) => addLink(url, title));
  cleanedText = cleanedText.replace(
    /<a\s+[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
    (_m, url, inner) => addLink(url, inner.replace(/<[^>]+>/g, ''))
  );

  if (foundLinks.length === 0) return cleanedText;

  const linksBlock = foundLinks
    .map((link) => (link.title ? `[${link.index}] ${link.title}\n${link.url}` : `[${link.index}]\n${link.url}`))
    .join('\n\n');

  // Put the links before the internal note, else before the sign-off, else at the end.
  for (const section of [NOTE_SECTION, SIGNOFF_SECTION]) {
    const m = cleanedText.match(section);
    if (m && m.index !== undefined) {
      return `${cleanedText.substring(0, m.index).trimEnd()}\n\n${linksBlock}\n${m[1]}`;
    }
  }
  return `${cleanedText.trimEnd()}\n\n${linksBlock}`;
}

/**
 * Strips Markdown styling (**, ##, *, __, backticks) from the email part of the text
 * and expands links into plain-text references. The internal-note section is left as is.
 */
export function cleanEmailMarkdown(text: string): string {
  if (!text) return text;

  const intMatch = text.match(NOTE_MARKER);
  let emailPart = text;
  let notePart = '';
  if (intMatch && intMatch.index !== undefined) {
    emailPart = text.substring(0, intMatch.index);
    notePart = text.substring(intMatch.index);
  }

  emailPart = expandLinksToPlainText(emailPart)
    .replace(/^#{1,6}\s+/gm, '') // headers
    .replace(/\*\*(.*?)\*\*/g, '$1') // bold
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*([^\*\n]+)\*/g, '$1') // italic
    .replace(/`([^`]+)`/g, '$1') // inline code
    .replace(/^```[a-zA-Z0-9_-]*\s*$/gm, '') // code fences
    .replace(/^[\*]\s+\*\*(.*?)\*\*:?/gm, '- $1:') // "* **Step 1:**" -> "- Step 1:"
    .replace(/^[\*]\s+/gm, '- ');

  return emailPart + notePart;
}
