import { MinimizeButton } from '@/src/components/PanelPair';
import type { DraftAnalysisResult } from '@/src/lib/gemini';
import type { AssessmentTab } from './types';
import { UserCheck } from 'lucide-react';
import { EmptyState } from '@/src/components/EmptyState';
import { Segmented } from '@/src/components/ui/segmented';
import { CLIENT_PERSONAS } from './data';
import type { ClientPerspectiveProps } from './ClientPerspective';
import type { ScoresViewProps } from './ScoresView';
import { ClientPerspective } from './ClientPerspective';
import { ScoresView } from './ScoresView';

interface AssessmentPanelProps {
  analysisResult: DraftAnalysisResult | null;
  assessmentPanelWidth: number;
  assessmentTab: AssessmentTab;
  draftText: string;
  handleAnalyzeDraft: (text?: string, personaRole?: string) => void;
  isAnalyzing: boolean;
  isWideScreen: boolean;
  perspectiveProps: Omit<ClientPerspectiveProps, 'analysisResult'>;
  scoresProps: Omit<ScoresViewProps, 'analysisResult'>;
  selectedClientPersonaId: string;
  setAssessmentTab: (tab: AssessmentTab) => void;
  setSelectedClientPersonaId: (id: string) => void;
}

/** Client assessment card: persona picker plus the client-lens and scores tabs. */
export function AssessmentPanel({
  analysisResult,
  assessmentPanelWidth,
  assessmentTab,
  draftText,
  handleAnalyzeDraft,
  isAnalyzing,
  isWideScreen,
  perspectiveProps,
  scoresProps,
  selectedClientPersonaId,
  setAssessmentTab,
  setSelectedClientPersonaId,
}: AssessmentPanelProps) {
  return (
    <div 
      style={{ width: isWideScreen ? `${assessmentPanelWidth}px` : '100%' }}
      className="w-full xl:w-auto shrink-0 xl:shrink xl:min-w-[260px] flex flex-col xl:h-full min-h-[360px] xl:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden"
    >
      <div className="h-11 pl-3 pr-2 border-b border-border flex items-center justify-between gap-2 shrink-0">
        <span className="text-sm font-medium">Customer's view</span>
        <div className="flex items-center gap-1">
          {analysisResult && (
            <Segmented
              aria-label="Review details"
              value={assessmentTab}
              onChange={setAssessmentTab}
              options={[
                { value: 'client', label: 'Reaction' },
                { value: 'scores', label: 'Scores' },
              ]}
            />
          )}
          <MinimizeButton />
        </div>
      </div>

      <div className="px-3 py-2 border-b border-border flex items-center gap-2 shrink-0 text-xs">
        <label htmlFor="client-persona" className="text-muted-foreground shrink-0">
          Read as
        </label>
        <select
          id="client-persona"
          value={selectedClientPersonaId}
          onChange={(e) => {
            const persona = CLIENT_PERSONAS.find((p) => p.id === e.target.value);
            if (!persona) return;
            setSelectedClientPersonaId(persona.id);
            if (draftText.trim()) handleAnalyzeDraft(draftText, persona.roleDescription);
          }}
          className="flex-1 min-w-0 h-8 px-2 rounded-lg border border-input bg-card cursor-pointer"
        >
          {CLIENT_PERSONAS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 min-h-0 p-3 overflow-y-auto">
        {analysisResult ? (
          assessmentTab === 'client' && analysisResult.clientPersona ? (
            /* CLIENT PERSPECTIVE TAB */
            <ClientPerspective {...perspectiveProps} analysisResult={{ ...analysisResult, clientPersona: analysisResult.clientPersona }} />
          ) : (
            /* METRICS & SUGGESTIONS TAB */
            <ScoresView {...scoresProps} analysisResult={analysisResult} />
          )
        ) : (
          <EmptyState
            icon={UserCheck}
            title={isAnalyzing ? 'Reviewing your draft…' : 'See it as your customer would'}
            description="Find out how the draft comes across and what's missing before you send it."
          />
        )}
      </div>
    </div>
  );
}
