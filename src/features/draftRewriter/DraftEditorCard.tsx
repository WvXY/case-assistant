import { MinimizeButton } from '@/src/components/PanelPair';
import type { DraftAnalysisResult } from '@/src/lib/gemini';
import { Loader2, UserCheck } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { RichChatInput } from '@/src/components/RichChatInput';

interface DraftEditorCardProps {
  analysisResult: DraftAnalysisResult | null;
  draftText: string;
  handleAnalyzeDraft: (text?: string, personaRole?: string) => void;
  isAnalyzing: boolean;
  lastSavedTime: string | null;
  originalWordCount: number;
  setAnalysisResult: (result: DraftAnalysisResult | null) => void;
  setDraftText: (text: string) => void;
}

/** The original draft editor with analyze and save status. */
export function DraftEditorCard({
  analysisResult,
  draftText,
  handleAnalyzeDraft,
  isAnalyzing,
  lastSavedTime,
  originalWordCount,
  setAnalysisResult,
  setDraftText,
}: DraftEditorCardProps) {
  return (
    <div className="flex-1 min-w-0 xl:min-w-[300px] flex flex-col xl:h-full min-h-[300px] shrink-0 xl:shrink xl:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden">
      <div className="h-11 pl-3 pr-2 border-b border-border flex items-center justify-between gap-2 shrink-0">
        <span className="text-sm font-medium shrink-0">Your draft</span>
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-xs text-muted-foreground truncate">
            {originalWordCount} words{lastSavedTime && `, saved ${lastSavedTime}`}
          </span>
          <MinimizeButton />
        </div>
      </div>

      {/* Editor Container */}
      <div className="rounded-lg flex-1 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden bg-card">
        <RichChatInput
          value={draftText}
          onChange={(val) => {
            setDraftText(val);
            if (analysisResult) setAnalysisResult(null);
          }}
          placeholder="Paste or type the draft you want to improve"
          fontFamily="sans"
          border={true}
          className="w-full flex-1 min-h-0 overflow-y-auto"
          minHeight="100%"
          maxHeight="none"
        />
      </div>

      <div className="p-3 border-t border-border flex items-center justify-end shrink-0">
        <Button variant="outline" size="lg" onClick={() => handleAnalyzeDraft()} disabled={isAnalyzing || !draftText.trim()}>
          {isAnalyzing ? <Loader2 className="animate-spin" /> : <UserCheck />}
          {isAnalyzing ? 'Reviewing…' : 'Review as customer'}
        </Button>
      </div>
    </div>
  );
}
