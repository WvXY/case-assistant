import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

/**
 * Copies text to the clipboard, shows a toast, and remembers which item was just copied
 * (for a checkmark) until `resetMs` passes.
 */
export function useCopyFeedback<K = true>(resetMs = 2000) {
  const [copied, setCopied] = useState<K | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(
    async (text: string, message: string, key: K = true as K) => {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        toast.error('Could not copy. Check clipboard permissions or select and copy the text manually.');
        return;
      }
      toast.success(message);
      setCopied(() => key);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(null), resetMs);
    },
    [resetMs]
  );

  return { copied, copy };
}
