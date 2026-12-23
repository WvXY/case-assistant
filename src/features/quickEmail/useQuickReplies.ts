import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { QUICK_VARIANTS_CONFIG, normalizeQuickVariantId, type QuickVariantId } from '@/shared/quickReplyVariants';
import { jsonCodec, usePersistentState } from '@/src/hooks/usePersistentState';
import { generateQuickEmailVariantsStream } from '@/src/lib/gemini/quickEmail';
import { STORAGE } from './skill';
import { internalNoteTemplateOf, teamNameOf } from '@/src/lib/customization';
import type { UserSettings } from '@/src/types';
import { historyOutput, MAX_HISTORY, parseQuickHistory } from './history';
import { createSession, matchesInputs, updateReply } from './session';
import type { QuickGenerationHistoryItem, Reply, ReplyInputs } from './types';

const historyCodec = jsonCodec(parseQuickHistory);

/** A batch can be replaced by New, a transfer or history restore before its streams finish. */
export function useQuickReplies(inputs: ReplyInputs, model: string, settings?: UserSettings) {
  const initialId = normalizeQuickVariantId(settings?.defaultLength);
  const [session, setSession] = useState(() => createSession(initialId));
  const [history, setHistory] = usePersistentState<QuickGenerationHistoryItem[]>(STORAGE.history, [], historyCodec);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const batch = useRef(0);
  const savePending = useRef(false);
  const historyVersion = useRef(0);
  const isGenerating = Object.values(session.replies).some((reply) => reply.status === 'running');
  const canRegenerate = matchesInputs(session.inputs, inputs) && !!inputs.quickNotes.trim();

  const reset = useCallback((item?: QuickGenerationHistoryItem) => {
    batch.current++;
    savePending.current = false;
    setSession(createSession(item?.selectedVariantId ?? initialId, item));
    setSelectedHistoryId(item?.id ?? null);
  }, [initialId]);

  useEffect(() => () => { batch.current++; }, []);

  // Save once, after all running lengths (including retries) settle. Use the live
  // selection and edits, but the input snapshot those replies were generated from.
  useEffect(() => {
    if (!savePending.current || isGenerating || !session.inputs) return;
    savePending.current = false;
    const { CONCISE, DEFAULT, EXTENDED } = session.replies;
    const output = historyOutput({ CONCISE: CONCISE.text, DEFAULT: DEFAULT.text, EXTENDED: EXTENDED.text }, session.selected);
    if (!output) return;
    const timestamp = Date.now();
    const id = selectedHistoryId ?? String(timestamp);
    const item = { ...session.inputs, ...output, timestamp, id };
    setHistory((prev) => [item, ...prev.filter((entry) => entry.id !== id)].slice(0, MAX_HISTORY));
    setSelectedHistoryId(id);
  }, [session, isGenerating, selectedHistoryId, setHistory]);

  const clearHistory = () => {
    // Streams can still finish on screen, but must not repopulate cleared storage.
    historyVersion.current++;
    savePending.current = false;
    setHistory([]);
    setSelectedHistoryId(null);
    toast.info('Cleared generation history.');
  };

  const generate = async (target?: QuickVariantId) => {
    if (!inputs.quickNotes.trim()) {
      toast.info('Add your notes first');
      return;
    }
    if (target ? !canRegenerate || session.replies[target].status === 'running' : isGenerating) return;
    if (!target) reset();
    const run = batch.current;
    const version = historyVersion.current;
    const previous = target && session.replies[target];
    setSession((current) => {
      const replies = { ...current.replies };
      for (const { id } of QUICK_VARIANTS_CONFIG) {
        if (!target || target === id) replies[id] = { status: 'running', text: '' };
      }
      return { ...current, inputs, replies, pinned: current.pinned || target === current.selected };
    });

    const apply = (id: QuickVariantId, reply: Reply) => {
      if (batch.current !== run) return;
      setSession((current) => updateReply(current, id, reply));
    };
    const pending = new Set(QUICK_VARIANTS_CONFIG.map(({ id }) => id).filter((id) => !target || target === id));
    const fail = (id: QuickVariantId, error: string) => {
      pending.delete(id);
      apply(id, { text: '', ...previous, status: 'error', error });
    };
    const { language } = inputs;
    try {
      await generateQuickEmailVariantsStream({
        ...inputs,
        variantId: target,
        model,
        userName: (language !== 'AUTO' && settings?.names?.[language]?.trim()) || settings?.names?.EN?.trim() || teamNameOf(settings),
        userNamesByLanguage: settings?.names,
        internalNoteTemplate: internalNoteTemplateOf(settings),
        onVariantChunk: (id, text) => apply(id, { status: 'running', text }),
        onVariantComplete: ({ id, fullText, review, durationMs }) => {
          if (batch.current !== run) return;
          pending.delete(id);
          if (historyVersion.current === version) savePending.current = true;
          apply(id, { status: 'done', text: fullText, review, durationMs });
        },
        onVariantError: fail,
      });
    } catch {
      if (batch.current !== run) return;
      // Preflight failures can happen before any per-stream callbacks.
      for (const id of pending) fail(id, 'Unable to start this reply. Check your settings.');
    }
  };

  const select = (selected: QuickVariantId) => setSession((current) => ({ ...current, selected, pinned: true }));
  const edit = (text: string) => {
    const { selected, replies } = session;
    const before = replies[selected];
    // A delayed writing fix must not overwrite a restored or regenerated draft.
    setSession((current) => {
      if (current.replies[selected] !== before || before.status === 'running') return current;
      return updateReply({ ...current, pinned: true }, selected, { ...before, text });
    });
  };

  return { session, isGenerating, canRegenerate, generate, select, edit, history, selectedHistoryId, clearHistory, reset };
}
