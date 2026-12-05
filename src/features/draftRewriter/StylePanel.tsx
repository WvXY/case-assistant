import type { UserSettings } from '@/src/types';
import { Check, Loader2, PanelRightClose, Wand2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Textarea } from '@/src/components/ui/textarea';
import { ToneStanceControl } from '@/src/components/ToneStanceControl';
import { rewriterDirectivesOf } from '@/src/lib/customization';
import { CASE_PRESETS, type CasePresetItem } from './data';

interface StylePanelProps {
  activePresetId: string | null;
  clarityScore: number;
  comments: string;
  draftText: string;
  handleClarityChange: (value: number) => void;
  handleLiabilityChange: (value: number) => void;
  handleRewrite: () => void;
  handleSelectPreset: (preset: CasePresetItem) => void;
  handleToggleStyleMinimized: (minimized: boolean) => void;
  handleToneChange: (value: number) => void;
  isLargeScreen: boolean;
  isMediumScreen: boolean;
  isRewriting: boolean;
  liabilityScore: number;
  reorderForFlow: boolean;
  setComments: (value: string) => void;
  setReorderForFlow: (value: boolean) => void;
  stylePanelWidth: number;
  toggleDirective: (directive: string) => void;
  toneScore: number;
  userSettings: UserSettings | undefined;
}

/** Right-hand style controls: case presets, directness / sympathy / liability, directive chips, notes and Rewrite. */
export function StylePanel({
  activePresetId,
  clarityScore,
  comments,
  draftText,
  handleClarityChange,
  handleLiabilityChange,
  handleRewrite,
  handleSelectPreset,
  handleToggleStyleMinimized,
  handleToneChange,
  isLargeScreen,
  isMediumScreen,
  isRewriting,
  liabilityScore,
  reorderForFlow,
  setComments,
  setReorderForFlow,
  stylePanelWidth,
  toggleDirective,
  toneScore,
  userSettings,
}: StylePanelProps) {
  return (
    <div 
      style={{ width: isLargeScreen ? `${stylePanelWidth}px` : isMediumScreen ? `${Math.min(stylePanelWidth, 300)}px` : '100%' }}
      className="rounded-xl shrink-0 md:max-w-[45%] md:h-full flex flex-col bg-card border border-border shadow-sm overflow-hidden"
    >
      <div className="h-11 pl-3 pr-2 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-sm font-medium">Style</span>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => handleToggleStyleMinimized(true)}
          title="Minimize Style"
          aria-label="Minimize Style"
        >
          <PanelRightClose />
        </Button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-5">
        <section className="space-y-2">
          <h2 className="text-xs font-medium text-muted-foreground">Start from a preset</h2>
          <div className="grid gap-1">
            {CASE_PRESETS.map((p) => {
              const isActive = activePresetId === p.id || (clarityScore === p.clarity && toneScore === p.tone && liabilityScore === (p.liability ?? 50));
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  aria-pressed={isActive}
                  title={p.caseGoal}
                  className={`h-8 px-2.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    isActive ? 'bg-brand-soft text-brand font-medium' : 'text-foreground hover:bg-accent'
                  }`}
                >
                  <span className="truncate">{p.shortLabel}</span>
                  {isActive && <Check className="size-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-5">
          <h2 className="text-xs font-medium text-muted-foreground">Fine-tune</h2>
          <ToneStanceControl title="Directness" value={clarityScore} onChange={handleClarityChange} type="directness" />
          <ToneStanceControl title="Empathy" value={toneScore} onChange={handleToneChange} type="sympathy" />
          <ToneStanceControl title="Responsibility" value={liabilityScore} onChange={handleLiabilityChange} type="liability" />
        </section>

        <section className="space-y-2">
          <h2 className="text-xs font-medium text-muted-foreground">Instructions</h2>
          <div className="flex flex-wrap gap-1.5">
            {rewriterDirectivesOf(userSettings).map((directive) => {
              const isSelected = comments.includes(directive.text);
              return (
                <button
                  key={directive.id}
                  type="button"
                  onClick={() => toggleDirective(directive.text)}
                  aria-pressed={isSelected}
                  title={directive.text}
                  className={`text-[12px] leading-4 text-left px-2 py-1 rounded-lg border cursor-pointer transition-colors ${
                    isSelected ? 'border-brand bg-brand-soft text-brand' : 'border-border text-foreground hover:bg-accent'
                  }`}
                >
                  {directive.label}
                </button>
              );
            })}
          </div>
          <Textarea
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            aria-label="Custom instructions"
            placeholder="Anything else? For example, shorten paragraph 2."
            className="resize-none min-h-20"
          />
          {comments.trim() && (
            <Button variant="ghost" size="sm" onClick={() => setComments('')}>
              Clear instructions
            </Button>
          )}
        </section>

        <label className="flex items-center gap-2 cursor-pointer text-xs">
          <input type="checkbox" checked={reorderForFlow} onChange={(e) => setReorderForFlow(e.target.checked)} className="accent-brand size-4" />
          Reorder sentences for better flow
        </label>
      </div>

      <div className="p-3 border-t border-border shrink-0">
        <Button size="lg" className="w-full" onClick={handleRewrite} disabled={isRewriting || !draftText.trim()}>
          {isRewriting ? <Loader2 className="animate-spin" /> : <Wand2 />}
          {isRewriting ? 'Rewriting…' : 'Rewrite draft'}
        </Button>
      </div>
    </div>
  );
}
