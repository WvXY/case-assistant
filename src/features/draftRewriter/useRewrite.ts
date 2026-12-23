import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { rewriteDraftStream, type RewriteDraftParams } from '@/src/lib/gemini/draftRewrite';
import type { DraftReview } from '@/src/lib/gemini/http';

/** A parallel rewrite can stream while the draft is still editable. Never show output for an old draft. */
export function useRewrite(draftText: string, model: string) {
  const generation = useRef(0);
  const [text, setText] = useState('');
  const [review, setReview] = useState<DraftReview | null>(null);
  const [running, setRunning] = useState(false);
  const [show, setShow] = useState(false);

  const reset = useCallback(() => {
    generation.current++;
    setText('');
    setReview(null);
    setRunning(false);
    setShow(false);
  }, []);

  useLayoutEffect(() => {
    reset();
    return () => { generation.current++; };
  }, [draftText, model, reset]);

  async function start(options: Omit<RewriteDraftParams, 'draftText' | 'model'>, background: boolean) {
    if (!draftText.trim() || running) return;
    reset();
    const id = generation.current;
    setRunning(true);
    setShow(!background);
    try {
      const final = await rewriteDraftStream(
        { ...options, draftText, model },
        (chunk) => { if (generation.current === id) setText(chunk); },
        (result) => { if (generation.current === id) setReview(result); }
      );
      if (generation.current !== id) return;
      if (!final.trim()) throw new Error('Empty rewrite');
      setText(final);
    } catch {
      if (generation.current !== id) return;
      reset();
      toast.error('Failed to rewrite draft. Please try again.');
    } finally {
      if (generation.current === id) setRunning(false);
    }
  }

  return { text, setText, review, running, show, setShow, start, reset };
}
