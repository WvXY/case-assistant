import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { CaseAnalysis } from '@/shared/caseAnalysis';
import { Segmented } from '@/src/components/ui/segmented';
import { getTimeZone, zonedTime } from '@/shared/timeConverter';
import { CaseGraph } from './CaseGraph';
import type { GraphMode } from './graph';

type View = GraphMode | 'timeline' | 'steps';

export function CaseReport({ analysis, timezone }: { analysis: CaseAnalysis; timezone: string }) {
  const { nodes, timeline, blockers, nextSteps } = analysis;
  const [view, setView] = useState<View>('flow');
  const [selectedId, setSelectedId] = useState(() => (nodes.find(node => node.role === 'Cause') ?? nodes[0]).id);
  const selected = nodes.find(node => node.id === selectedId) ?? nodes[0];

  function inspect(id: string) {
    setSelectedId(id);
    setView('flow');
  }

  return (
    <div className="min-w-0 space-y-4 p-4 text-sm [overflow-wrap:anywhere] in-data-[layout-mode=compact]:space-y-3 in-data-[layout-mode=compact]:p-3 lg:overflow-y-auto">
      <div className="space-y-2">
        <h3 className="text-base font-semibold tracking-tight">{analysis.title}</h3>
        <p className="leading-relaxed">{analysis.summary}</p>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          {analysis.stage && <p><span className="font-medium text-foreground">Stage:</span> {analysis.stage}</p>}
          {analysis.impact && <p><span className="font-medium text-foreground">Impact:</span> {analysis.impact}</p>}
        </div>
      </div>
      <Segmented<View> aria-label="Analysis view" className="w-fit flex-wrap" value={view} onChange={setView} options={[
        { value: 'flow', label: 'Cause & effect' },
        { value: 'topology', label: 'Topology' },
        { value: 'timeline', label: 'Timeline' },
        { value: 'steps', label: `Next steps (${nextSteps.length})` },
      ]} />
      {(view === 'flow' || view === 'topology') && (
        <CaseGraph analysis={analysis} mode={view} selected={selected} onSelect={setSelectedId} />
      )}
      {view === 'timeline' && <CaseTimeline timeline={timeline} timezone={timezone} onInspect={inspect} />}
      {view === 'steps' && <div className="space-y-3">
        {blockers.length > 0 && (
          <div className="space-y-1 rounded-lg bg-muted p-3">
            <h3 className="font-medium">Open questions and blockers</h3>
            <ul className="list-disc space-y-1 pl-5">{blockers.map((item, i) => <li key={i}>{item}</li>)}</ul>
          </div>
        )}
        {!nextSteps.length && <p className="text-muted-foreground">No next steps were supported by these notes.</p>}
        <ol className="space-y-2">
          {nextSteps.map(({ action, owner, nodeId }, i) => {
            const node = nodes.find(item => item.id === nodeId)!;
            return (
              <li key={i} className="rounded-xl border p-3">
                <p className="font-medium">{i + 1}. {owner && `${owner}: `}{action}</p>
                <blockquote className="my-2 border-l-2 border-brand pl-3 text-xs text-muted-foreground">{node.evidence}</blockquote>
                <button type="button" onClick={() => inspect(nodeId)} className="inline-flex cursor-pointer items-center gap-1 text-left text-xs font-medium hover:underline">
                  Inspect: {node.label}<ArrowUpRight className="size-4 shrink-0" />
                </button>
              </li>
            );
          })}
        </ol>
      </div>}
    </div>
  );
}

interface TimelineProps {
  timeline: CaseAnalysis['timeline'];
  timezone: string;
  onInspect: (id: string) => void;
}

export function CaseTimeline({ timeline, timezone, onInspect }: TimelineProps) {
  if (!timeline.length) return <p className="text-muted-foreground">No events were found in these notes.</p>;
  const configuredZone = getTimeZone(timezone);
  const zone = configuredZone ?? getTimeZone('UTC')!;
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        {configuredZone ? `Times shown in ${zone.name}.` : 'Unknown time zone in Settings. Showing UTC.'}
        {timeline.some(item => !item.timestamp) && ' Events without an exact time appear last, as noted.'}
      </p>
      <ol className="ml-2 border-l pl-4">
        {timeline.map(({ timestamp, originalTime, event, nodeId }, i) => (
          <li key={i} className="relative pb-3 last:pb-0">
            <span className="absolute -left-[1.35rem] top-4 size-2.5 rounded-full bg-brand ring-4 ring-card" />
            <button type="button" onClick={() => onInspect(nodeId)} className="w-full cursor-pointer rounded-lg border p-3 text-left hover:bg-accent">
              <ArrowUpRight className="float-right ml-2 size-4 text-muted-foreground" />
              <span className="block text-xs tabular-nums text-muted-foreground" title={originalTime}>
                {timestamp ? zonedTime(Date.parse(timestamp), zone).text : originalTime || 'Time not recorded'}
              </span>
              {event}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
