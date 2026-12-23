import { QUICK_VARIANTS_CONFIG, type QuickVariantId } from '@/shared/quickReplyVariants';
import type { QuickGenerationHistoryItem, Replies, Reply, ReplyInputs } from './types';

export interface ReplySession {
  inputs?: ReplyInputs;
  selected: QuickVariantId;
  pinned: boolean;
  replies: Replies;
}

export function createSession(selected: QuickVariantId, item?: QuickGenerationHistoryItem): ReplySession {
  const restore = (id: QuickVariantId): Reply => {
    const text = item?.variantTexts[id] ?? '';
    return { text, status: text ? 'done' : 'idle' };
  };
  return {
    inputs: item,
    selected,
    pinned: !!item,
    replies: { CONCISE: restore('CONCISE'), DEFAULT: restore('DEFAULT'), EXTENDED: restore('EXTENDED') },
  };
}

/** Do not combine a retry written from new notes with older siblings. */
export function matchesInputs(source: ReplyInputs | undefined, current: ReplyInputs): boolean {
  return !!source && source.quickNotes === current.quickNotes && source.previousEmail === current.previousEmail &&
    source.language === current.language && (source.directness ?? 50) === current.directness && (source.empathy ?? 50) === current.empathy;
}

/** Reveal the first usable preview, but don't jump away from a tab the user picked. */
export function updateReply(session: ReplySession, id: QuickVariantId, reply: Reply): ReplySession {
  const replies = { ...session.replies, [id]: reply };
  let selected = session.selected;
  if (!session.pinned && !replies[selected].text.trim()) {
    selected = QUICK_VARIANTS_CONFIG.find((v) => replies[v.id].text.trim())?.id ?? selected;
  }
  return { ...session, replies, selected };
}
