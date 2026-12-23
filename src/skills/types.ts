import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { ThemeColor, UserSettings } from '@/src/types';

export interface SkillContext {
  userSettings: UserSettings;
  selectedModel: string;
}

export interface Transfers {
  onTransferToQuickReply: (email: string, notes: string) => void;
  onTransferToDraftRewriter: (text: string) => void;
  onTransferToFactChecker: (text: string, autoRun?: boolean) => void;
}

export type WorkspaceProps = SkillContext & Transfers;
export interface DialogProps extends SkillContext {
  isOpen: boolean;
  onClose: () => void;
  initialText: string;
}

interface Skill<Props> {
  id: string;
  label: string;
  Icon: LucideIcon;
  keywords: string;
  load: () => Promise<{ default: ComponentType<Props> }>;
}

export interface WorkspaceSkill extends Skill<WorkspaceProps> {
  group: string;
  key: number;
  defaultColor: ThemeColor;
  legacyIds?: readonly string[];
  newSession?: { label: string; event: string };
  draftSource?: { value: string; read: (storage?: Pick<Storage, 'getItem'>) => string };
}

export type DialogSkill = Skill<DialogProps>;
