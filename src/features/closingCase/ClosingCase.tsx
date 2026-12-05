import { MINIMIZED_PANEL_KEYS, PanelPair } from '@/src/components/PanelPair';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ResizeHandle } from '@/src/components/ResizeHandle';
import { toast } from 'sonner';
import { detectInboundCaseLanguage } from '@/shared/caseLanguage';
import { teamNameOf } from '@/src/lib/customization';
import { generateClosingCaseApi, type ClosingCaseResult, type ClosingLanguageCode, type ClosingLanguageOption, type ClosingType } from '@/src/lib/gemini';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { useCopyFeedback } from '@/src/hooks/useCopyFeedback';
import { percentWithin, useDragResize } from '@/src/hooks/useDragResize';
import type { LanguageType, UserSettings } from '@/src/types';
import { CLOSING_LANGUAGES, SAMPLE_GHOST_CASE_NOTES, SAMPLE_JP_MIXED_CASE_NOTES, SAMPLE_NORMAL_CASE_NOTES, emailForLanguage, type SampleKind } from './data';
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

  // Output
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<ClosingCaseResult | null>(null);
  const [activeOutputTab, setActiveOutputTab] = useState<ClosingOutputTab>('customerEmail');
  const [activeEmailLang, setActiveEmailLang] = useState<ClosingLanguageCode>('EN');
  const [editableEmail, setEditableEmail] = useState('');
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

  // Show the email for the active language whenever the result or language changes
  useEffect(() => {
    if (result) {
      setEditableEmail(emailForLanguage(result, activeEmailLang));
      setEditableInternalNote(result.internalClosingNote);
    }
  }, [result, activeEmailLang]);

  // Case language first; KR only when it is the case language or was generated
  const orderedLanguageTabs = useMemo<ClosingLanguageCode[]>(() => {
    const others = CLOSING_LANGUAGES.filter(
      (l) => l !== effectiveCaseLanguage && (l !== 'KR' || Boolean(result?.closingEmailKR?.trim()))
    );
    return [effectiveCaseLanguage, ...others];
  }, [effectiveCaseLanguage, result]);

  // Signature name for the active email language
  const resolvedAgentName = useMemo(() => {
    const names = userSettings?.names;
    const target = activeEmailLang as LanguageType;
    if (names?.[target]?.trim()) return names[target]!.trim();
    if (names?.EN?.trim()) return names.EN.trim();
    return teamNameOf(userSettings);
  }, [userSettings, activeEmailLang]);

  const handleSelectLanguage = (option: ClosingLanguageOption) => {
    setCustomerLanguage(option);
    if (option === 'AUTO') {
      setActiveEmailLang(autoDetectedLang);
    } else {
      setActiveEmailLang(option);
    }
  };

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

    setIsGenerating(true);

    try {
      const res = await generateClosingCaseApi({
        caseNotes,
        closingType,
        customerLanguage,
        agentName: resolvedAgentName,
        userNamesByLanguage: userSettings?.names,
        lastContactDate: closingType === 'GHOST' && lastContactDate.trim() ? lastContactDate.trim() : undefined,
        instructions: closingInstructions.trim() || undefined,
        model: selectedModel,
      });

      const finalCaseLang: ClosingLanguageCode =
        customerLanguage !== 'AUTO' ? customerLanguage : res.detectedLanguage || effectiveCaseLanguage;
      setResult(res);
      setActiveEmailLang(finalCaseLang);
      setEditableEmail(emailForLanguage(res, finalCaseLang));
      setEditableInternalNote(res.internalClosingNote);
    } catch (err: any) {
      console.error('[ClosingCase] Generation failed:', err);
      toast.error(`Generation failed: ${err?.message || String(err)}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadSample = (kind: SampleKind) => {
    setResult(null);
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
            onSelect={handleSelectLanguage}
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
                setCaseNotes={setCaseNotes}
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
                onSelectEmailLanguage={(lang) => {
                  setActiveEmailLang(lang);
                  if (result) setEditableEmail(emailForLanguage(result, lang));
                }}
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
