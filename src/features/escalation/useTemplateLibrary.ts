import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { defaultTemplateFor, loadSelectedTemplateId, loadTemplates, newTemplateId, onTemplatesChange, saveSelectedTemplateId, saveTemplates, type EscalationTemplate } from '@/src/lib/escalationTemplates';

/** A template being created (id null) or edited. */
export type TemplateEditorState = { id: string | null; name: string; body: string } | null;

const EMPTY_TEMPLATE: EscalationTemplate = { id: '', name: 'Empty template', body: '' };

/** The saved escalation templates, the selected one, and save / delete / reset actions. */
export function useTemplateLibrary() {
  const [allTemplates, setAllTemplatesState] = useState<EscalationTemplate[]>(loadTemplates);
  const setAllTemplates = (update: (prev: EscalationTemplate[]) => EscalationTemplate[]) =>
    setAllTemplatesState((prev) => {
      const next = update(prev);
      saveTemplates(next);
      return next;
    });
  // Pick up edits made in Settings → Customize
  useEffect(() => onTemplatesChange(() => setAllTemplatesState(loadTemplates())), []);

  const [selectedId, setSelectedId] = useState<string>(loadSelectedTemplateId);
  const selectedTemplate = allTemplates.find((t) => t.id === selectedId) || allTemplates[0] || EMPTY_TEMPLATE;
  const selectedDefault = defaultTemplateFor(selectedTemplate);
  useEffect(() => saveSelectedTemplateId(selectedTemplate.id), [selectedTemplate.id]);

  const [editor, setEditor] = useState<TemplateEditorState>(null);

  const select = (id: string) => {
    setSelectedId(id);
    setEditor(null);
  };

  const saveEditor = () => {
    if (!editor) return;
    const name = editor.name.trim();
    if (!name) return toast.error('Give the template a name.');
    if (!editor.body.trim()) return toast.error('The template is empty.');
    if (allTemplates.some((t) => t.id !== editor.id && t.name.toLowerCase() === name.toLowerCase())) {
      return toast.error(`A template named "${name}" already exists.`);
    }
    if (editor.id) {
      setAllTemplates((prev) => prev.map((t) => (t.id === editor.id ? { ...t, name, body: editor.body } : t)));
      toast.success(`Saved "${name}".`);
    } else {
      const created = { id: newTemplateId(), name, body: editor.body };
      setAllTemplates((prev) => [...prev, created]);
      setSelectedId(created.id);
      toast.success(`Created "${name}".`);
    }
    setEditor(null);
  };

  const deleteSelected = () => {
    if (allTemplates.length <= 1) return toast.error('Keep at least one template.');
    const note = selectedDefault ? ' You can bring it back with Restore defaults in Settings → Customize.' : " This can't be undone.";
    if (!window.confirm(`Delete the template "${selectedTemplate.name}"?${note}`)) return;
    const remaining = allTemplates.filter((t) => t.id !== selectedTemplate.id);
    setAllTemplates(() => remaining);
    setSelectedId(remaining[0].id);
    toast.info(`Deleted "${selectedTemplate.name}".`);
  };

  const resetSelected = () => {
    if (!selectedDefault) return;
    if (!window.confirm(`Reset "${selectedTemplate.name}" to the default template? Your edits to it will be lost.`)) return;
    setAllTemplates((prev) =>
      prev.map((t) => (t.id === selectedDefault.id ? { id: t.id, name: selectedDefault.name, body: selectedDefault.body } : t))
    );
    toast.success(`Reset "${selectedDefault.name}" to the default.`);
  };

  return { allTemplates, selectedTemplate, select, editor, setEditor, saveEditor, deleteSelected, resetSelected };
}
