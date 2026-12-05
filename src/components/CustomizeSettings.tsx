import { useEffect, useState } from 'react';
import { Plus, Trash2, RotateCcw, ArrowUp, ArrowDown, Building2, Zap, BookOpen, FileStack, NotebookPen } from 'lucide-react';
import type { PresetItem, UserSettings } from '@/src/types';
import {
  DEFAULT_TEAM_NAME,
  DEFAULT_ESCALATION_TIMEZONE,
  DEFAULT_REWRITER_DIRECTIVES,
  DEFAULT_DOC_SCOPES,
  newPresetId,
} from '@/src/lib/customization';
import {
  loadTemplates,
  saveTemplates,
  onTemplatesChange,
  restoreDefaultTemplates,
  defaultTemplateFor,
  isModifiedDefault,
  BUILT_IN_TEMPLATES,
} from '@/src/lib/escalationTemplates';
import {
  CLOSING_NOTE_MARKER,
  DEFAULT_CLOSING_NOTE_TEMPLATE,
  DEFAULT_INTERNAL_NOTE_TEMPLATE,
  INTERNAL_NOTE_MARKER,
} from '@/shared/noteTemplates';
import { toast } from 'sonner';

interface CustomizeSettingsProps {
  userSettings: UserSettings;
  setUserSettings: (settings: UserSettings) => void;
}

const input =
  'w-full h-8 px-2 text-xs bg-white dark:bg-zinc-950 text-foreground border border-border rounded-lg focus:outline-none';
const smallBtn =
  'h-8 px-2.5 text-xs font-medium rounded-lg border border-border bg-card text-foreground hover:bg-highlight shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-default';
const iconBtn =
  'h-8 w-8 shrink-0 border border-border rounded-lg bg-card flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default';

const TIMEZONE_SUGGESTIONS = ['UTC', 'PT', 'PDT', 'PST', 'MT', 'CT', 'ET', 'GMT', 'BST', 'CET', 'IST', 'SGT', 'HKT', 'JST', 'KST', 'AEST'];

function SectionTitle({ icon: Icon, title, right }: { icon: typeof Zap; title: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border pb-1.5">
      <div className="flex items-center gap-2">
        <Icon className="w-3.5 h-3.5 text-brand" />
        <h3 className="text-xs font-semibold text-foreground">{title}</h3>
      </div>
      {right}
    </div>
  );
}

const sameList = (a: PresetItem[], b: PresetItem[]) =>
  a.length === b.length && a.every((x, i) => x.label === b[i].label && x.text === b[i].text);

/** Editable list of label + text presets, with reorder and reset to the defaults. */
function PresetListEditor({
  items,
  defaults,
  onChange,
  labelPlaceholder,
  textPlaceholder,
  noun,
}: {
  items: PresetItem[];
  defaults: PresetItem[];
  onChange: (next: PresetItem[] | undefined) => void;
  labelPlaceholder: string;
  textPlaceholder: string;
  noun: string;
}) {
  const isDefault = sameList(items, defaults);
  const updateOne = (id: string, patch: Partial<PresetItem>) => onChange(items.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const move = (i: number, dir: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <div className="p-3 border border-dashed border-border text-xs text-muted-foreground text-center rounded-lg">
          No {noun}s. Add one, or reset to the defaults.
        </div>
      )}
      {items.map((p, i) => (
        <div key={p.id} className="p-2.5 border border-border rounded-xl bg-muted dark:bg-zinc-800 space-y-1.5 shadow-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[12px] font-semibold text-muted-foreground w-4 shrink-0">{i + 1}</span>
            <input
              value={p.label}
              onChange={(e) => updateOne(p.id, { label: e.target.value })}
              placeholder={labelPlaceholder}
              aria-label={`${noun} ${i + 1} label`}
              className={`${input} font-medium`}
            />
            <button type="button" className={`${iconBtn} hover:bg-highlight`} disabled={i === 0} onClick={() => move(i, -1)} title="Move up" aria-label={`Move ${noun} ${i + 1} up`}>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button type="button" className={`${iconBtn} hover:bg-highlight`} disabled={i === items.length - 1} onClick={() => move(i, 1)} title="Move down" aria-label={`Move ${noun} ${i + 1} down`}>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              className={`${iconBtn} text-brand hover:bg-danger hover:text-white`}
              onClick={() => onChange(items.filter((x) => x.id !== p.id))}
              title={`Remove ${noun}`}
              aria-label={`Remove ${noun} ${i + 1}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="pl-5">
            <textarea
              value={p.text}
              onChange={(e) => updateOne(p.id, { text: e.target.value })}
              placeholder={textPlaceholder}
              aria-label={`${noun} ${i + 1} text`}
              rows={2}
              className="w-full p-2 text-xs bg-white dark:bg-zinc-950 text-foreground border border-border rounded-lg focus:outline-none resize-y"
            />
          </div>
        </div>
      ))}
      <div className="flex items-center gap-1.5">
        <button type="button" className={smallBtn} onClick={() => onChange([...items, { id: newPresetId(), label: '', text: '' }])}>
          <Plus className="w-3.5 h-3.5" />
          <span>Add {noun}</span>
        </button>
        <button
          type="button"
          className={smallBtn}
          disabled={isDefault}
          onClick={() => onChange(undefined)}
          title="Replace this list with the built-in defaults"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to defaults</span>
        </button>
      </div>
    </div>
  );
}

/** Editable note format below a fixed marker line, with reset to the default. */
function NoteTemplateEditor({
  label,
  description,
  marker,
  value,
  defaultValue,
  onChange,
  rows,
}: {
  label: string;
  description: string;
  marker: string;
  value: string | undefined;
  defaultValue: string;
  onChange: (next: string | undefined) => void;
  rows: number;
}) {
  const text = value ?? defaultValue;
  const isDefault = value === undefined || value.trim() === defaultValue.trim();
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground dark:text-zinc-200">{label}</span>
        <button
          type="button"
          className={smallBtn}
          disabled={isDefault}
          onClick={() => onChange(undefined)}
          title="Replace this format with the built-in default"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to default</span>
        </button>
      </div>
      <span className="text-[12px] text-muted-foreground block">{description}</span>
      <div className="border border-border rounded-lg overflow-hidden bg-white dark:bg-zinc-950">
        <div className="px-2 py-1 text-xs font-mono text-muted-foreground bg-muted dark:bg-zinc-800 border-b border-border select-none" title="This line is always added so the app can find the note">
          {marker}
        </div>
        <textarea
          value={text}
          onChange={(e) => onChange(e.target.value === defaultValue ? undefined : e.target.value)}
          placeholder={defaultValue}
          aria-label={label}
          rows={rows}
          spellCheck={false}
          className="w-full p-2 text-xs font-mono leading-relaxed bg-transparent text-foreground focus:outline-none resize-y block"
        />
      </div>
    </div>
  );
}

/** Settings → Customize: team name, timezone, and the editable preset lists. Defaults are the app's built-ins. */
export function CustomizeSettings({ userSettings, setUserSettings }: CustomizeSettingsProps) {
  const set = (patch: Partial<UserSettings>) => setUserSettings({ ...userSettings, ...patch });

  // Escalation templates live in their own storage and save immediately.
  const [templates, setTemplates] = useState(loadTemplates);
  useEffect(() => onTemplatesChange(() => setTemplates(loadTemplates())), []);
  const missingDefaults = BUILT_IN_TEMPLATES.filter((d) => !templates.some((t) => t.id === d.id)).length;
  const editedDefaults = templates.filter(isModifiedDefault).length;
  const ownTemplates = templates.filter((t) => !defaultTemplateFor(t)).length;

  const restoreTemplates = () => {
    const parts = [
      missingDefaults && `bring back ${missingDefaults} removed`,
      editedDefaults && `undo your edits to ${editedDefaults}`,
    ].filter(Boolean);
    if (!window.confirm(`Restore the default escalation templates? This will ${parts.join(' and ')} default template(s). Your own templates are kept.`)) return;
    saveTemplates(restoreDefaultTemplates(templates));
    toast.success('Default escalation templates restored.');
  };

  return (
    <div className="space-y-6">
      {/* Organization */}
      <section className="space-y-3">
        <SectionTitle icon={Building2} title="Organization" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-foreground dark:text-zinc-200">Team / brand name</span>
            <input
              value={userSettings.teamName || ''}
              onChange={(e) => set({ teamName: e.target.value })}
              placeholder={DEFAULT_TEAM_NAME}
              maxLength={120}
              className={input}
            />
            <span className="text-[12px] text-muted-foreground block">
              Used in signatures, greetings, and every AI prompt. Never translated. Empty uses "{DEFAULT_TEAM_NAME}".
            </span>
          </label>
          <label className="space-y-1 block">
            <span className="text-xs font-semibold text-foreground dark:text-zinc-200">Internal default timezone</span>
            <input
              value={userSettings.escalationTimezone || ''}
              onChange={(e) => set({ escalationTimezone: e.target.value })}
              placeholder={DEFAULT_ESCALATION_TIMEZONE}
              maxLength={40}
              list="escalation-tz-suggestions"
              className={`${input} font-mono`}
            />
            <datalist id="escalation-tz-suggestions">
              {TIMEZONE_SUGGESTIONS.map((tz) => <option key={tz} value={tz} />)}
            </datalist>
            <span className="text-[12px] text-muted-foreground block">
              When you fill an escalation template, every time in your notes is converted to this zone. Empty uses "{DEFAULT_ESCALATION_TIMEZONE}".
            </span>
          </label>
        </div>
      </section>

      {/* Internal note formats */}
      <section className="space-y-3">
        <SectionTitle icon={NotebookPen} title="Internal note formats" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          The layout the AI follows for internal notes. Write each field as <span className="font-mono">Label: &lt;what to write&gt;</span>.
          Notes are always written in English. The first line is fixed so the app can tell the note apart from the email. Empty uses the default.
        </p>
        <NoteTemplateEditor
          label="Quick Email internal note"
          description="Written under each Quick Email reply."
          marker={INTERNAL_NOTE_MARKER}
          value={userSettings.internalNoteTemplate}
          defaultValue={DEFAULT_INTERNAL_NOTE_TEMPLATE}
          onChange={(next) => set({ internalNoteTemplate: next })}
          rows={6}
        />
        <NoteTemplateEditor
          label="Closing Case closing note"
          description="Written with each closing email, for your case tracker."
          marker={CLOSING_NOTE_MARKER}
          value={userSettings.closingNoteTemplate}
          defaultValue={DEFAULT_CLOSING_NOTE_TEMPLATE}
          onChange={(next) => set({ closingNoteTemplate: next })}
          rows={12}
        />
      </section>

      {/* Escalation templates */}
      <section className="space-y-3">
        <SectionTitle
          icon={FileStack}
          title="Escalation templates"
          right={<span className="text-[12px] text-muted-foreground">{templates.length} templates</span>}
        />
        <p className="text-xs text-muted-foreground leading-relaxed">
          The built-in templates (Technical Consult, Bug Report, Incident Escalation) are your starting set. Edit, remove,
          or add templates on the Escalation page. Template changes save right away.
        </p>
        <ul className="text-xs text-muted-foreground space-y-0.5">
          <li>{BUILT_IN_TEMPLATES.length - missingDefaults} of {BUILT_IN_TEMPLATES.length} defaults kept{editedDefaults ? `, ${editedDefaults} edited` : ''}</li>
          <li>{ownTemplates} of your own</li>
        </ul>
        <button type="button" className={smallBtn} disabled={!missingDefaults && !editedDefaults} onClick={restoreTemplates}>
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restore default templates</span>
        </button>
      </section>

      {/* Rewriter directives */}
      <section className="space-y-3">
        <SectionTitle icon={Zap} title="Draft Rewriter instructions" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Buttons shown under "Instructions" in the Draft Rewriter. Selecting one adds its text to your notes.
        </p>
        <PresetListEditor
          items={userSettings.rewriterDirectives ?? DEFAULT_REWRITER_DIRECTIVES}
          defaults={DEFAULT_REWRITER_DIRECTIVES}
          onChange={(next) => set({ rewriterDirectives: next })}
          labelPlaceholder="Button label (e.g. Offer a workaround)"
          textPlaceholder="Instruction for the AI (e.g. Propose at least one workaround the customer can apply today)"
          noun="instruction"
        />
      </section>

      {/* Fact checker scopes */}
      <section className="space-y-3">
        <SectionTitle icon={BookOpen} title="Fact Checker sources" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          Options in the Fact Checker's "Check against" menu. The text tells the AI which documentation counts as a source.
          Products from the Products tab are always offered first.
        </p>
        <PresetListEditor
          items={userSettings.docScopes ?? DEFAULT_DOC_SCOPES}
          defaults={DEFAULT_DOC_SCOPES}
          onChange={(next) => set({ docScopes: next })}
          labelPlaceholder="Menu label (e.g. Our Internal Wiki)"
          textPlaceholder="Sources to check against (e.g. Acme API reference (docs.acme.com) and status page)"
          noun="source"
        />
      </section>
    </div>
  );
}
