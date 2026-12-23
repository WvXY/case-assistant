import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MAX_CASE_NOTES, parseCaseAnalysis, type CaseAnalysis } from '@/shared/caseAnalysis';
import { CaseReport, CaseTimeline } from './CaseReport';
import { arrowEnd, CARD_HEIGHT, CARD_WIDTH, layoutGraph } from './graph';
import { sampleAnalysis as sample, sampleNotes } from './sample';
import { appendNotes, caseBrief, emptySession, sessionCodec } from './workspace';

test('the offline sample round trips through storage and renders the graph and evidence', () => {
  const session = { ...emptySession, rawCaseNotes: sampleNotes, analysis: sample };
  const restored = sessionCodec.parse(sessionCodec.serialize(session));
  assert.deepEqual(restored, session);
  const html = renderToStaticMarkup(createElement(CaseReport, { analysis: restored.analysis, timezone: 'UTC' }));
  assert.ok(html.includes(sample.title));
  assert.ok(html.includes(sample.nodes[0].evidence));
  assert.equal(html.match(/<line /g)?.length, sample.edges.length);
});

test('invalid or mismatched saved results do not override the notes', () => {
  assert.equal(sessionCodec.parse('{'), undefined);
  assert.equal(sessionCodec.parse('{"rawCaseNotes":[]}'), undefined);
  const saved = sessionCodec.parse(JSON.stringify({ rawCaseNotes: 'A new issue', analysis: sample }));
  assert.deepEqual(saved, { ...emptySession, rawCaseNotes: 'A new issue' });
  assert.equal(parseCaseAnalysis({ ...sample, nodes: [null, {}, 3] }, sampleNotes), null);
});

test('keeps only verified excerpts, unique findings, sound edges and supported follow-ups', () => {
  const [first, second, missing] = sample.nodes;
  const edge = { source: first.id, target: second.id, relation: 'May explain' };
  const step = { action: 'Check the waiting jobs.', nodeId: second.id, owner: '' };
  const result = parseCaseAnalysis({
    ...sample,
    nodes: [first, first, { ...second, status: 'Unknown', role: null }, { ...missing, evidence: 'Unavailable quote' }],
    edges: [edge, edge, { ...edge, source: missing.id }, { ...edge, source: second.id }, null],
    nextSteps: [step, { ...step, nodeId: missing.id }, { action: 'No reference' }],
    blockers: [false, ' ', 'What changed?'],
  }, sampleNotes.replace('poster jobs', 'poster\n  jobs'));
  assert.deepEqual(result.nodes, [first, { ...second, status: 'Unverified', role: 'Context' }]);
  assert.deepEqual(result.edges, [edge]);
  assert.deepEqual(result.nextSteps, [step]);
  assert.deepEqual(result.blockers, ['What changed?']);
  assert.equal(result.timeline.length, 2);
});

test('orders actual instants across offsets, preserving ambiguous times at the end', () => {
  const event = sample.timeline[0];
  const timeline = [
    { ...event, event: 'Missing offset', timestamp: '2025-04-08T09:00' },
    { ...event, event: 'Later', timestamp: '2025-04-08T08:10:00-04:00' },
    { ...event, event: 'Invalid calendar day', timestamp: '2025-02-30T09:00Z' },
    { ...event, event: 'Earlier', timestamp: '2025-04-08T09:30:00+01:00' },
    { ...event, event: 'Invented time', originalTime: 'No such time' },
  ];
  const result = parseCaseAnalysis({ ...sample, timeline }, sampleNotes);
  assert.deepEqual(result.timeline.map(item => item.event), ['Earlier', 'Later', 'Missing offset', 'Invalid calendar day', 'Invented time']);
  assert.deepEqual(result.timeline.map(item => item.timestamp), ['2025-04-08T08:30:00.000Z', '2025-04-08T12:10:00.000Z', '', '', '']);
});

test('timeline uses the configured zone, falling back to UTC without changing ambiguous times', () => {
  const timeline = [sample.timeline[0], { ...sample.timeline[1], timestamp: '', originalTime: 'Later that morning' }];
  const render = (timezone: string) => renderToStaticMarkup(createElement(CaseTimeline, { timeline, timezone, onInspect() {} }));
  const shifted = render('UTC+05:30');
  assert.match(shifted, /2025-04-08 14:30 UTC\+05:30/);
  assert.match(shifted, /Later that morning/);
  assert.match(render('unknown'), /2025-04-08 09:00 UTC/);
});

test('pulling is explicit, appends only the chosen draft, and invalidates a stale analysis', () => {
  const session = { rawCaseNotes: sampleNotes, analysis: sample, focusQuestion: 'What changed?' };
  const storage = { getItem: (key: string) => key === 'tsr_quick_notes' ? ' Extra observation ' : '' };
  assert.deepEqual(appendNotes(session, 'tsr_quick_notes', storage), {
    ...session, rawCaseNotes: `${sampleNotes}\n\nExtra observation`, analysis: null,
  });
  assert.throws(() => appendNotes(session, 'tsr_quick_prev_email', storage), /empty/);
  assert.throws(() => appendNotes(session, 'unrelated', storage), /source/);
  assert.throws(() => appendNotes(session, 'tsr_quick_notes', { getItem: () => 'x'.repeat(MAX_CASE_NOTES) }), /long/);
  const brief = caseBrief(sample);
  assert.ok(brief.includes(sample.summary) && brief.includes(sample.blockers[0]));
  assert.ok(brief.includes(sample.nextSteps[0].action));
  assert.ok(!brief.includes(sampleNotes));
});

test('flow respects dependencies and both layouts keep all cards distinct, including cycles and isolated nodes', () => {
  const flow = layoutGraph(sample.nodes, sample.edges, 'flow');
  for (const edge of sample.edges) {
    const from = flow.positions.get(edge.source);
    const to = flow.positions.get(edge.target);
    const end = arrowEnd(from, to);
    assert.ok(from.y < end.y && end.y < to.y);
  }
  for (const mode of ['flow', 'topology'] as const) {
    for (let size = 1; size <= 16; size++) {
      const nodes = Array.from({ length: size }, (_, i) => ({ ...sample.nodes[0], id: String(i) }));
      const edges: CaseAnalysis['edges'] = size > 1 ? [
        { source: '0', target: '1', relation: 'First' }, { source: '1', target: '0', relation: 'Second' },
      ] : [];
      const { positions, width, height } = layoutGraph(nodes, edges, mode);
      assert.equal(positions.size, size);
      const points = [...positions.values()];
      points.forEach(({ x, y }, i) => {
        assert.ok(x >= CARD_WIDTH / 2 && x <= width - CARD_WIDTH / 2);
        assert.ok(y >= CARD_HEIGHT / 2 && y <= height - CARD_HEIGHT / 2);
        for (const other of points.slice(0, i)) {
          assert.ok(Math.abs(x - other.x) > CARD_WIDTH || Math.abs(y - other.y) > CARD_HEIGHT);
        }
      });
    }
  }
});
