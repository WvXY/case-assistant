import { useEffect, useState } from 'react';
import { ArrowRight, Copy, FileText, Network, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_CASE_NOTES, MAX_CASE_QUESTION } from '@/shared/caseAnalysis';
import { AIAnalyzingIndicator } from '@/src/components/AIAnalyzingIndicator';
import { EmptyState } from '@/src/components/EmptyState';
import { PageHeader } from '@/src/components/PageHeader';
import { MinimizeButton, PanelPair } from '@/src/components/PanelPair';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { escalationTimezoneOf } from '@/src/lib/customization';
import { understandCaseNotesApi } from '@/src/lib/gemini/caseAnalysis';
import type { UserSettings } from '@/src/types';
import { CaseReport } from './CaseReport';
import { sampleAnalysis, sampleNotes } from './sample';
import { appendNotes, caseBrief, emptySession, noteSources, sessionCodec } from './workspace';

interface CaseUnderstanderProps {
  selectedModel: string;
  userSettings: UserSettings;
  onTransferToQuickReply: (email: string, notes: string) => void;
}

const sample = { rawCaseNotes: sampleNotes, focusQuestion: 'Can we confirm the posters printed?', analysis: sampleAnalysis };

export function CaseUnderstander({ selectedModel, userSettings, onTransferToQuickReply }: CaseUnderstanderProps) {
  const [session, setSession] = usePersistentState('case_assistant_understand_case', emptySession, sessionCodec);
  const [preview, setPreview] = useState(false);
  const [request, setRequest] = useState<AbortController | null>(null);
  const { rawCaseNotes, focusQuestion, analysis } = preview ? sample : session;
  const brief = analysis ? caseBrief(analysis) : '';
  useEffect(() => () => request?.abort(), [request]);

  function pullFrom(key: string) {
    try {
      setSession(appendNotes(session, key, localStorage));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not read saved notes.');
    }
  }

  async function analyze() {
    if (preview || request || !rawCaseNotes.trim()) return;
    const controller = new AbortController();
    setRequest(controller);
    try {
      const result = await understandCaseNotesApi({ rawCaseNotes, focusQuestion, model: selectedModel }, controller.signal);
      if (!controller.signal.aborted) setSession({ rawCaseNotes, focusQuestion, analysis: result });
    } catch (error) {
      if (!controller.signal.aborted) toast.error(error instanceof Error ? error.message : 'Could not analyze this case.');
    } finally {
      if (!controller.signal.aborted) setRequest(null);
    }
  }

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief);
      toast.success('Case brief copied.');
    } catch {
      toast.error('Could not copy the brief. Check clipboard permissions.');
    }
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      <PageHeader title="Understand Case" description="Trace the issue, check the evidence and plan your next steps.">
        <Button variant="outline" data-tour="sample" disabled={!!request} onClick={() => setPreview(!preview)}>
          <FileText />{preview ? 'Back to my notes' : 'View sample'}
        </Button>
      </PageHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:flex-row lg:overflow-hidden">
        <PanelPair
          storageKey="case_assistant_understand_minimized_panel"
          sideBySideFrom={1024}
          left={{
            label: 'Case notes',
            revealOn: rawCaseNotes,
            content: (
              <section className="flex shrink-0 flex-col gap-3 overflow-y-auto rounded-xl border bg-card p-3 in-data-[layout-mode=compact]:gap-2 lg:w-[34%] lg:min-w-72">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <label htmlFor="case-notes" className="text-sm font-medium">{preview ? 'Sample notes' : 'Case notes'}</label>
                  <div className="flex items-center gap-1">
                    {!preview && <>
                      <select aria-label="Pull from saved notes" value="" disabled={!!request} onChange={e => pullFrom(e.target.value)}
                        className="h-8 w-28 cursor-pointer rounded-lg border bg-card px-2 text-xs disabled:opacity-50">
                        <option disabled value="">Pull from…</option>
                        {noteSources.map(source => <option key={source.key} value={source.key}>{source.label}</option>)}
                      </select>
                      <Button variant="ghost" size="icon-sm" aria-label="Clear notes and analysis" title="Clear notes and analysis"
                        disabled={!!request || (!rawCaseNotes && !focusQuestion)}
                        onClick={() => { if (window.confirm('Clear your case notes, question and analysis?')) setSession(emptySession); }}>
                        <Trash2 />
                      </Button>
                    </>}
                    <MinimizeButton />
                  </div>
                </div>
                <Textarea id="case-notes" className="min-h-40 flex-1 resize-y p-3 leading-relaxed md:text-sm lg:resize-none"
                  readOnly={preview || !!request} value={rawCaseNotes} maxLength={MAX_CASE_NOTES}
                  onChange={e => setSession({ ...session, rawCaseNotes: e.target.value, analysis: null })}
                  placeholder="Paste the conversation, observations and troubleshooting notes. Include timestamps and time zones when available." />
                <div className="space-y-1.5">
                  <label htmlFor="case-question" className="text-xs font-medium">Focus question <span className="text-muted-foreground">(optional)</span></label>
                  <Input id="case-question" value={focusQuestion} readOnly={preview || !!request} maxLength={MAX_CASE_QUESTION}
                    onChange={e => setSession({ ...session, focusQuestion: e.target.value, analysis: null })}
                    placeholder="What still needs to be verified?" />
                </div>
                {preview ? (
                  <p className="rounded-lg bg-brand-soft p-3 text-xs">Offline sample. Your saved notes are unchanged.</p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    <span className="text-xs text-muted-foreground">{rawCaseNotes.length.toLocaleString()} / {MAX_CASE_NOTES.toLocaleString()}</span>
                    {request ? (
                      <Button variant="outline" onClick={() => { request.abort(); setRequest(null); }}>Cancel</Button>
                    ) : (
                      <Button size="lg" onClick={analyze} disabled={!rawCaseNotes.trim()}><Sparkles />{analysis ? 'Analyze again' : 'Analyze case'}</Button>
                    )}
                  </div>
                )}
              </section>
            ),
          }}
          right={{
            label: 'Case analysis',
            revealOn: request || analysis,
            content: (
              <section className="flex min-h-64 min-w-0 shrink-0 flex-col rounded-xl border bg-card lg:min-h-0 lg:flex-1 lg:overflow-hidden">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b p-3 in-data-[layout-mode=compact]:py-2">
                  <h2 className="text-sm font-medium">{preview ? 'Sample analysis' : 'Case analysis'}</h2>
                  <div className="flex flex-wrap items-center gap-1">
                    {analysis && !request && <>
                      <Button variant="ghost" size="sm" onClick={copyBrief}><Copy />Copy brief</Button>
                      <Button size="sm" variant="outline" onClick={() => onTransferToQuickReply('', brief)}>Send to Quick Reply<ArrowRight /></Button>
                    </>}
                    <MinimizeButton />
                  </div>
                </div>
                {request ? (
                  <AIAnalyzingIndicator title="Analyzing your case" subtitle="Connecting findings to your notes and ordering events." />
                ) : analysis ? (
                  <CaseReport key={preview ? 'sample' : 'notes'} analysis={analysis} timezone={escalationTimezoneOf(userSettings)} />
                ) : (
                  <EmptyState icon={Network} title="See how the findings connect" description="Analyze your notes to explore a case map, an ordered timeline and evidence for each next step.">
                    <Button variant="outline" onClick={() => setPreview(true)}>Explore an offline sample<ArrowRight /></Button>
                  </EmptyState>
                )}
              </section>
            ),
          }}
        />
      </div>
    </div>
  );
}
