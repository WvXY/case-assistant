import { MinimizeButton } from '@/src/components/PanelPair';
import { useState } from 'react';
import { CopyPlus, Edit3, Eye, EyeOff, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { isModifiedDefault, type EscalationTemplate } from '@/src/lib/escalationTemplates';
import { SMALL_BUTTON } from './data';
import type { TemplateEditorState } from './useTemplateLibrary';

interface TemplatePickerProps {
  allTemplates: EscalationTemplate[];
  selectedTemplate: EscalationTemplate;
  onSelect: (id: string) => void;
  editor: TemplateEditorState;
  setEditor: (editor: TemplateEditorState) => void;
  onSaveEditor: () => void;
  onDelete: () => void;
  onReset: () => void;
}

/** Template dropdown with view / edit / duplicate / reset / new / delete, and the inline editor. */
export function TemplatePicker({
  allTemplates,
  selectedTemplate,
  onSelect,
  editor,
  setEditor,
  onSaveEditor: saveEditor,
  onDelete: deleteTemplate,
  onReset: resetTemplate,
}: TemplatePickerProps) {
  const [showPreview, setShowPreview] = useState(false);
  const setSelectedId = onSelect;
  const startNewTemplate = () => setEditor({ id: null, name: '', body: '' });
  const startEditTemplate = () => setEditor({ id: selectedTemplate.id, name: selectedTemplate.name, body: selectedTemplate.body });
  const duplicateTemplate = () => setEditor({ id: null, name: `${selectedTemplate.name} (copy)`, body: selectedTemplate.body });

  return (
    <>
    <div className="shrink-0 px-3 py-3 border-b border-border space-y-2">
      <div className="flex items-center gap-2">
        <label htmlFor="escalation-template" className="text-sm font-medium shrink-0">
          Template
        </label>
        <select
          id="escalation-template"
          value={selectedTemplate.id}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setEditor(null);
          }}
          disabled={!!editor}
          className="flex-1 min-w-0 h-8 px-2 text-xs bg-card border border-input rounded-lg cursor-pointer disabled:opacity-50"
        >
          {allTemplates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}{isModifiedDefault(t) ? ' (edited)' : ''}
            </option>
          ))}
        </select>
        <MinimizeButton />
      </div>

      {!editor && (
        <div className="flex flex-wrap items-center gap-x-0 gap-y-1 sm:gap-x-1 max-sm:[&_button]:px-2">
          <Button variant="ghost" size="sm" onClick={() => setShowPreview((v) => !v)} aria-pressed={showPreview}>
            {showPreview ? <EyeOff /> : <Eye />}
            {showPreview ? 'Hide' : 'View'}
          </Button>
          <Button variant="ghost" size="sm" onClick={startEditTemplate}>
            <Edit3 />
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={duplicateTemplate}>
            <CopyPlus />
            Duplicate
          </Button>
          {isModifiedDefault(selectedTemplate) && (
            <Button variant="ghost" size="sm" onClick={resetTemplate} title="Undo your edits and go back to the default template">
              <RotateCcw />
              Reset
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={startNewTemplate}>
            <Plus />
            New
          </Button>
          {allTemplates.length > 1 && (
            <Button variant="ghost" size="icon-sm" className="ml-auto" onClick={deleteTemplate} title="Delete this template" aria-label="Delete this template">
              <Trash2 />
            </Button>
          )}
        </div>
      )}
    </div>

    {/* Template editor */}
    {editor && (
      <div className="shrink-0 p-2.5 bg-muted border-b border-border space-y-2">
        <div className="text-xs font-medium text-foreground">
          {editor.id ? 'Edit template' : 'New template'}
        </div>
        <input
          value={editor.name}
          onChange={(e) => setEditor({ ...editor, name: e.target.value })}
          placeholder="Template name (e.g. Billing Bug Report)"
          aria-label="Template name"
          autoFocus
          className="w-full h-8 px-2 text-xs font-medium bg-card text-foreground border border-border rounded-lg focus:outline-none"
        />
        <textarea
          value={editor.body}
          onChange={(e) => setEditor({ ...editor, body: e.target.value })}
          rows={10}
          aria-label="Template body"
          placeholder={'Write the structure to fill, using "Label:" lines and headings, e.g.\n\nTitle: \nProduct: \nSteps to reproduce:\n1. \nExpected result:\nActual result:'}
          className="w-full p-2 text-xs font-mono bg-card text-foreground border border-border rounded-lg focus:outline-none"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] text-muted-foreground">
            Leave values empty after each label. The AI fills what your notes cover and leaves the rest blank.
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setEditor(null)}
              className={`${SMALL_BUTTON} bg-card text-foreground hover:bg-accent`}
            >
              Cancel
            </button>
            <button
              onClick={saveEditor}
              className={`${SMALL_BUTTON} bg-primary text-primary-foreground`}
            >
              <Save className="w-3 h-3" />
              <span>Save Template</span>
            </button>
          </div>
        </div>
      </div>
    )}

    {/* Read-only preview */}
    {!editor && showPreview && (
      <div className="shrink-0 max-h-56 overflow-y-auto p-2.5 bg-muted border-b border-border">
        <pre className="text-xs font-mono whitespace-pre-wrap text-foreground dark:text-zinc-200">{selectedTemplate.body}</pre>
      </div>
    )}
    </>
  );
}
