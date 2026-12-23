import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { MinimizeButton } from '@/src/components/PanelPair';
import { Button } from '@/src/components/ui/button';
import { Segmented } from '@/src/components/ui/segmented';
import { CLIENT_PERSONAS } from './data';
import type { AssessmentTab } from './types';
import { ClientPerspective, type ClientPerspectiveProps } from './ClientPerspective';
import { ScoresView } from './ScoresView';
import { SkillLibrary } from './skills/SkillLibrary';
import { SkillReport } from './skills/SkillReport';
import { PACKS } from './skills/library';
import type { DraftSkills } from './skills/useDraftSkills';

interface AssessmentPanelProps {
  checks: DraftSkills;
  assessmentPanelWidth: number;
  draftText: string;
  isWideScreen: boolean;
  perspectiveProps: Omit<ClientPerspectiveProps, 'analysisResult'>;
  onAddNote: (note: string) => void;
  onApply: (text: string) => void;
  onUseStyle: (clarity: number, tone: number) => void;
  onRun: () => void;
  canRun: boolean;
}

export function AssessmentPanel({
  checks, assessmentPanelWidth, draftText, isWideScreen, perspectiveProps, onAddNote, onApply, onUseStyle, onRun, canRun,
}: AssessmentPanelProps) {
  const { library, setLibrary, skills, run, results, persona, setPersona } = checks;
  const [tab, setTab] = useState<AssessmentTab>('client');
  const { selected } = library;
  const pack = PACKS.find((p) => p.ids.length === selected.length && p.ids.every((id) => selected.includes(id)));
  const selectClass = 'flex-1 min-w-0 h-8 px-2 rounded-lg border border-input bg-card cursor-pointer text-xs';

  return (
    <div
      style={{ width: isWideScreen ? `${assessmentPanelWidth}px` : '100%' }}
      className="w-full shrink-0 xl:shrink xl:min-w-[260px] flex flex-col xl:h-full min-h-[360px] xl:min-h-0 bg-card border border-border rounded-xl shadow-sm overflow-hidden"
    >
      <div className="h-11 pl-3 pr-2 border-b border-border flex items-center gap-2 shrink-0">
        <h2 className="text-sm font-medium mr-auto">Review skills</h2>
        <SkillLibrary skills={skills} saveRule={checks.saveRule} />
        <MinimizeButton />
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto text-xs">
        <div className="space-y-2 p-3 in-data-[layout-mode=compact]:py-2">
          <div className="flex items-center gap-2">
            <select aria-label="Skill preset" className={selectClass} value={pack?.label ?? ''} onChange={(e) => {
              const next = PACKS.find((p) => p.label === e.target.value);
              if (next) setLibrary({ ...library, selected: next.ids });
            }}>
              <option value="" disabled>Custom selection</option>
              {PACKS.map((p) => <option key={p.label}>{p.label}</option>)}
            </select>
            <Button variant="outline" onClick={onRun} disabled={!canRun}>Run selected ({selected.length})</Button>
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-brand" checked={library.parallelRewrite}
              onChange={(e) => setLibrary({ ...library, parallelRewrite: e.target.checked })} />
            Start a rewrite at the same time
          </label>
          <p className="text-muted-foreground">Checks run independently. Add findings to notes for your next rewrite.</p>
        </div>
        {skills.map((skill) => {
          const { id, name } = skill;
          const enabled = selected.includes(id);
          const state = results[id];
          const running = state?.status === 'running';
          const review = state?.status === 'customer' && state.review;
          return (
            <section key={id} className="border-t border-border p-3 space-y-1.5 in-data-[layout-mode=compact]:py-2">
              <div className="flex items-center justify-between gap-1">
                <label className="flex items-center gap-2 font-medium min-w-0 [overflow-wrap:anywhere]" title={'instructions' in skill ? skill.instructions : name}>
                  <input type="checkbox" className="size-3.5 shrink-0 accent-brand" checked={enabled} disabled={enabled && selected.length === 1}
                    onChange={() => setLibrary({ ...library, selected: enabled ? selected.filter((s) => s !== id) : [...selected, id] })} />
                  {name}
                </label>
                <Button size="sm" variant="ghost" disabled={running || !draftText.trim()} aria-label={`Run ${name}`} onClick={() => run(skill)}>
                  {running ? <><Loader2 className="animate-spin" />Running</> : !state ? 'Run' : state.status === 'failed' ? 'Retry' : 'Rerun'}
                </Button>
              </div>
              {enabled && 'rewriteHint' in skill && skill.rewriteHint && <p className="text-muted-foreground [overflow-wrap:anywhere]">Rewrite: {skill.rewriteHint}</p>}
              {id === 'customer' && (
                <label className="flex items-center gap-2 text-muted-foreground">Read as
                  <select className={`${selectClass} text-foreground`} value={persona.id} onChange={(e) => {
                    const reader = CLIENT_PERSONAS.find((p) => p.id === e.target.value);
                    if (!reader) return;
                    setPersona(reader);
                    if (draftText.trim()) run(skill, reader);
                  }}>
                    {CLIENT_PERSONAS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </label>
              )}
              {state?.status === 'failed' && <p role="alert" className="text-danger">Check failed. Review your draft and AI settings, then retry.</p>}
              {state?.status === 'audit' && (
                <SkillReport report={state.report} draftText={draftText} onApply={onApply} onAddNote={(note) => onAddNote(`[${name}] ${note}`)} />
              )}
              {review && (
                <details open className="[overflow-wrap:anywhere]">
                  <summary className="cursor-pointer text-brand font-medium">Customer review</summary>
                  {review.clientPersona && <Segmented<AssessmentTab> aria-label="Review details" className="my-2" value={tab} onChange={setTab}
                    options={[{ value: 'client', label: 'Reaction' }, { value: 'scores', label: 'Scores' }]} />}
                  {tab === 'client' && review.clientPersona ? (
                    <ClientPerspective {...perspectiveProps} analysisResult={{ ...review, clientPersona: review.clientPersona }} />
                  ) : (
                    <>
                      <ScoresView analysisResult={review} selectedSuggestions={checks.suggestions} setSelectedSuggestions={checks.setSuggestions} />
                      <Button className="mt-2" size="sm" variant="outline" onClick={() => onUseStyle(review.clarityScore, review.toneScore)}>Use detected style</Button>
                    </>
                  )}
                </details>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
