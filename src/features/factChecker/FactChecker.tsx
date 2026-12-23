import { splitQuickReply } from '@/shared/quickReplyVariants';
import { MINIMIZED_PANEL_KEYS, PanelPair } from '@/src/components/PanelPair';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { docScopesOf, productsOf, teamNameOf } from '@/src/lib/customization';
import { productsDocScope } from '@/src/lib/products';
import { draftDocBackedEmailFromNotesApi, factCheckTextApi, findOfficialDocForClaimApi, type ClaimLookupResult, type FactCheckDocCitation, type FactCheckResult, type FactCheckSentenceItem } from '@/src/lib/gemini';
import { jsonCodec, usePersistentState } from '@/src/hooks/usePersistentState';
import { useCopyFeedback } from '@/src/hooks/useCopyFeedback';
import type { UserSettings } from '@/src/types';
import { ANY_OFFICIAL_SCOPE, DEFAULT_SAVED_DOCS, sampleFactCheckEmail, type SavedOfficialDoc } from './data';
import { summarizePreScan } from './preScan';
import { auditStats, filterSentences, formatAuditOutput, mergeClaimLookup, uniqueDocs } from './audit';
import type { ActiveToolMode, CitationOutputFormat, DomainPreset, LeftViewMode, RightTab, StatusFilter, WorkspaceSource } from './types';
import { ToolModeBar } from './ToolModeBar';
import { QuickClaimPanel } from './QuickClaimPanel';
import { NotesToEmailPanel } from './NotesToEmailPanel';
import { SavedDocsPanel } from './SavedDocsPanel';
import { InputColumn } from './InputColumn';
import { AuditColumn } from './AuditColumn';

export { sampleFactCheckEmail, SAMPLE_BULLET_NOTES } from './data';

interface FactCheckerProps {
  userSettings?: UserSettings;
  selectedModel: string;
  onTransferToQuickReply?: (emailText: string, replyText: string) => void;
  onTransferToDraftRewriter?: (draftText: string) => void;
}

const savedDocsCodec = jsonCodec<SavedOfficialDoc[]>();
const resultCodec = jsonCodec<FactCheckResult | null>();

/** Reads text another tool left in localStorage, for "pull from workspace". */
function readWorkspaceText(source: WorkspaceSource): { label: string; text: string } {
  const get = (key: string) => localStorage.getItem(key) || '';
  switch (source) {
    case 'quickReply': {
      let text = '';
      try {
        const history = JSON.parse(get('tsr_quick_history') || 'null');
        if (Array.isArray(history) && typeof history[0]?.outputEmail === 'string') {
          text = splitQuickReply(history[0].outputEmail).email;
        }
      } catch (_) {}
      return { label: 'Quick Reply', text: text || get('tsr_quick_notes') };
    }
    case 'rewriter':
      return { label: 'Draft Rewriter', text: get('draft_rewriter_text') };
    case 'closing':
      return { label: 'Closing Case', text: sessionStorage.getItem('case_assistant_closing_email') || '' };
    case 'escalation':
      return { label: 'Escalation', text: get('escalation_output') || get('escalation_raw_notes') };
  }
}

export function FactChecker({ selectedModel, userSettings, onTransferToQuickReply, onTransferToDraftRewriter }: FactCheckerProps) {
  const [inputText, setInputText] = usePersistentState('tsr_factcheck_input', '');
  const [result, setResult] = usePersistentState<FactCheckResult | null>('tsr_factcheck_result', null, resultCodec);
  const [savedDocs, setSavedDocs] = usePersistentState('tsr_saved_official_docs', DEFAULT_SAVED_DOCS, savedDocsCodec);

  // Documentation scope: products from Settings first, then the configured scopes
  const domainPresets = useMemo<DomainPreset[]>(() => {
    const products = productsOf(userSettings);
    const scopes = docScopesOf(userSettings).map((s) => ({ id: s.id, label: s.label, value: s.text }));
    const all = products.length ? [{ id: 'my-products', label: 'My Products', value: productsDocScope(products) }, ...scopes] : scopes;
    return all.length ? all : [{ id: 'any-official', label: 'Any Official Documentation', value: ANY_OFFICIAL_SCOPE }];
  }, [userSettings?.products, userSettings?.docScopes]); // eslint-disable-line react-hooks/exhaustive-deps
  const [domainContext, setDomainContext] = useState(() => domainPresets[0].value);
  const [strictOfficialOnly, setStrictOfficialOnly] = useState(true);
  const lookupOptions = { domainContext, strictOfficialOnly, model: selectedModel };

  // Modes and views
  const [activeToolMode, setActiveToolMode] = useState<ActiveToolMode>('AUDITOR');
  const [leftViewMode, setLeftViewMode] = useState<LeftViewMode>('editor');
  const [rightTab, setRightTab] = useState<RightTab>('sentences');
  const [citationFormat, setCitationFormat] = useState<CitationOutputFormat>('FOOTNOTES');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [selectedSentenceId, setSelectedSentenceId] = useState<number | null>(null);
  const [appliedSentenceIds, setAppliedSentenceIds] = useState<Record<number, boolean>>({});
  const { copied: copiedId, copy } = useCopyFeedback<string>();

  // Tools
  const [isChecking, setIsChecking] = useState(false);
  const [quickClaimQuery, setQuickClaimQuery] = useState('');
  const [isSearchingClaim, setIsSearchingClaim] = useState(false);
  const [claimResult, setClaimResult] = useState<ClaimLookupResult | null>(null);
  const [deepVerifyingSentenceId, setDeepVerifyingSentenceId] = useState<number | null>(null);
  const [bulletNotes, setBulletNotes] = useState('');
  const [isDraftingFromNotes, setIsDraftingFromNotes] = useState(false);

  // Derived
  const localPreScan = useMemo(() => summarizePreScan(inputText), [inputText]);
  const stats = useMemo(() => auditStats(result), [result]);
  const filteredSentences = useMemo(() => filterSentences(result, statusFilter), [result, statusFilter]);
  const allUniqueDocs = useMemo(() => uniqueDocs(result), [result]);
  const formattedOutputText = useMemo(
    () => formatAuditOutput(result, citationFormat, inputText, stats),
    [result, citationFormat, inputText, stats]
  );

  /** Shows the auditor with `text` in the editor. */
  const openInAuditor = (text: string) => {
    setResult(null);
    setInputText(text);
    setActiveToolMode('AUDITOR');
    setLeftViewMode('editor');
  };

  const latestInput = useRef(inputText);
  latestInput.current = inputText;
  const handleRunFactCheck = useCallback(
    async (overrideText?: string) => {
      const targetText = typeof overrideText === 'string' ? overrideText : inputText;
      if (!targetText.trim()) {
        toast.error('Please enter or paste your text/email to fact-check.');
        return;
      }
      setIsChecking(true);
      setAppliedSentenceIds({});
      const toastId = toast.loading('Checking your draft against official docs…');
      try {
        const auditResult = await factCheckTextApi({ text: targetText, domainContext, strictOfficialOnly, model: selectedModel });
        if (latestInput.current !== targetText) {
          toast.dismiss(toastId);
          return;
        }
        setResult(auditResult);
        setLeftViewMode('highlighted');
        setRightTab('sentences');
        setStatusFilter('ALL');
        toast.dismiss(toastId);
      } catch (error: any) {
        toast.error(error?.message || 'Failed to fact-check text.', { id: toastId });
      } finally {
        setIsChecking(false);
      }
    },
    [inputText, domainContext, strictOfficialOnly, selectedModel, setResult]
  );

  // Text sent here from another tool, optionally checked right away
  useEffect(() => {
    const handleLoadFactCheck = (e: Event) => {
      const detail = (e as CustomEvent<{ text?: string; autoRun?: boolean }>).detail;
      if (!detail?.text) return;
      openInAuditor(detail.text);
      if (detail.autoRun) handleRunFactCheck(detail.text);
    };
    window.addEventListener('tsr:load-fact-checker', handleLoadFactCheck);
    return () => window.removeEventListener('tsr:load-fact-checker', handleLoadFactCheck);
  }, [handleRunFactCheck]); // eslint-disable-line react-hooks/exhaustive-deps

  // A transfer queued before this tab was mounted
  useEffect(() => {
    try {
      if (localStorage.getItem('tsr_factcheck_pending_autorun') === 'true') {
        localStorage.removeItem('tsr_factcheck_pending_autorun');
        const savedInput = localStorage.getItem('tsr_factcheck_input') || '';
        if (savedInput.trim()) {
          setInputText(savedInput);
          handleRunFactCheck(savedInput);
        }
      }
    } catch (_) {}
  }, [handleRunFactCheck, setInputText]);

  const handleRunClaimLookup = async (queryToRun?: string) => {
    const claim = (typeof queryToRun === 'string' ? queryToRun : quickClaimQuery).trim();
    if (!claim) {
      toast.error('Enter a sentence, technical claim, or question to find its official doc.');
      return;
    }
    setIsSearchingClaim(true);
    const toastId = toast.loading('Searching official docs…');
    try {
      const lookup = await findOfficialDocForClaimApi({ claim, ...lookupOptions });
      setClaimResult(lookup);
      if (lookup.status === 'UNVERIFIED') toast.info('No official documentation found for this claim.', { id: toastId });
      else toast.dismiss(toastId);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to look up official doc.', { id: toastId });
    } finally {
      setIsSearchingClaim(false);
    }
  };

  /** Re-checks one sentence with a deeper single-claim search and merges the result in place. */
  const handleDeepVerifySingleSentence = async (item: FactCheckSentenceItem) => {
    setDeepVerifyingSentenceId(item.id);
    const toastId = toast.loading('Searching official docs…');
    try {
      const lookup = await findOfficialDocForClaimApi({ claim: item.originalSentence, ...lookupOptions });
      setResult((prev) => prev && { ...prev, sentences: prev.sentences.map((s) => (s.id === item.id ? mergeClaimLookup(s, lookup) : s)) });
      if (lookup.status === 'UNVERIFIED') toast.info(`No official documentation found for Sentence #${item.id}.`, { id: toastId });
      else toast.dismiss(toastId);
    } catch (err: any) {
      toast.error(err?.message || 'Deep verification failed.', { id: toastId });
    } finally {
      setDeepVerifyingSentenceId(null);
    }
  };

  const handleGenerateDocBackedEmailFromNotes = async () => {
    if (!bulletNotes.trim()) {
      toast.error('Please enter rough bullet points or technical notes first.');
      return;
    }
    setIsDraftingFromNotes(true);
    const toastId = toast.loading('Writing the email and checking it…');
    try {
      const generated = await draftDocBackedEmailFromNotesApi({ notes: bulletNotes, ...lookupOptions });
      setInputText(generated.draftedCleanEmail || generated.citedEmail);
      setResult({
        overallScore: generated.overallScore,
        detectedLanguage: generated.detectedLanguage,
        summary: generated.summary,
        sentences: generated.sentences,
        citedEmail: generated.citedEmail
      });
      setActiveToolMode('AUDITOR');
      setLeftViewMode('highlighted');
      setRightTab('sentences');
      toast.dismiss(toastId);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to generate doc-backed email.', { id: toastId });
    } finally {
      setIsDraftingFromNotes(false);
    }
  };

  const handlePullFromWorkspaceModule = (source: WorkspaceSource) => {
    try {
      const { label, text } = readWorkspaceText(source);
      if (!text.trim()) {
        toast.info(`No recent text found in ${label}.`);
        return;
      }
      openInAuditor(text);
    } catch (_) {
      toast.error('Could not read workspace storage.');
    }
  };

  const handleToggleSaveDoc = (doc: FactCheckDocCitation) => {
    setSavedDocs((prev) => {
      if (prev.some((d) => d.url === doc.url)) {
        toast.info('Removed from saved docs');
        return prev.filter((d) => d.url !== doc.url);
      }
      toast.success('Saved to your docs');
      let domain = doc.domain;
      if (!domain) {
        try {
          domain = new URL(doc.url).hostname;
        } catch {
          domain = '';
        }
      }
      return [
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: doc.title, url: doc.url, domain, snippet: doc.snippet || '', savedAt: Date.now() },
        ...prev
      ];
    });
  };

  /** Appends a numbered citation (and optionally a doc-backed sentence) to the draft. */
  const handleInsertDocCitationIntoDraft = (doc: { title: string; url: string; snippet?: string }, sentenceToAppend?: string) => {
    const refNum = (inputText.match(/\[\d+\]/g) || []).length + 1;
    const citationBlock = `[${refNum}] ${doc.title}\n${doc.url}`;
    const addition = sentenceToAppend ? `${sentenceToAppend} [${refNum}]\n\n${citationBlock}` : citationBlock;
    setInputText(inputText.trim() ? `${inputText.trim()}\n\n${addition}` : addition);
    toast.success(sentenceToAppend ? 'Added the sentence and source to your draft' : `Added source [${refNum}] to your draft`);
  };

  const handleLoadSample = () => {
    openInAuditor(sampleFactCheckEmail(teamNameOf(userSettings)));
  };

  const handleApplySentenceFix = (item: FactCheckSentenceItem) => {
    if (!item.suggestedRevision || !item.originalSentence) return;
    if (inputText.includes(item.originalSentence)) {
      setInputText(inputText.replace(item.originalSentence, item.suggestedRevision));
      setAppliedSentenceIds((prev) => ({ ...prev, [item.id]: true }));
      toast.success(`Sentence corrected`);
    } else {
      navigator.clipboard.writeText(item.suggestedRevision);
      toast.info('The original sentence has changed, so the suggestion was copied instead');
    }
  };

  /** Replaces every inaccurate or nuanced sentence in the editor with its revision (no citations). */
  const handleApplyOnlyFixesWithoutUrls = () => {
    if (!result?.sentences) return;
    let updated = inputText;
    const newlyApplied = { ...appliedSentenceIds };
    let count = 0;
    for (const s of result.sentences) {
      if (
        s.isMeaningful &&
        (s.status === 'INACCURATE' || s.status === 'NEEDS_NUANCE') &&
        s.suggestedRevision &&
        s.suggestedRevision !== s.originalSentence &&
        updated.includes(s.originalSentence)
      ) {
        updated = updated.replace(s.originalSentence, s.suggestedRevision);
        newlyApplied[s.id] = true;
        count++;
      }
    }
    if (count > 0) {
      setInputText(updated);
      setAppliedSentenceIds(newlyApplied);
      setLeftViewMode('editor');
      toast.success(`Corrected ${count} sentence(s)`);
    } else {
      toast.info('Nothing left to fix');
    }
  };

  const handleApplyAllFixesAndCitations = () => {
    if (!formattedOutputText) return;
    setInputText(formattedOutputText);
    setLeftViewMode('editor');
    toast.success('Draft replaced');
  };

  const handleCopyText = (text: string, id: string, label: string) => {
    if (text) copy(text, `${label} copied to clipboard!`, id);
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 min-w-0">
      <ToolModeBar
        setActiveToolMode={setActiveToolMode}
        activeToolMode={activeToolMode}
        savedDocs={savedDocs}
        handleLoadSample={handleLoadSample}
      />

      {activeToolMode === 'QUICK_CLAIM' && (
        <QuickClaimPanel
          setActiveToolMode={setActiveToolMode}
          quickClaimQuery={quickClaimQuery}
          setQuickClaimQuery={setQuickClaimQuery}
          isSearchingClaim={isSearchingClaim}
          handleRunClaimLookup={handleRunClaimLookup}
          claimResult={claimResult}
          handleCopyText={handleCopyText}
          handleInsertDocCitationIntoDraft={handleInsertDocCitationIntoDraft}
          handleToggleSaveDoc={handleToggleSaveDoc}
        />
      )}
      {activeToolMode === 'NOTES_TO_EMAIL' && (
        <NotesToEmailPanel
          setBulletNotes={setBulletNotes}
          setActiveToolMode={setActiveToolMode}
          bulletNotes={bulletNotes}
          handleGenerateDocBackedEmailFromNotes={handleGenerateDocBackedEmailFromNotes}
          isDraftingFromNotes={isDraftingFromNotes}
        />
      )}
      {activeToolMode === 'SAVED_DOCS' && (
        <SavedDocsPanel
          savedDocs={savedDocs}
          setActiveToolMode={setActiveToolMode}
          handleCopyText={handleCopyText}
          handleInsertDocCitationIntoDraft={handleInsertDocCitationIntoDraft}
          setSavedDocs={setSavedDocs}
        />
      )}

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden gap-3">
        <PanelPair
          storageKey={MINIMIZED_PANEL_KEYS.factChecker}
          sideBySideFrom={1024}
          left={{
            label: 'Your draft',
            revealOn: inputText,
            content: (
              <InputColumn
                handlePullFromWorkspaceModule={handlePullFromWorkspaceModule}
                setLeftViewMode={setLeftViewMode}
                leftViewMode={leftViewMode}
                localPreScan={localPreScan}
                result={result}
                inputText={inputText}
                setInputText={setInputText}
                setResult={setResult}
                domainContext={domainContext}
                setDomainContext={setDomainContext}
                domainPresets={domainPresets}
                strictOfficialOnly={strictOfficialOnly}
                setStrictOfficialOnly={setStrictOfficialOnly}
                setQuickClaimQuery={setQuickClaimQuery}
                setActiveToolMode={setActiveToolMode}
                handleRunClaimLookup={handleRunClaimLookup}
                selectedSentenceId={selectedSentenceId}
                setSelectedSentenceId={setSelectedSentenceId}
                setRightTab={setRightTab}
                setStatusFilter={setStatusFilter}
                onTransferToDraftRewriter={onTransferToDraftRewriter}
                handleRunFactCheck={handleRunFactCheck}
                isChecking={isChecking}
              />
            ),
          }}
          right={{
            label: 'Findings',
            revealOn: isChecking || selectedSentenceId,
            content: (
              <AuditColumn
                setRightTab={setRightTab}
                rightTab={rightTab}
                stats={stats}
                allUniqueDocs={allUniqueDocs}
                result={result}
                setStatusFilter={setStatusFilter}
                statusFilter={statusFilter}
                handleApplyOnlyFixesWithoutUrls={handleApplyOnlyFixesWithoutUrls}
                handleApplyAllFixesAndCitations={handleApplyAllFixesAndCitations}
                isChecking={isChecking}
                filteredSentences={filteredSentences}
                selectedSentenceId={selectedSentenceId}
                appliedSentenceIds={appliedSentenceIds}
                deepVerifyingSentenceId={deepVerifyingSentenceId}
                setSelectedSentenceId={setSelectedSentenceId}
                handleDeepVerifySingleSentence={handleDeepVerifySingleSentence}
                savedDocs={savedDocs}
                handleToggleSaveDoc={handleToggleSaveDoc}
                handleCopyText={handleCopyText}
                copiedId={copiedId}
                handleApplySentenceFix={handleApplySentenceFix}
                formattedOutputText={formattedOutputText}
                setCitationFormat={setCitationFormat}
                citationFormat={citationFormat}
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
