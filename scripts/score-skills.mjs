import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Literal checks only. Keep the source, answers, and human review criteria out of logs. */
export function score(cases, answers) {
  const failures = [];
  const expected = new Set();
  for (const [skill, examples] of Object.entries(cases)) {
    for (const { id, exact, required = [], forbidden = [], occurrences = {} } of examples) {
      const key = `${skill}/${id}`;
      expected.add(key);
      const answer = answers?.[key];
      if (typeof answer !== 'string' || !answer.trim()) {
        failures.push(`${key}: missing or empty answer`);
        continue;
      }
      if (exact !== undefined && answer !== exact) failures.push(`${key}: exact output mismatch`);
      for (const [literal, count] of Object.entries(occurrences)) {
        if (answer.split(literal).length - 1 !== count) failures.push(`${key}: literal count mismatch`);
      }
      const folded = answer.toLowerCase();
      for (const [kind, phrases] of [['required', required], ['forbidden', forbidden]]) {
        phrases.forEach((phrase, index) => {
          if (folded.includes(phrase.toLowerCase()) !== (kind === 'required')) {
            failures.push(`${key}: ${kind} check ${index + 1} failed`);
          }
        });
      }
    }
  }
  if (Object.keys(answers ?? {}).some(key => !expected.has(key))) failures.push('Unexpected answer ID');
  return { count: expected.size, failures };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cases = JSON.parse(readFileSync(new URL('../evals/skills.json', import.meta.url), 'utf8'));
  try {
    const answers = JSON.parse(readFileSync(process.argv[2] ?? 0, 'utf8'));
    const { count, failures } = score(cases, answers);
    for (const failure of failures) console.error(failure);
    console.log(`${count} cases, ${failures.length} mechanical failure(s). Review each answer against its rubric.`);
    if (failures.length) process.exitCode = 1;
  } catch {
    console.error('Cannot read responses. Provide a JSON object keyed by skill/case-id, by file or stdin.');
    process.exitCode = 2;
  }
}
