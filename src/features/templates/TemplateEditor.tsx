import { useState } from 'react';
import { TEMPLATE_LIMITS, type EmailTemplate } from '@/shared/emailTemplates';
import { Button } from '@/src/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { LANGUAGE_LABELS, STAGE_LABELS } from './starters';

export function TemplateSelect<T extends string>({ label, labels, value, onChange }: {
  label: string;
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={e => onChange(e.target.value as T)}
      className="h-8 min-w-0 rounded-lg border border-input bg-card px-2 text-xs focus-visible:outline-ring">
      {Object.keys(labels).map(key => <option key={key} value={key}>{labels[key]}</option>)}
    </select>
  );
}

interface EditorProps {
  initial: EmailTemplate;
  onSave: (template: EmailTemplate) => void;
  onClose: () => void;
}

export function TemplateEditor({ initial, onSave, onClose }: EditorProps) {
  const [draft, setDraft] = useState(initial);
  const title = draft.title.trim();
  const body = draft.body.trim();
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{initial.title ? 'Edit template' : 'New template'}</DialogTitle>
          <DialogDescription>Save reusable wording in this browser. Fill in case details in the preview.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={e => {
          e.preventDefault();
          if (title && body) onSave({ ...draft, title, body });
        }}>
          <label className="grid gap-1.5 text-xs font-medium">
            Title
            <Input autoFocus required value={draft.title} maxLength={TEMPLATE_LIMITS.title}
              onChange={e => setDraft({ ...draft, title: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <TemplateSelect label="Template language" labels={LANGUAGE_LABELS} value={draft.language}
              onChange={language => setDraft({ ...draft, language })} />
            <TemplateSelect label="Template stage" labels={STAGE_LABELS} value={draft.stage}
              onChange={stage => setDraft({ ...draft, stage })} />
          </div>
          <label className="grid gap-1.5 text-xs font-medium">
            Email body
            <Textarea value={draft.body} required maxLength={TEMPLATE_LIMITS.body} className="min-h-52 leading-relaxed"
              onChange={e => setDraft({ ...draft, body: e.target.value })} />
            <span className="font-normal text-muted-foreground">
              Use {'{{Customer}}'} or any field name in double braces. {'{{Signature}}'}, {'{{Agent}}'} and {'{{Team}}'} use Settings.
            </span>
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!title || !body}>Save template</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
