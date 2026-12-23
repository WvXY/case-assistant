import { useLayoutEffect, useState } from 'react';
import { usePersistentState } from '@/src/hooks/usePersistentState';
import { docScopesOf, productsOf } from '@/src/lib/customization';
import { productsDocScope } from '@/src/lib/products';
import { factCheckTextApi } from '@/src/lib/gemini/factCheck';
import { analyzeDraftForRewrite } from '@/src/lib/gemini/draftRewrite';
import { auditDraftSkill } from '@/src/lib/gemini/skills';
import type { UserSettings } from '@/src/types';
import { CLIENT_PERSONAS, type ClientPersonaOption } from '../data';
import { createCheckRunner, factReport, type CheckState } from './checks';
import { DEFAULT_LIBRARY, LIBRARY_KEY, libraryCodec, listSkills, updateRule, type DraftRule, type DraftSkill } from './library';

export function useDraftSkills(draftText: string, model: string, settings?: UserSettings) {
  const [library, setLibrary] = usePersistentState(LIBRARY_KEY, DEFAULT_LIBRARY, libraryCodec);
  const [persona, setPersona] = useState(CLIENT_PERSONAS[0]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [results, setResults] = useState<Record<string, CheckState>>({});
  const [runner] = useState(() => createCheckRunner((id, state) => setResults((prev) => ({ ...prev, [id]: state }))));
  const skills = listSkills(library.edits);
  const selected = skills.filter((s) => library.selected.includes(s.id));
  const review = results.customer?.status === 'customer' ? results.customer.review : undefined;

  useLayoutEffect(() => {
    setResults({});
    setSuggestions([]);
    return runner.cancelAll;
  }, [draftText, model, runner]);

  function saveRule(id: string, next?: DraftRule) {
    runner.cancel(id);
    setResults(({ [id]: _, ...rest }) => rest);
    setLibrary((prev) => updateRule(prev, id, next));
  }

  function run(skill: DraftSkill, reader: ClientPersonaOption = persona) {
    if (!draftText.trim()) return;
    if (skill.id === 'customer') setSuggestions([]);
    return runner.run(skill.id, async (signal) => {
      if ('instructions' in skill) {
        const report = await auditDraftSkill({ draftText, name: skill.name, instructions: skill.instructions, model }, signal);
        return { status: 'audit', report };
      }
      if (skill.id === 'customer') {
        const review = await analyzeDraftForRewrite(draftText, model, reader.roleDescription, signal);
        return { status: 'customer', review };
      }
      const products = productsOf(settings);
      const domainContext = products.length ? productsDocScope(products) : docScopesOf(settings)[0]?.text;
      const result = await factCheckTextApi({ text: draftText, domainContext, strictOfficialOnly: true, model }, signal);
      return { status: 'audit', report: factReport(result) };
    });
  }

  return {
    library, setLibrary, saveRule, skills, selected, run, results, review, persona, setPersona, suggestions, setSuggestions,
    busy: Object.values(results).some((s) => s.status === 'running'),
    selectedBusy: selected.some((s) => results[s.id]?.status === 'running'),
  };
}

export type DraftSkills = ReturnType<typeof useDraftSkills>;
