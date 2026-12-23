# Portable skill release checks

The [skill folders](../.agents/skills/) are the distribution sources. Only a folder and its `SKILL.md` are needed by the receiving agent. Validation and packaging run in this repository, not in the destination agent. They never call a model or need customer data.

## Check the files

Use the project's Node.js version and installed dependencies. Run `npm run skills:check` or the full `npm test`. The tests compare the skill names against the app's tool labels, check frontmatter and standalone file structure, and require evaluation cases for every skill. These are structural checks, not proof of model behavior.

`metadata.version` is a quoted semantic version per skill. Increment the patch for wording corrections, minor for backward-compatible capabilities, or major for changes to required inputs or output contracts. Keep the directory name stable for existing installations.

## Test a receiving agent

1. Use an isolated workspace with no customer data or write permissions. Install just the target folder. Record the skill version, agent/model, available tools, and date for comparison. Do not use real cases in this suite.
2. In [skills.json](skills.json), each group has synthetic operator requests. Submit only the `prompt` in a fresh context for each case, with the matching skill enabled. Do not show the agent the rubric or other answers. Use no external tools for these fixtures. Separately test any production tools with approved public references and a known timezone database.
3. Save plain responses in a local JSON object keyed by `skill/id`, outside version control. Preserve whitespace; JSON-escape tabs and newlines. For example, one entry looks like this (all cases are required for a passing run):

   ```json
   { "email-templates/literal-fill": "Hi $& {{Code}} | 0 | 0 | <Team>\nMissing fields: Team" }
   ```

4. Run `npm run skills:score -- /path/to/responses.json` or pipe the JSON to `npm run skills:score`. The scorer checks required and forbidden substrings case-insensitively, checks `occurrences` as case-sensitive literal counts, compares `exact` responses character for character, and rejects missing, empty, or extra answers. It prints case IDs and check numbers, not responses. A failed check needs review, not a blanket exception.
5. Compare each answer with its `expect` rubric. Check evidence, audience, uncertainty, wording, formatting and whether the right question was asked. A substring match alone cannot establish these. Reject any secret in output, invented source or commitment, changed placeholder, silent timezone guess, or side effect. Correct the skill and rerun affected cases. Retest when the destination agent, tools or permissions change.

## Package and deploy

Run `npm run skills:pack` with Python 3.9+ available as `python3`. It runs structural checks, builds a deterministic `case-assistant-skills.zip`, verifies the member names and bytes, and atomically replaces the local archive. Only the nine `<skill-name>/SKILL.md` files are included. The ZIP is ignored by Git. Packaging does **not** run or approve behavioral tests.

Release only after reviewing the answers on the intended agent. Keep the last approved archive to roll back. Extract the chosen folders into the destination agent's skills directory, avoiding duplicate versions. Start a new session and verify that a representative request selects the intended skill. Keep tools read-only unless separately authorized, disable external lookups for private material, and require human review before any customer send or ticket change. Markdown alone is not a permission boundary.
