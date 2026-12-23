import { draftRewriterSkill } from '@/src/features/draftRewriter/skill';
import { factCheckerSkill } from '@/src/features/factChecker/skill';
import { quickReplySkill } from '@/src/features/quickEmail/skill';
import type { ToolId } from './registry';
import type { Transfers } from './types';

type StorageChanges = Record<string, string | null>;

/** The destination prepares its own inputs. Mount it only after storage accepts the handoff. */
export function createTransfers(
  navigate: (id: ToolId) => void,
  showError: (message: string) => void,
  storage?: Pick<Storage, 'setItem' | 'removeItem'>,
): Transfers {
  function bind<Args extends unknown[]>(skill: {
    id: ToolId;
    prepareTransfer: (...args: Args) => StorageChanges | string;
  }) {
    return (...args: Args) => {
      const changes = skill.prepareTransfer(...args);
      if (typeof changes === 'string') {
        showError(changes);
        return;
      }
      try {
        const store = storage ?? localStorage;
        for (const [key, value] of Object.entries(changes)) {
          if (value === null) store.removeItem(key);
          else store.setItem(key, value);
        }
      } catch {
        showError('Could not transfer text. Check your browser storage or copy the text manually.');
        return;
      }
      navigate(skill.id);
    };
  }

  return {
    onTransferToQuickReply: bind(quickReplySkill),
    onTransferToDraftRewriter: bind(draftRewriterSkill),
    onTransferToFactChecker: bind(factCheckerSkill),
  };
}
