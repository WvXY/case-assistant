import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { TEMPLATE_LIMITS, type EmailTemplate, type TemplateSuggestion } from '@/shared/emailTemplates';
import { Button } from '@/src/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/src/components/ui/dialog';
import { Textarea } from '@/src/components/ui/textarea';
import { optimizeTemplatesApi } from '@/src/lib/gemini/templates';
import { LANGUAGE_LABELS } from './starters';

interface OptimizerProps {
  templates: EmailTemplate[];
  model: string;
  onApply: (approved: TemplateSuggestion[]) => void;
  onClose: () => void;
}

export function TemplateOptimizer({ templates, model, onApply, onClose }: OptimizerProps) {
  const [selected, setSelected] = useState<string[]>(templates.length === 1 ? [templates[0].id] : []);
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState<TemplateSuggestion[]>([]);
  const [approved, setApproved] = useState<string[]>([]);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  const targets = templates.filter(t => selected.includes(t.id));
  const reviewing = suggestions.length > 0;
  async function optimize() {
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError('');
    try {
      const changes = await optimizeTemplatesApi({ templates: targets, model, feedback: feedback.trim() }, controller.signal);
      setSuggestions(changes);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not optimize templates. Please retry.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{reviewing ? 'Review suggestions' : 'Optimize templates'}</DialogTitle>
          <DialogDescription>
            {reviewing ? 'Compare both versions. Only the suggestions you approve will be saved.'
              : 'Send the selected templates and optional feedback to AI. Preview edits and filled values stay here.'}
          </DialogDescription>
        </DialogHeader>
        {reviewing ? (
          <div className="space-y-4 overflow-y-auto">
            {targets.map(template => {
              const change = suggestions.find(s => s.id === template.id)!;
              return (
                <section key={template.id} className="space-y-3 rounded-lg border p-3 wrap-anywhere">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[template, change].map((version, index) => (
                      <div key={index} className="space-y-1">
                        <p className="text-xs text-muted-foreground">{index ? 'Suggested' : 'Original'}</p>
                        <h3 className="font-medium">{version.title}</h3>
                        <p className="whitespace-pre-wrap text-xs">{version.body}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">{change.summary}</p>
                  <label className="flex cursor-pointer items-center gap-2 font-medium">
                    <input type="checkbox" className="accent-brand" checked={approved.includes(template.id)}
                      onChange={e => setApproved(e.target.checked ? [...approved, template.id] : approved.filter(id => id !== template.id))} />
                    Approve changes to {template.title}
                  </label>
                </section>
              );
            })}
          </div>
        ) : (
          <fieldset disabled={pending} className="flex min-h-0 flex-col gap-3 overflow-y-auto">
            <legend className="mb-2 text-xs font-medium">Selected: {targets.length} / {TEMPLATE_LIMITS.batch}</legend>
            <div className="min-h-16 divide-y overflow-y-auto rounded-lg border">
              {templates.map(t => (
                <label key={t.id} className="flex cursor-pointer items-center gap-2 p-2 hover:bg-muted has-checked:bg-brand-soft">
                  <input type="checkbox" className="accent-brand" checked={selected.includes(t.id)}
                    disabled={targets.length >= TEMPLATE_LIMITS.batch && !selected.includes(t.id)}
                    onChange={e => setSelected(e.target.checked ? [...selected, t.id] : selected.filter(id => id !== t.id))} />
                  <span className="flex-1 wrap-anywhere">{t.title}</span>
                  <span className="text-xs text-muted-foreground">{LANGUAGE_LABELS[t.language]}</span>
                </label>
              ))}
            </div>
            <label className="grid gap-1 text-xs font-medium">
              What would you like to improve? (optional)
              <Textarea value={feedback} maxLength={TEMPLATE_LIMITS.feedback} onChange={e => setFeedback(e.target.value)} />
            </label>
            {error && <p role="alert" className="text-xs text-danger wrap-anywhere">{error}</p>}
          </fieldset>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{reviewing ? 'Discard' : 'Cancel'}</Button>
          {reviewing ? (
            <Button disabled={!approved.length} onClick={() => onApply(suggestions.filter(s => approved.includes(s.id)))}>
              Apply approved ({approved.length})
            </Button>
          ) : (
            <Button disabled={!targets.length || pending} onClick={optimize}>
              {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}{pending ? 'Optimizing…' : 'Generate suggestions'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
