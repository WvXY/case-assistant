import type { DraftAnalysisResult, ClientPersonaFeedback } from '@/src/lib/gemini';
import { Plus } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { type ClientPersonaOption } from './data';

export interface ClientPerspectiveProps {
  activeClientPersona: ClientPersonaOption;
  analysisResult: DraftAnalysisResult & { clientPersona: ClientPersonaFeedback };
  handleAddDirectiveFromClient: (text: string, prefix?: string) => void;
  handleApplyAllClientFeedback: () => void;
}

const FLOW_STATUS: Record<string, { label: string; color: string }> = {
  CLEAR_AND_LOGICAL: { label: 'Clear', color: 'text-success' },
  NEEDS_STRUCTURE: { label: 'Needs structure', color: 'text-warn' },
};
const STAGE_STATUS: Record<string, { label: string; color: string }> = {
  clear: { label: 'Clear', color: 'text-success' },
  fuzzy: { label: 'Unclear', color: 'text-warn' },
};

/** The customer's view of the draft: their reaction, how it reads, and what to add, cut or clarify. */
export function ClientPerspective({
  activeClientPersona,
  analysisResult,
  handleAddDirectiveFromClient,
  handleApplyAllClientFeedback,
}: ClientPerspectiveProps) {
  const persona = analysisResult.clientPersona;
  const flow = persona.storylineClarity;
  const flowStatus = FLOW_STATUS[flow.status] ?? { label: 'Hard to follow', color: 'text-danger' };
  const requests = [
    { title: 'Add', items: persona.wantsIncluded, directive: 'Include in draft' },
    { title: 'Cut or tone down', items: persona.wantsExcluded, directive: 'Exclude or tone down' },
    { title: 'Missing information', items: persona.missingElements, directive: 'Clarify missing gap' },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="space-y-4 text-xs animate-in fade-in duration-200">
      <section className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h4 className="font-semibold text-foreground">{persona.clientRole || activeClientPersona.shortRole}</h4>
          <span className="text-muted-foreground">{persona.trustLevel}</span>
        </div>
        <p className="font-medium text-foreground">{persona.emotionalResponse}</p>
        <p className="text-muted-foreground leading-relaxed">{persona.overallImpression}</p>
      </section>

      <section className="space-y-1.5 pt-3 border-t border-border">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="font-semibold text-foreground">Flow</h4>
          <span className={`font-medium ${flowStatus.color}`}>{flowStatus.label}</span>
        </div>
        <p className="text-muted-foreground leading-relaxed">{flow.flowEvaluation}</p>
        {flow.stages?.map((stage, i) => {
          const status = STAGE_STATUS[stage.status] ?? { label: 'Missing', color: 'text-danger' };
          return (
            <div key={i} className="pt-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium text-foreground">{stage.stage}</span>
                <span className={`shrink-0 ${status.color}`}>{status.label}</span>
              </div>
              <p className="text-muted-foreground leading-relaxed">{stage.feedback}</p>
            </div>
          );
        })}
        {flow.recommendedStructure && (
          <p className="pt-1.5 text-foreground leading-relaxed">
            <span className="font-medium">Suggested order: </span>
            {flow.recommendedStructure}
          </p>
        )}
      </section>

      {requests.length > 0 && (
        <section className="space-y-3 pt-3 border-t border-border">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-semibold text-foreground">Requests</h4>
            <Button variant="outline" size="sm" onClick={handleApplyAllClientFeedback} title="Add every request to your rewrite notes">
              Add all to notes
            </Button>
          </div>
          {requests.map((group) => (
            <div key={group.title}>
              <h5 className="mb-1 text-muted-foreground">{group.title}</h5>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {group.items.map((item, i) => (
                  <li key={i} className="flex items-start justify-between gap-2 py-1.5 pl-2.5 pr-1.5">
                    <span className="leading-relaxed text-foreground">{item}</span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleAddDirectiveFromClient(item, group.directive)}
                      title="Add to notes"
                      aria-label={`Add to notes: ${item}`}
                    >
                      <Plus />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
