import { useState } from 'react';
import { Library, Plus } from 'lucide-react';
import { MAX_RULE_LENGTH, ruleError } from '@/shared/draftSkills';
import { Button } from '@/src/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Textarea } from '@/src/components/ui/textarea';
import { BUILT_INS, MAX_CUSTOM, MAX_HINT, type DraftRule } from './library';
import type { DraftSkills } from './useDraftSkills';

const blank: DraftRule = { id: '', name: '', instructions: '', rewriteHint: '' };

export function SkillLibrary({ skills, saveRule }: Pick<DraftSkills, 'skills' | 'saveRule'>) {
  const rules = skills.filter((s): s is DraftRule => 'instructions' in s);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const full = rules.length >= BUILT_INS.length + MAX_CUSTOM;
  const builtIn = BUILT_INS.find((s) => s.id === form.id);

  function edit(rule: DraftRule) {
    setForm(rule);
    setError('');
  }

  function save() {
    const name = form.name.trim();
    const invalid = ruleError(form);
    if (invalid) return setError(invalid);
    if (skills.some((s) => s.id !== form.id && s.name.toLowerCase() === name.toLowerCase())) {
      return setError('Choose a different skill name.');
    }
    if (!form.id && full) return setError(`Remove a custom skill before adding another (limit ${MAX_CUSTOM}).`);
    const id = form.id || `custom-${crypto.randomUUID?.() ?? Date.now().toString(36)}`;
    saveRule(id, { id, name, instructions: form.instructions.trim(), rewriteHint: form.rewriteHint.trim() });
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (next) edit(full ? rules[0] : blank); setOpen(next); }}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}><Library />Library</DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Skill library</DialogTitle>
          <DialogDescription>Edit a writing check or create your own. Changes stay in this browser. New skills are selected automatically.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <select
            aria-label="Skill to edit"
            className="flex-1 min-w-0 h-8 rounded-lg border border-input bg-card px-2 text-xs"
            value={form.id}
            onChange={(e) => edit(rules.find((s) => s.id === e.target.value) ?? blank)}
          >
            <option value="" disabled={full}>New skill</option>
            {rules.map((rule) => <option key={rule.id} value={rule.id}>{rule.name}</option>)}
          </select>
          <Button variant="outline" disabled={full || !form.id} onClick={() => edit(blank)}><Plus />New</Button>
        </div>
        <form className="grid gap-3 text-xs" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <label className="grid gap-1.5">Name
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={60} placeholder="Next actions" />
          </label>
          <label className="grid gap-1.5">What should this skill check?
            <Textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} maxLength={MAX_RULE_LENGTH} rows={4}
              placeholder="Point out tasks that don't say who should act next or how to confirm completion." />
          </label>
          <label className="grid gap-1.5">Rewrite instruction (optional)
            <Textarea value={form.rewriteHint} onChange={(e) => setForm({ ...form, rewriteHint: e.target.value })} maxLength={MAX_HINT}
              placeholder="Group next steps by who will carry them out." />
            <span className="text-muted-foreground">Included in every rewrite while selected, even before running the check.</span>
          </label>
          {error && <p role="alert" className="text-danger">{error}</p>}
          <div className="flex flex-wrap gap-2 justify-end">
            {form.id && (
              <Button type="button" variant="ghost" className="mr-auto" onClick={() => {
                if (!window.confirm(builtIn ? 'Restore this skill to its default settings?' : 'Delete this custom skill?')) return;
                saveRule(form.id);
                setOpen(false);
              }}>{builtIn ? 'Reset to default' : 'Delete skill'}</Button>
            )}
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save skill</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
