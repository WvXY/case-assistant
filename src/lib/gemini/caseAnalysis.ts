import { parseCaseAnalysis, type CaseAnalysisRequest } from '@/shared/caseAnalysis';
import { postJson } from './http';

export async function understandCaseNotesApi(params: CaseAnalysisRequest, signal?: AbortSignal) {
  const response = await postJson<unknown>('/understand-case', params, 'Could not analyze the case.', signal);
  const analysis = parseCaseAnalysis(response, params.rawCaseNotes);
  if (!analysis) throw new Error('The analysis did not match the case notes. Please retry.');
  return analysis;
}
