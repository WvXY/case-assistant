import { ToneStanceControl } from '@/src/components/ToneStanceControl';
import { MinimizeButton } from '@/src/components/PanelPair';
import { Loader2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { RichChatInput } from '@/src/components/RichChatInput';
import type { ClosingType } from '@/src/lib/gemini';
import { INSTRUCTION_CHIPS } from './data';

interface CaseInputPanelProps {
  width: string;
  tone: {
    directness: number; empathy: number; liability: number;
    setDirectness: (value: number) => void; setEmpathy: (value: number) => void; setLiability: (value: number) => void;
  };
  caseNotes: string;
  setCaseNotes: (value: string) => void;
  closingInstructions: string;
  setClosingInstructions: (value: string) => void;
  onAddInstruction: (text: string) => void;
  closingType: ClosingType;
  lastContactDate: string;
  setLastContactDate: (value: string) => void;
  resolvedAgentName: string;
  isGenerating: boolean;
  onGenerate: () => void;
}

/** Left panel: case notes, ghost-close date, closing instructions and Generate. */
export function CaseInputPanel({
  width,
  tone,
  caseNotes,
  setCaseNotes,
  closingInstructions,
  setClosingInstructions,
  onAddInstruction: handleAddInstruction,
  closingType,
  lastContactDate,
  setLastContactDate,
  resolvedAgentName,
  isGenerating,
  onGenerate: handleGenerateClosing,
}: CaseInputPanelProps) {
  return (
    <div className="flex flex-col bg-card border border-border rounded-xl overflow-hidden shrink-0 min-h-[560px] md:min-h-0 max-md:!w-full" style={{ width }}>
      <div className="h-11 pl-3 pr-2 border-b border-border flex items-center justify-between shrink-0">
        <span className="text-sm font-medium">Case history</span>
        <div className="flex items-center gap-1">
          <MinimizeButton />
        </div>
      </div>

      <div className="flex-1 min-h-[140px] p-3 flex flex-col overflow-hidden">
        <RichChatInput
          value={caseNotes}
          onChange={setCaseNotes}
          placeholder="Paste the case notes, emails, and findings"
          fontFamily="sans"
          border={true}
          className="flex-1 w-full h-full"
          maxHeight="none"
        />
      </div>

      <div className="px-3 pb-3 max-h-[48%] overflow-y-auto space-y-3">
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Tone and guardrails</summary>
          <div className="space-y-3 pt-3">
            <ToneStanceControl title="Directness" value={tone.directness} onChange={tone.setDirectness} />
            <ToneStanceControl title="Warmth" type="sympathy" value={tone.empathy} onChange={tone.setEmpathy} />
            <ToneStanceControl title="Responsibility" type="liability" value={tone.liability} onChange={tone.setLiability} />
          </div>
        </details>
        {closingType === 'GHOST' && (
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Date of your last message</span>
            <Input value={lastContactDate} onChange={(e) => setLastContactDate(e.target.value)} placeholder="Detected from the notes if left blank" />
          </label>
        )}

        <div className="space-y-2">
          <label htmlFor="closing-instructions" className="text-sm font-medium">
            Anything to include? <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {INSTRUCTION_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleAddInstruction(chip.text)}
                title={chip.text}
                className="h-7 px-2 text-[12px] rounded-lg border border-border hover:bg-accent transition-colors cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>
          <Textarea
            id="closing-instructions"
            value={closingInstructions}
            onChange={(e) => setClosingInstructions(e.target.value)}
            placeholder="For example, thank them for their patience"
            className="h-16 resize-none"
          />
        </div>
      </div>

      <div className="p-3 border-t border-border flex items-center justify-between gap-3 shrink-0">
        <span className="text-xs text-muted-foreground truncate">Signed as {resolvedAgentName}</span>
        <Button size="lg" onClick={handleGenerateClosing} disabled={isGenerating || !caseNotes.trim()}>
          {isGenerating && <Loader2 className="animate-spin" />}
          {isGenerating ? 'Writing…' : 'Generate closing'}
        </Button>
      </div>
    </div>
  );
}
