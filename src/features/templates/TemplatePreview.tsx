import { useState } from 'react';
import { Copy, RotateCcw, Wand2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { EMAIL_FIELD, type EmailTemplate } from '@/shared/emailTemplates';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import type { UserSettings } from '@/src/types';
import { fillEmail } from './library';

interface PreviewProps {
  template: EmailTemplate;
  userSettings: UserSettings;
  onTransferToQuickReply: (email: string, notes: string) => void;
  onTransferToDraftRewriter: (text: string) => void;
}

export function TemplatePreview({ template, userSettings, onTransferToQuickReply, onTransferToDraftRewriter }: PreviewProps) {
  const [values, setValues] = useState(new Map<string, string>());
  const [edited, setEdited] = useState<string | null>(null);
  const { body, fields } = fillEmail(template, userSettings, values);
  const text = edited ?? body;
  const incomplete = !!text.match(EMAIL_FIELD);

  async function usePreview(action: 'copy' | 'reply' | 'rewrite') {
    if (incomplete && !window.confirm('This email still has unfilled placeholders. Continue anyway?')) return;
    try {
      if (action === 'reply') return onTransferToQuickReply('', text);
      if (action === 'rewrite') return onTransferToDraftRewriter(text);
      await navigator.clipboard.writeText(text);
      toast.success('Email copied.');
    } catch {
      toast.error('Could not move the email. Select and copy the preview manually.');
    }
  }

  return (
    <>
      <div className="flex flex-1 flex-col gap-3 p-4 in-data-[layout-mode=compact]:p-3">
        {fields.length > 0 && (
          <fieldset disabled={edited !== null} className="grid gap-2 sm:grid-cols-2 disabled:opacity-60">
            <legend className="sr-only">Placeholder values</legend>
            {fields.map(field => (
              <label key={field} className="grid min-w-0 gap-1 text-xs font-medium wrap-anywhere">
                {field}
                <Input value={values.get(field) ?? ''} maxLength={1000} onChange={e => setValues(new Map(values).set(field, e.target.value))} />
              </label>
            ))}
          </fieldset>
        )}
        <div className="flex flex-wrap items-center justify-between gap-1">
          <label htmlFor="template-preview" className="text-sm font-medium">Email preview</label>
          {edited !== null && (
            <Button size="sm" variant="ghost" onClick={() => setEdited(null)}><RotateCcw />Reset preview</Button>
          )}
        </div>
        <Textarea id="template-preview" value={text} className="min-h-56 flex-1 leading-relaxed md:text-sm"
          onChange={e => setEdited(e.target.value === body ? null : e.target.value)} />
        <p className="text-xs text-muted-foreground">
          {edited !== null ? 'Reset the preview to fill fields again.' : 'Fields and preview edits are temporary. They won’t change the template.'}
          {incomplete && <span className="ml-1 text-warn">Unfilled placeholders remain.</span>}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t p-3">
        <Button variant="outline" disabled={!text.trim()} onClick={() => usePreview('reply')}><Zap />Quick Reply</Button>
        <Button variant="outline" disabled={!text.trim()} onClick={() => usePreview('rewrite')}><Wand2 />Draft Rewriter</Button>
        <Button disabled={!text.trim()} onClick={() => usePreview('copy')}><Copy />Copy email</Button>
      </div>
    </>
  );
}
