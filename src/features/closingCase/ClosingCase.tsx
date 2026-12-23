import { MINIMIZED_PANEL_KEYS, PanelPair } from '@/src/components/PanelPair';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ResizeHandle } from '@/src/components/ResizeHandle';
import { toast } from 'sonner';
import { detectInboundCaseLanguage } from '@/shared/caseLanguage';
import { teamNameOf } from '@/src/lib/customization';
import { generateClosingCaseApi, streamClosingEmail, type ClosingCaseParams, type ClosingCaseResult, type ClosingLanguageCode, type ClosingLanguageOption, type ClosingType } from '@/src/lib/gemini';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { useCopyFeedback } from '@/src/hooks/useCopyFeedback';
import { percentWithin, useDragResize } from '@/src/hooks/useDragResize';
import type { LanguageType, UserSettings } from '@/src/types';
import { CLOSING_LANGUAGES, SAMPLE_GHOST_CASE_NOTES, SAMPLE_JP_MIXED_CASE_NOTES, SAMPLE_NORMAL_CASE_NOTES, type SampleKind } from './data';
import { LanguageControl } from './LanguageControl';
import { ClosingHeader } from './ClosingHeader';
import { CaseInputPanel } from './CaseInputPanel';
import { ClosingOutputPanel, type ClosingOutputTab } from './ClosingOutputPanel';

interface ClosingCaseProps {
  userSettings?: UserSettings;
  selectedModel: string;
  onTransferToQuickReply?: (emailText: string, replyText: string) => void;
  onTransferToDraftRewriter?: (draftText: string) => void;
  onTransferToFactChecker?: (text: string, autoRun?: boolean) => void;
}

export function ClosingCase({
  userSettings,
  selectedModel,
  onTransferToDraftRewriter,
  onTransferToFactChecker,
}: ClosingCaseProps) {
  // Inputs
  const [caseNotes, setCaseNotes] = useState('');
  const [closingInstructions, setClosingInstructions] = usePersistentState('tsr_closing_instructions', '');
  const [closingType, setClosingType] = useState<ClosingType>('NORMAL');
  const [customerLanguage, setCustomerLanguage] = useState<ClosingLanguageOption>('AUTO');
  const [lastContactDate, setLastContactDate] = useState('');

  const [directness, setDirectness] = usePersistentState('case_assistant_closing_directness', 50);
  const [empathy, setEmpathy] = usePersistentState('case_assistant_closing_empathy', 50);
  const [liability, setLiability] = usePersistentState('case_assistant_closing_liability', 50);

  // Output
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<ClosingCaseResult | null>(null);
  const [activeOutputTab, setActiveOutputTab] = useState<ClosingOutputTab>('customerEmail');
  const [activeEmailLang, setActiveEmailLang] = useState<ClosingLanguageCode>('EN');
  const [emails, setEmails] = useState<Partial<Record<ClosingLanguageCode, string>>>({});
  const [preview, setPreview] = useState('');
  const editableEmail = emails[activeEmailLang] ?? '';
  const setEditableEmail = (text: string) => setEmails(prev => ({ ...prev, [activeEmailLang]: text }));
  const request = useRef<ClosingCaseParams | null>(null);
  const run = useRef(0);
  const [editableInternalNote, setEditableInternalNote] = useState('');
  const emailCopy = useCopyFeedback();
  const noteCopy = useCopyFeedback();

  // Resizable split (left panel width, %)
  const containerRef = useRef<HTMLDivElement>(null);
  const [splitWidth, setSplitWidth] = useState(48);
  const { handleProps } = useDragResize<'split'>(
    (_key, pos) => {
      const pct = percentWithin(containerRef.current, pos, 'x');
      if (pct !== null && pct >= 30 && pct <= 75) setSplitWidth(pct);
    },
    { touch: false }
  );

  // Language: manual choice wins, then the model's detection, then local detection
  const previewDetectedLang = useMemo(() => detectInboundCaseLanguage(caseNotes), [caseNotes]);
  const autoDetectedLang = result?.detectedLanguage || previewDetectedLang;
  const effectiveCaseLanguage: ClosingLanguageCode = customerLanguage !== 'AUTO' ? customerLanguage : autoDetectedLang;

  // Before generating, the email language follows the case language
  useEffect(() => {
    if (!result) setActiveEmailLang(effectiveCaseLanguage);
  }, [effectiveCaseLanguage, result]);

  // Only a finished customer email can be imported into Fact Checker, never the note or instructions.
  useEffect(() => {
    if (isGenerating || !result) return;
    try { sessionStorage.setItem('case_assistant_closing_email', editableEmail); } catch { /* storage disabled */ }
  }, [isGenerating, result, editableEmail]);

  const originalLanguage = result?.detectedLanguage || effectiveCaseLanguage;
  const orderedLanguageTabs = [originalLanguage, ...CLOSING_LANGUAGES.filter(code => code !== originalLanguage)];

  // Additional languages use the same case snapshot. Keep edits to each version and to the note.
  const selectVersion = async (language: ClosingLanguageCode) => {
    if (isGenerating || !request.current) return;
    if (emails[language] !== undefined) {
      setActiveEmailLang(language);
      return;
    }
    const id = ++run.current;
    setIsGenerating(true);
    setPreview('');
    try {
      const text = await streamClosingEmail({ ...request.current, customerLanguage: language }, chunk => {
        if (run.current === id) setPreview(chunk);
      }, review => {
        if (run.current === id) setResult(prev => prev && { ...prev, reviews: { ...prev.reviews, [language]: review } });
      });
      if (run.current !== id) return;
      setEmails(prev => ({ ...prev, [language]: text }));
      setActiveEmailLang(language);
    } catch (error) {
      if (run.current === id) toast.error(error instanceof Error ? error.message : 'Could not generate this language.');
    } finally {
      if (run.current === id) setIsGenerating(false);
    }
  };

  // Signature name for the active email language
  const resolvedAgentName = useMemo(() => {
    const names = userSettings?.names;
    const target = effectiveCaseLanguage as LanguageType;
    if (names?.[target]?.trim()) return names[target]!.trim();
    if (names?.EN?.trim()) return names.EN.trim();
    return teamNameOf(userSettings);
  }, [userSettings, effectiveCaseLanguage]);

  const handleAddInstruction = (text: string) => {
    setClosingInstructions((prev) => {
      if (!prev || !prev.trim()) return text;
      if (prev.includes(text)) {
        toast.info('Instruction already added');
        return prev;
      }
      return `${prev.trim()}\n${text}`;
    });
  };

  const handleGenerate = async () => {
    if (!caseNotes.trim()) {
      toast.error('Please enter or paste the case notes / story first.');
      return;
    }

    if (isGenerating) return;
    const id = ++run.current;
    setIsGenerating(true);
    setActiveOutputTab('customerEmail');
    setPreview('');
    try {
      const params: ClosingCaseParams = {
        caseNotes,
        closingType,
        customerLanguage,
        agentName: userSettings?.names?.EN || '',
        directness, empathy, liability,
        userNamesByLanguage: userSettings?.names,
        lastContactDate: closingType === 'GHOST' && lastContactDate.trim() ? lastContactDate.trim() : undefined,
        instructions: closingInstructions.trim() || undefined,
        model: selectedModel,
      };
      const res = await generateClosingCaseApi(params);
      if (id !== run.current) return;
      request.current = params;
      setResult(res);
      setActiveEmailLang(res.detectedLanguage);
      setEmails({ [res.detectedLanguage]: res.closingEmail });
      setEditableInternalNote(res.internalClosingNote);
    } catch (error) {
      if (id === run.current) toast.error(error instanceof Error ? error.message : 'Generation failed.');
    } finally {
      if (id === run.current) setIsGenerating(false);
    }
  };

  const clearDrafts = () => {
    run.current++;
    request.current = null;
    setIsGenerating(false);
    setResult(null);
    setEmails({});
    setEditableInternalNote('');
    setActiveOutputTab('customerEmail');
    try { sessionStorage.removeItem('case_assistant_closing_email'); } catch { /* storage disabled */ }
  };

  const handleLoadSample = (kind: SampleKind) => {
    clearDrafts();
    setLastContactDate('');
    setCustomerLanguage('AUTO');
    if (kind === 'NORMAL_EN') {
      setCaseNotes(SAMPLE_NORMAL_CASE_NOTES);
      setClosingType('NORMAL');
    } else if (kind === 'NORMAL_JP') {
      setCaseNotes(SAMPLE_JP_MIXED_CASE_NOTES);
      setClosingType('NORMAL');
    } else {
      setCaseNotes(SAMPLE_GHOST_CASE_NOTES);
      setClosingType('GHOST');
      setLastContactDate('July 16');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-transparent text-zinc-900 dark:text-zinc-100 overflow-hidden">
      <ClosingHeader
        closingType={closingType}
        setClosingType={setClosingType}
        onLoadSample={handleLoadSample}
        languageControl={
          <LanguageControl
            customerLanguage={customerLanguage}
            autoDetectedLanguage={autoDetectedLang}
            onSelect={setCustomerLanguage}
          />
        }
      />

      <div ref={containerRef} className="flex-1 flex flex-col md:flex-row gap-3 md:gap-0 min-h-0 min-w-0 overflow-y-auto md:overflow-hidden relative">
        <PanelPair
          storageKey={MINIMIZED_PANEL_KEYS.closingCase}
          sideBySideFrom={768}
          handle={<ResizeHandle orientation="col" title="Drag to resize" {...handleProps('split')} />}
          left={{
            label: 'Case history',
            revealOn: caseNotes,
            content: (
              <CaseInputPanel
                width={`${splitWidth}%`}
                caseNotes={caseNotes}
                setCaseNotes={value => {
                  if (result || isGenerating) clearDrafts();
                  setCaseNotes(value);
                }}
                tone={{ directness, empathy, liability, setDirectness, setEmpathy, setLiability }}
                closingInstructions={closingInstructions}
                setClosingInstructions={setClosingInstructions}
                onAddInstruction={handleAddInstruction}
                closingType={closingType}
                lastContactDate={lastContactDate}
                setLastContactDate={setLastContactDate}
                resolvedAgentName={resolvedAgentName}
                isGenerating={isGenerating}
                onGenerate={handleGenerate}
              />
            ),
          }}
          right={{
            label: 'Closing email',
            revealOn: isGenerating,
            content: (
              <ClosingOutputPanel
                result={result}
                isGenerating={isGenerating}
                selectedModel={selectedModel}
                activeOutputTab={activeOutputTab}
                setActiveOutputTab={setActiveOutputTab}
                activeEmailLang={activeEmailLang}
                orderedLanguageTabs={orderedLanguageTabs}
                onSelectEmailLanguage={selectVersion}
                emails={emails}
                preview={preview}
                editableEmail={editableEmail}
                setEditableEmail={setEditableEmail}
                editableInternalNote={editableInternalNote}
                setEditableInternalNote={setEditableInternalNote}
                copiedEmail={emailCopy.copied !== null}
                copiedInternal={noteCopy.copied !== null}
                onCopyEmail={() => editableEmail && emailCopy.copy(editableEmail, `Customer closing email (${activeEmailLang}) copied to clipboard!`)}
                onCopyInternalNote={() => editableInternalNote && noteCopy.copy(editableInternalNote, 'Internal closing note (EN) copied to clipboard!')}
                onTransferToDraftRewriter={onTransferToDraftRewriter}
                onTransferToFactChecker={onTransferToFactChecker}
              />
            ),
          }}
        />
      </div>
    </div>
  );
}
