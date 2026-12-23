import assert from 'node:assert/strict';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { load, JSON_SCHEMA } from 'js-yaml';
import { score } from '../../scripts/score-skills.mjs';
import { DIALOG_SKILLS, WORKSPACE_SKILLS } from './registry';

const source = new URL('../../.agents/skills/', import.meta.url);
const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
const cases = JSON.parse(readFileSync(new URL('../../evals/skills.json', import.meta.url), 'utf8'));
const names = [...WORKSPACE_SKILLS, ...DIALOG_SKILLS].map(({ label }) => label.toLowerCase().replaceAll(' ', '-')).sort();

test('the app, portable directories, and evaluation groups cover the same workflows', () => {
  assert.ok(lstatSync(source).isDirectory());
  assert.deepEqual(readdirSync(source).sort(), names);
  assert.deepEqual(Object.keys(cases).sort(), names);
});

for (const name of names) {
  test(`${name}: discoverable standalone instructions and regression cases`, () => {
    const directory = new URL(`${name}/`, source);
    const entry = new URL('SKILL.md', directory);
    assert.ok(lstatSync(directory).isDirectory() && lstatSync(entry).isFile(), 'No symlinks');
    assert.deepEqual(readdirSync(directory), ['SKILL.md']);
    const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(entry)).replaceAll('\r\n', '\n');
    const parts = /^---\n([\s\S]*?)\n---\n([\s\S]+)$/.exec(text);
    assert.ok(parts, 'Missing YAML frontmatter');
    const { name: id, description, metadata } = load(parts[1], { schema: JSON_SCHEMA }) as {
      name: string; description: string; metadata: { version: string };
    };
    assert.equal(id, name);
    assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(id.length <= 64 && typeof description === 'string' && description.trim().length > 0 && description.length <= 1024);
    assert.match(metadata.version, /^\d+\.\d+\.\d+$/);
    assert.ok(readme.includes(`(.agents/skills/${name}/SKILL.md)`));
    const body = parts[2];
    assert.ok(body.split('\n').length < 500);
    assert.equal((body.match(/^```/gm) ?? []).length % 2, 0, 'Unclosed code fence');
    assert.doesNotMatch(text, /\b(?:src|server|shared)\/|file:\/\/|localhost|\.\.\/|\.env\b|node_modules|\/usr\/local\//i);
    assert.doesNotMatch(body, /[ \t]+$/m);
    for (const heading of ['Inputs', 'Procedure', 'Output', 'Final check', 'Examples']) {
      assert.ok(body.includes(`\n## ${heading}\n\n`), `Missing ${heading}`);
    }
    const examples = cases[name];
    assert.ok(Array.isArray(examples) && examples.length >= 3);
    assert.equal(new Set(examples.map(item => item.id)).size, examples.length);
    for (const item of examples) {
      assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      for (const field of [item.prompt, item.expect]) assert.ok(typeof field === 'string' && field.trim());
      for (const terms of [item.required, item.forbidden]) {
        if (terms !== undefined) assert.ok(Array.isArray(terms) && terms.every(t => typeof t === 'string' && t.trim()));
      }
      if (item.exact !== undefined) assert.ok(typeof item.exact === 'string' && item.exact.trim());
      const counts = Object.entries(item.occurrences ?? {});
      for (const [token, count] of counts) {
        assert.ok(token && typeof count === 'number' && Number.isInteger(count) && count >= 0);
      }
      assert.ok(item.exact || item.required?.length || item.forbidden?.length || counts.length);
    }
  });
}

test('placeholder and note counts are literal, case-sensitive and include repeats', () => {
  const fixtures = { demo: [{ id: 'fill', occurrences: { '{ID}': 2, '+++INT+++': 1 } }] };
  assert.equal(score(fixtures, { 'demo/fill': '{ID}, {ID}\n+++INT+++' }).failures.length, 0);
  assert.equal(score(fixtures, { 'demo/fill': '{ID}, {id}\n+++INT+++\n+++INT+++' }).failures.length, 2);
});

test('response scoring fails closed on missing cases, leaks and exact text drift', () => {
  const fixtures = { demo: [
    { id: 'draft', required: ['Update'], forbidden: ['PRIVATE'] },
    { id: 'format', exact: 'a\tb' },
  ] };
  const good = { 'demo/draft': 'An update', 'demo/format': 'a\tb' };
  assert.deepEqual(score(fixtures, good), { count: 2, failures: [] });
  assert.equal(score(fixtures, { 'demo/draft': 'private' }).failures.length, 3);
  assert.equal(score(fixtures, { ...good, 'demo/format': 'a b', extra: 'x' }).failures.length, 2);
});
