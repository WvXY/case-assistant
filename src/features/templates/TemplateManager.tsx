import { useState } from 'react';
import { Mail, Pencil, Plus, RotateCcw, Search, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { CaseLanguage } from '@/shared/caseLanguage';
import type { EmailStage, EmailTemplate } from '@/shared/emailTemplates';
import { EmptyState } from '@/src/components/EmptyState';
import { PageHeader } from '@/src/components/PageHeader';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { newPresetId } from '@/src/lib/customization';
import { cn } from '@/src/lib/utils';
import type { UserSettings } from '@/src/types';
import { applySuggestions, EMAIL_TEMPLATES_KEY, loadTemplates, restoreStarters } from './library';
import { LANGUAGE_LABELS, STAGE_LABELS } from './starters';
import { TemplateEditor, TemplateSelect } from './TemplateEditor';
import { TemplateOptimizer } from './TemplateOptimizer';
import { TemplatePreview } from './TemplatePreview';

interface TemplateManagerProps {
  selectedModel: string;
  userSettings: UserSettings;
  onTransferToQuickReply: (email: string, notes: string) => void;
  onTransferToDraftRewriter: (text: string) => void;
}

export function TemplateManager({ selectedModel, userSettings, ...transfers }: TemplateManagerProps) {
  const [templates, setTemplates] = useState(loadTemplates);
  const preferred = userSettings.defaultLanguage;
  const [language, setLanguage] = useState<CaseLanguage | 'ALL'>(preferred && preferred !== 'AUTO' ? preferred : 'ALL');
  const [stage, setStage] = useState<EmailStage | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(() => templates.find(t =>
    (language === 'ALL' || language === t.language) && t.stage === userSettings.defaultType)?.id);
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [optimizing, setOptimizing] = useState<EmailTemplate[] | null>(null);

  const search = query.trim().toLowerCase();
  const visible = templates.filter(t => (language === 'ALL' || language === t.language) && (stage === 'ALL' || stage === t.stage) &&
    `${t.title} ${t.body} ${LANGUAGE_LABELS[t.language]} ${STAGE_LABELS[t.stage]}`.toLowerCase().includes(search));
  const active = visible.find(t => t.id === selectedId) ?? visible[0];

  function save(next: EmailTemplate[]) {
    try {
      localStorage.setItem(EMAIL_TEMPLATES_KEY, JSON.stringify(next));
    } catch {
      toast.error('Could not save templates. Check browser storage and try again.');
      return false;
    }
    setTemplates(next);
    return true;
  }

  function saveTemplate(template: EmailTemplate) {
    const next = templates.some(t => t.id === template.id)
      ? templates.map(t => t.id === template.id ? template : t) : [template, ...templates];
    if (!save(next)) return;
    setEditing(null);
    setSelectedId(template.id);
    setQuery('');
    if (language !== 'ALL') setLanguage(template.language);
    if (stage !== 'ALL') setStage(template.stage);
    toast.success('Template saved.');
  }

  function clearFilters() {
    setLanguage('ALL');
    setStage('ALL');
    setQuery('');
  }

  function reset() {
    if (!window.confirm('Restore deleted starters and discard edits to starters? Your own templates will be kept.')) return;
    if (save(restoreStarters(templates))) {
      clearFilters();
      toast.success('Starters restored.');
    }
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <PageHeader title="Email Templates" description="Personalize reusable replies from your local library.">
        <Button variant="ghost" onClick={reset}><RotateCcw />Restore starters</Button>
        <Button variant="outline" disabled={!templates.length} onClick={() => setOptimizing(templates)}>
          <Sparkles />Batch optimize
        </Button>
        <Button onClick={() => setEditing({ id: newPresetId(), title: '', body: '{{Signature}}',
          language: language === 'ALL' ? active?.language ?? 'EN' : language,
          stage: stage === 'ALL' ? userSettings.defaultType ?? 'INITIAL' : stage })}>
          <Plus />New template
        </Button>
      </PageHeader>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:flex-row lg:overflow-hidden">
        <aside className="flex shrink-0 flex-col overflow-hidden rounded-xl border bg-card lg:w-80 lg:shrink">
          <div className="space-y-2 border-b p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
              <Input type="search" className="pl-8" aria-label="Search templates" placeholder="Search titles and text"
                value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <TemplateSelect<CaseLanguage | 'ALL'> label="Filter language" labels={{ ALL: 'All languages', ...LANGUAGE_LABELS }} value={language} onChange={setLanguage} />
              <TemplateSelect<EmailStage | 'ALL'> label="Filter stage" labels={{ ALL: 'All stages', ...STAGE_LABELS }} value={stage} onChange={setStage} />
            </div>
          </div>
          <nav aria-label="Email templates" className="max-h-48 space-y-1 overflow-y-auto p-2 lg:max-h-none">
            {visible.map(t => (
              <button key={t.id} type="button" aria-pressed={t.id === active.id} onClick={() => setSelectedId(t.id)}
                className={cn('block w-full cursor-pointer rounded-lg p-3 text-left focus-visible:outline-ring in-data-[layout-mode=compact]:p-2',
                  t.id === active.id ? 'bg-brand-soft ring-1 ring-brand/30' : 'hover:bg-muted')}>
                <span className="block truncate text-sm font-medium">{t.title}</span>
                <span className="text-xs text-muted-foreground">{LANGUAGE_LABELS[t.language]} · {STAGE_LABELS[t.stage]}</span>
              </button>
            ))}
          </nav>
        </aside>

        {active ? (
          <section className="flex min-w-0 flex-1 flex-col rounded-xl border bg-card max-lg:flex-none lg:overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold wrap-anywhere">{active.title}</h2>
                <p className="text-xs text-muted-foreground">{LANGUAGE_LABELS[active.language]} · {STAGE_LABELS[active.stage]}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                <Button variant="outline" onClick={() => setOptimizing([active])}><Sparkles />Optimize</Button>
                <Button variant="ghost" onClick={() => setEditing(active)}><Pencil />Edit</Button>
                <Button variant="ghost" className="text-danger" onClick={() => {
                  if (window.confirm(`Delete “${active.title}”?`)) save(templates.filter(t => t.id !== active.id));
                }}><Trash2 />Delete</Button>
              </div>
            </div>
            <TemplatePreview key={`${active.id}:${active.language}:${active.body}`} template={active} userSettings={userSettings} {...transfers} />
          </section>
        ) : (
          <EmptyState icon={Mail} title={templates.length ? 'No matches' : 'No templates yet'}
            description={templates.length ? 'Try another search or clear the filters.' : 'Create a template or restore the starters.'}>
            {!!templates.length && <Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
          </EmptyState>
        )}
      </div>
      {editing && <TemplateEditor initial={editing} onSave={saveTemplate} onClose={() => setEditing(null)} />}
      {optimizing && <TemplateOptimizer templates={optimizing} model={selectedModel} onClose={() => setOptimizing(null)}
        onApply={approved => {
          if (save(applySuggestions(templates, approved))) {
            setOptimizing(null);
            setQuery('');
            toast.success('Approved changes saved.');
          }
        }} />}
    </div>
  );
}
