import { useEffect, useId, useRef } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CaseAnalysis, CaseNode } from '@/shared/caseAnalysis';
import { Button } from '@/src/components/ui/button';
import { cn } from '@/src/lib/utils';
import { arrowEnd, CARD_HEIGHT, CARD_WIDTH, layoutGraph, type GraphMode } from './graph';

interface CaseGraphProps {
  analysis: CaseAnalysis;
  mode: GraphMode;
  selected: CaseNode;
  onSelect: (id: string) => void;
}

export function CaseGraph({ analysis: { nodes, edges }, mode, selected, onSelect }: CaseGraphProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const markerId = useId();
  const { positions, width, height } = layoutGraph(nodes, edges, mode);
  const index = nodes.indexOf(selected);
  const point = positions.get(selected.id)!;
  const adjacent = edges.filter(edge => edge.source === selected.id || edge.target === selected.id);

  // Keep the selected card visible when a link in the inspector jumps across a large map.
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    el.scrollLeft = point.x - el.clientWidth / 2;
    el.scrollTop = point.y - el.clientHeight / 2;
  }, [point.x, point.y, mode]);

  return (
    <div className="@container">
      <div className="grid items-start gap-3 @3xl:grid-cols-[minmax(0,1fr)_16rem]">
        <div ref={viewport} className="max-h-[min(52dvh,30rem)] overflow-auto rounded-xl border bg-muted/40" role="group" aria-label="Case map">
          <div className="relative mx-auto" style={{ width, height }}>
            <svg aria-hidden="true" width={width} height={height} className="absolute inset-0">
              <defs>
                <marker id={markerId} orient="auto" markerWidth="6" markerHeight="6" refX="5" refY="3">
                  <path d="M0 0 L6 3 L0 6 Z" fill="context-stroke" />
                </marker>
              </defs>
              {edges.map((edge, i) => {
                const from = positions.get(edge.source)!;
                const end = arrowEnd(from, positions.get(edge.target)!);
                const active = adjacent.includes(edge);
                return <line key={i} x1={from.x} y1={from.y} x2={end.x} y2={end.y} markerEnd={`url(#${markerId})`}
                  stroke={active ? 'var(--brand)' : 'var(--muted-foreground)'} opacity={active ? 1 : 0.55} strokeWidth={active ? 2 : 1.5} />;
              })}
            </svg>
            {nodes.map(node => {
              const { x, y } = positions.get(node.id)!;
              const active = selected.id === node.id;
              return (
                <button key={node.id} type="button" aria-pressed={active} onClick={() => onSelect(node.id)}
                  title={`${node.label} · ${node.status}`} style={{ left: x - CARD_WIDTH / 2, top: y - CARD_HEIGHT / 2, width: CARD_WIDTH, height: CARD_HEIGHT }}
                  className={cn('absolute cursor-pointer rounded-lg border bg-card px-2 text-left text-xs shadow-xs transition-colors hover:border-brand focus-visible:ring-2 focus-visible:ring-ring',
                    active && 'border-brand bg-brand-soft ring-1 ring-brand')}>
                  <span className="block text-[11px] font-medium text-muted-foreground">
                    {node.status === 'Suspected' || node.status === 'Unverified' ? 'Possible ' : ''}{node.role}
                  </span>
                  <span className="line-clamp-2 font-medium leading-snug">{node.label}</span>
                </button>
              );
            })}
          </div>
        </div>
        <section aria-label="Selected finding" className="min-w-0 space-y-2 rounded-xl border p-3 text-xs">
          <div className="flex items-center justify-between gap-2 text-muted-foreground">
            <span>Finding {index + 1} of {nodes.length}</span>
            <div className="flex gap-1">
              <Button size="icon-sm" variant="outline" aria-label="Previous finding" disabled={index === 0} onClick={() => onSelect(nodes[index - 1].id)}><ChevronLeft /></Button>
              <Button size="icon-sm" variant="outline" aria-label="Next finding" disabled={index === nodes.length - 1} onClick={() => onSelect(nodes[index + 1].id)}><ChevronRight /></Button>
            </div>
          </div>
          <div aria-live="polite" className="space-y-1">
            <h3 className="font-semibold text-sm">{selected.label}</h3>
            <p className="font-medium text-muted-foreground">{selected.role} · {selected.status}</p>
            <p>{selected.detail}</p>
          </div>
          <blockquote className="rounded-r-md border-l-2 border-brand bg-muted/50 px-3 py-2">
            <span className="block font-medium text-muted-foreground">From your notes</span>{selected.evidence}
          </blockquote>
          {adjacent.map((edge, i) => {
            const outgoing = edge.source === selected.id;
            const other = nodes.find(node => node.id === (outgoing ? edge.target : edge.source))!;
            const Arrow = outgoing ? ArrowUpRight : ArrowDownLeft;
            return (
              <button key={i} type="button" className="flex w-full cursor-pointer items-start gap-2 rounded-lg border p-2 text-left hover:bg-accent" onClick={() => onSelect(other.id)}>
                <Arrow aria-hidden className="mt-0.5 size-4 shrink-0 text-brand" />
                <span><span className="font-medium">{outgoing ? 'To' : 'From'}: {other.label}</span>
                  <span className="block text-muted-foreground">{edge.relation}</span></span>
              </button>
            );
          })}
        </section>
      </div>
    </div>
  );
}
