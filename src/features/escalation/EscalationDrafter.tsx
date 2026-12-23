import { PanelPair } from '@/src/components/PanelPair';
import { STORAGE } from './skill';
import { useState } from 'react';
import { FileText, Loader2, Trash2 } from 'lucide-react';
import { PageHeader } from '@/src/components/PageHeader';
import { Textarea } from '@/src/components/ui/textarea';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import { escalationTimezoneOf } from '@/src/lib/customization';
import { fillTemplateApi } from '@/src/lib/gemini/escalation';
import type { DraftReview } from '@/src/lib/gemini/http';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { useCopyFeedback } from '@/src/hooks/useCopyFeedback';
import type { UserSettings } from '@/src/types';
import { SAMPLE_RAW_NOTES, downloadText, extractLinks } from './data';
import { useTemplateLibrary } from './useTemplateLibrary';
import { TemplatePicker } from './TemplatePicker';
import { FilledOutputPanel } from './FilledOutputPanel';

interface EscalationDrafterProps {
  userSettings?: UserSettings;
  selectedModel: string;
  onTransferToQuickReply?: (emailText: string, replyText: string) => void;
  onTransferToDraftRewriter?: (draftText: string) => void;
}

/** Reads a value saved under an older key, so notes from before the rename are kept. */
const legacyValue = (legacyKey: string) => {
  try {
    return localStorage.getItem(legacyKey) ?? '';
  } catch (_) {
    return '';
  }
};

export function EscalationDrafter({
  userSettings,
  selectedModel,
  onTransferToQuickReply,
  onTransferToDraftRewriter,
}: EscalationDrafterProps) {
  const ESCALATION_TIMEZONE = escalationTimezoneOf(userSettings);
  const library = useTemplateLibrary();
  const { selectedTemplate, editor } = library;

  const [rawNotes, setRawNotes] = usePersistentState(STORAGE.notes, () => legacyValue('tsr_consult_raw_notes'));
  const [filledText, setFilledText] = usePersistentState('escalation_output', () => legacyValue('tsr_consult_output'));
  const [filledWith, setFilledWith] = useState('');
  const [detectedLinks, setDetectedLinks] = useState<string[]>([]);
  const [review, setReview] = useState<DraftReview | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const { copied, copy } = useCopyFeedback(2500);

  const extractedLinksInNotes = extractLinks(rawNotes);
  const canFill = !isGenerating && !!rawNotes.trim() && !editor;

  const handleLoadSample = () => {
    setRawNotes(SAMPLE_RAW_NOTES);
  };

  const handleFill = async () => {
    if (!rawNotes.trim()) {
      toast.error('Paste your notes and links first.');
      return;
    }
    setIsGenerating(true);
    const toastId = toast.loading(`Filling "${selectedTemplate.name}"…`);
    try {
      const result = await fillTemplateApi({
        rawNotes,
        template: selectedTemplate.body,
        templateName: selectedTemplate.name,
        timezone: ESCALATION_TIMEZONE,
        model: selectedModel,
      });
      if (!result.filledText) throw new Error('The AI returned an empty result.');
      setFilledText(result.filledText);
      setFilledWith(selectedTemplate.name);
      setDetectedLinks(result.detectedLinks || []);
      setReview(result.review || null);
      setIsEditMode(false);
      toast.dismiss(toastId);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fill the template.', { id: toastId });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClearAll = () => {
    if (window.confirm('Clear the notes and the filled template?')) {
      setRawNotes('');
      setFilledText('');
      setFilledWith('');
      setReview(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0">
      <PageHeader title="Escalation" description={`Fill a template from your notes. Times are converted to ${ESCALATION_TIMEZONE}.`}>
        <Button variant="outline" onClick={handleLoadSample}>
          <FileText />
          Try a sample
        </Button>
      </PageHeader>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden gap-3">
        <PanelPair
          storageKey={STORAGE.minimizedPanel}
          sideBySideFrom={1024}
          left={{
            label: 'Your notes',
            revealOn: rawNotes,
            content: (
              <div className="rounded-xl overflow-hidden flex-1 flex flex-col min-h-[480px] lg:min-h-0 shrink-0 lg:shrink bg-card border border-border">
                <TemplatePicker
                  allTemplates={library.allTemplates}
                  selectedTemplate={selectedTemplate}
                  onSelect={library.select}
                  editor={editor}
                  setEditor={library.setEditor}
                  onSaveEditor={library.saveEditor}
                  onDelete={library.deleteSelected}
                  onReset={library.resetSelected}
                />
      
                <div className="shrink-0 h-11 pl-3 pr-2 flex items-center justify-between gap-2">
                  <label htmlFor="escalation-notes" className="text-sm font-medium">
                    Your notes
                    {extractedLinksInNotes.length > 0 && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {extractedLinksInNotes.length} {extractedLinksInNotes.length === 1 ? 'link' : 'links'}
                      </span>
                    )}
                  </label>
                  <div className="flex items-center">
                    {rawNotes && (
                      <Button variant="ghost" size="icon-sm" onClick={handleClearAll} title="Clear notes and result" aria-label="Clear notes and result">
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </div>
      
                <div className="flex-1 min-h-0 px-3 pb-3 flex flex-col">
                  <Textarea
                    id="escalation-notes"
                    value={rawNotes}
                    onChange={(e) => setRawNotes(e.target.value)}
                    placeholder="Paste notes, logs, and links in any order"
                    className="flex-1 resize-none p-3 md:text-sm leading-relaxed"
                  />
                </div>
      
                <div className="shrink-0 p-3 border-t border-border flex justify-end">
                  <Button size="lg" onClick={handleFill} disabled={!canFill} title={editor ? 'Save or cancel the template edit first' : undefined}>
                    {isGenerating && <Loader2 className="animate-spin" />}
                    {isGenerating ? 'Filling…' : 'Fill template'}
                  </Button>
                </div>
              </div>
            ),
          }}
          right={{
            label: 'Filled template',
            revealOn: isGenerating,
            content: (
              <FilledOutputPanel
                filledText={filledText}
                setFilledText={setFilledText}
                filledWith={filledWith}
                templateName={selectedTemplate.name}
                timezone={ESCALATION_TIMEZONE}
                detectedLinks={detectedLinks}
                review={review}
                isGenerating={isGenerating}
                canRefill={canFill}
                isEditMode={isEditMode}
                setIsEditMode={setIsEditMode}
                isCopied={copied !== null}
                onCopy={() => filledText.trim() && copy(filledText, 'Copied to clipboard. Ready to paste into your ticket or tracker.')}
                onDownload={() => filledText.trim() && downloadText(filledText, filledWith || selectedTemplate.name)}
                onRefill={handleFill}
                onTransferToQuickReply={onTransferToQuickReply}
                onTransferToDraftRewriter={onTransferToDraftRewriter}
              />
            ),
          }}
        />
      </div>
    </div>
  );
}
