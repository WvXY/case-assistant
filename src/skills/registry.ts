import { lazy } from 'react';
import { caseUnderstanderSkill } from '@/src/features/caseUnderstander/skill';
import { chatSupportSkill } from '@/src/features/chat/skill';
import { closingCaseSkill } from '@/src/features/closingCase/skill';
import { draftRewriterSkill } from '@/src/features/draftRewriter/skill';
import { escalationSkill } from '@/src/features/escalation/skill';
import { factCheckerSkill } from '@/src/features/factChecker/skill';
import { quickReplySkill } from '@/src/features/quickEmail/skill';
import { templatesSkill } from '@/src/features/templates/skill';
import { timeConverterSkill } from '@/src/features/timeConverter/skill';
import type { DialogSkill, WorkspaceSkill } from './types';

// Display order is independent of the stable Alt shortcuts and saved IDs.
const workspace = [
  caseUnderstanderSkill, factCheckerSkill,
  quickReplySkill, draftRewriterSkill, chatSupportSkill, closingCaseSkill,
  escalationSkill, templatesSkill,
] as const satisfies readonly WorkspaceSkill[];
const dialogs = [timeConverterSkill] as const satisfies readonly DialogSkill[];

export type ToolId = (typeof workspace)[number]['id'];
export type DialogSkillId = (typeof dialogs)[number]['id'];
export type ActiveModuleType = ToolId | 'settings';
export const DEFAULT_SKILL_ID = caseUnderstanderSkill.id;

// Create lazy components once, not on each render. Importing the registry loads no tool UI.
export const WORKSPACE_SKILLS = workspace.map((skill: WorkspaceSkill & { id: ToolId }) => {
  const { newSession } = skill;
  return {
    ...skill,
    View: lazy(skill.load),
    newSession: newSession && {
      label: newSession.label,
      run: () => window.dispatchEvent(new Event(newSession.event)),
    },
  };
});
export const DIALOG_SKILLS = dialogs.map(skill => ({ ...skill, View: lazy(skill.load) }));

// Only explicitly shared drafts and notes can be imported. Never read them until selected.
export const DRAFT_SOURCES = WORKSPACE_SKILLS.flatMap(({ label, draftSource }) =>
  draftSource ? [{ label, ...draftSource }] : []
);
export type DraftSource = (typeof DRAFT_SOURCES)[number];
export const NOTE_SOURCES = [
  ...quickReplySkill.noteSources,
  ...escalationSkill.noteSources,
  ...closingCaseSkill.noteSources,
];

/** Settings belongs to the shell. Unknown or stale selections open the default workspace. */
export function resolveWorkspace(raw: string | null) {
  if (raw === 'settings') return undefined;
  return WORKSPACE_SKILLS.find(skill => skill.id === raw || (raw !== null && skill.legacyIds?.includes(raw)))
    ?? WORKSPACE_SKILLS.find(skill => skill.id === DEFAULT_SKILL_ID)!;
}
