import type { CaseAnalysis } from '@/shared/caseAnalysis';

export const sampleNotes = `Workshop notes • 8 April 2025 • all times UTC
09:00 — The print queue was paused while paper was replaced.
09:10 — New poster jobs are waiting in the queue. The workshop cannot hand out posters.
09:15 — The operator resumed the queue. A test page printed.
09:20 — The operator still needs to check whether the waiting posters printed.`;

export const sampleAnalysis: CaseAnalysis = {
  title: 'Workshop posters waiting to print',
  summary: 'A test page printed after the operator resumed the paused queue. Delivery of the original posters is still unconfirmed.',
  impact: 'Workshop participants are waiting for their posters.',
  stage: 'Verifying recovery',
  nodes: [
    { id: 'pause', label: 'Queue paused', role: 'Cause', status: 'Suspected',
      detail: 'The pause may explain the backlog. The notes do not rule out another issue.',
      evidence: 'The print queue was paused while paper was replaced.' },
    { id: 'waiting', label: 'Jobs waiting', role: 'Symptom', status: 'Observed',
      detail: 'New print jobs entered the queue but did not finish.', evidence: 'New poster jobs are waiting in the queue.' },
    { id: 'workshop', label: 'Handout delayed', role: 'Impact', status: 'Blocked',
      detail: 'Participants cannot collect the printed posters yet.', evidence: 'The workshop cannot hand out posters.' },
    { id: 'test', label: 'Test page printed', role: 'Resolution', status: 'Observed',
      detail: 'A new page printed successfully. This verifies printing, not the older jobs.',
      evidence: 'The operator resumed the queue. A test page printed.' },
    { id: 'check', label: 'Posters unconfirmed', role: 'Investigation', status: 'Unverified',
      detail: 'The original jobs still need to be checked.', evidence: 'The operator still needs to check whether the waiting posters printed.' },
  ],
  edges: [
    { source: 'pause', target: 'waiting', relation: 'May have delayed' },
    { source: 'waiting', target: 'workshop', relation: 'Prevented handout' },
    { source: 'waiting', target: 'test', relation: 'Prompted a test' },
    { source: 'test', target: 'check', relation: 'Leaves open' },
  ],
  timeline: [
    { originalTime: '09:00', timestamp: '2025-04-08T09:00:00.000Z', event: 'Queue paused for a paper change.', nodeId: 'pause' },
    { originalTime: '09:10', timestamp: '2025-04-08T09:10:00.000Z', event: 'Posters reported waiting.', nodeId: 'waiting' },
    { originalTime: '09:15', timestamp: '2025-04-08T09:15:00.000Z', event: 'Operator resumed printing and tested a page.', nodeId: 'test' },
    { originalTime: '09:20', timestamp: '2025-04-08T09:20:00.000Z', event: 'Confirmation still pending.', nodeId: 'check' },
  ],
  blockers: ['Did the original posters print after the queue resumed?'],
  nextSteps: [
    { owner: 'Operator', action: 'Compare the completed print jobs with the posters waiting at 09:10 UTC.', nodeId: 'check' },
    { owner: 'Operator', action: 'Confirm which posters are available for workshop participants to collect.', nodeId: 'workshop' },
  ],
};
