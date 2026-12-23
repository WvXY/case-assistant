import { auditRequestError, parseSkillAudit, type SkillAuditRequest } from '@/shared/draftSkills';
import { DEFAULT_MODEL } from '@/src/lib/models';
import { postJson } from './http';

export async function auditDraftSkill(params: SkillAuditRequest, signal?: AbortSignal) {
  const error = auditRequestError(params);
  if (error) throw new Error(error);
  const { name, instructions, draftText, model = DEFAULT_MODEL } = params;
  const raw = await postJson<unknown>('/skill/audit', { name, instructions, draftText, model }, 'Skill check failed.', signal);
  const report = parseSkillAudit(raw);
  if (!report) throw new Error('Incomplete skill review.');
  return report;
}
