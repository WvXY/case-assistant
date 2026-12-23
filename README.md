# Case Assistant

An AI workspace for support engineers. Paste your rough notes or a customer's email and get a reply that's ready to send, in English, Japanese, Traditional Chinese, Simplified Chinese, or Korean.

![Quick Reply turning rough notes and a customer's email into a ready-to-send reply and an internal case note](docs/images/quick-reply.png)

| Module | Use it to |
| --- | --- |
| **Understand Case** | Trace a case through its timeline, connected components, evidence, and next steps. |
| **Quick Reply** | Turn notes and an optional customer email into concise, default, and extended replies in the same tone, plus a separate case note. |
| **Draft Rewriter** | Rewrite an existing draft, check facts and commitments, or run your own review criteria. |
| **Chat Support** | Write live-chat replies turn by turn, or pick from three short suggestions. |
| **Fact Checker** | Check each sentence of a draft against official documentation, look up a single claim, or write a cited email from notes. |
| **Closing Case** | Write a closing email (resolved, or closed for no response) and an internal closing note from the case history. |
| **Escalation** | Fill a consult, bug report, or incident template from messy notes, or use your own templates. |
| **Email Templates** | Fill, edit, and optionally improve reusable replies in five languages. |

Press **Ctrl/⌘ + K** to search tools and actions. **Time converter** works offline for individual times and can also find timestamps in pasted notes using Gemini.

Quick Reply and Draft Rewriter check each draft against your notes before you see it, and flag anything they had to correct or couldn't answer. Replies and closing emails can be scanned for AI-sounding phrasing and fixed in one click. Output is plain text, ready to paste into any ticketing system.

There's no login and no database: settings, products, templates, and history stay in your browser. Built with React, Vite, Express, and the Gemini API.

## Use the workflows in another agent

Each workflow is also a standalone [Markdown agent skill](.agents/skills/). These instructions do not require the web app, Node.js, or a Gemini API key. Your agent supplies its own model and tools.

| Investigate | Write | Close, escalate, and reuse |
| --- | --- | --- |
| [Understand Case](.agents/skills/understand-case/SKILL.md) | [Quick Reply](.agents/skills/quick-reply/SKILL.md) | [Closing Case](.agents/skills/closing-case/SKILL.md) |
| [Fact Checker](.agents/skills/fact-checker/SKILL.md) | [Draft Rewriter](.agents/skills/draft-rewriter/SKILL.md) | [Escalation](.agents/skills/escalation/SKILL.md) |
| [Time Converter](.agents/skills/time-converter/SKILL.md) | [Chat Support](.agents/skills/chat-support/SKILL.md) | [Email Templates](.agents/skills/email-templates/SKILL.md) |

**Install one or all:** Copy the desired folders from `.agents/skills/` into the destination agent's skills directory. Keep the folder name and `SKILL.md` together, for example `.agents/skills/quick-reply/SKILL.md` in a workspace that discovers that location. For agents without skill discovery, attach the individual Markdown file or paste its instructions alongside your request.

**Try it:** “Use quick-reply to draft a concise email and an internal note. The customer asks whether yesterday's exports were delivered. New exports work again, but delivery of the earlier files is still unconfirmed.”

Supply sanitized context, signature, and preferences with the request. Skills cannot read the app's browser settings or history. Fact Checker needs accessible sources to verify a claim; regional time conversion needs reliable timezone rules. Each file explains what to do when evidence or tools are missing.

**Before team use:** Keep drafts in a private review channel and have a person approve customer-facing text. These Markdown instructions do not enforce tool permissions. See [testing and packaging the skills](evals/README.md) for the offline checks, sample requests, and release process.

## Screenshots

These examples show an earlier layout. For current controls, see [Using the modules](docs/modules.md).

**Draft Rewriter:** rewrite a draft with a preset style, fine-tune directness, empathy, and responsibility, and compare before and after.

![Draft Rewriter showing a rewritten draft next to the style controls](docs/images/draft-rewriter.png)

**Chat Support:** get three short reply options for the customer's latest chat message.

![Chat Support showing three reply options for a customer's chat message](docs/images/chat-support.png)

**Fact Checker:** check each claim in a draft against official documentation, with sources.

![Fact Checker showing findings for each claim in a draft](docs/images/fact-checker.png)

**Closing Case:** write the closing email and internal note from the case history.

![Closing Case showing a generated closing email](docs/images/closing-case.png)

**Escalation:** fill a consult, bug report, or incident template from messy notes.

![Escalation showing a filled Technical Consult template](docs/images/escalation.png)

## Quick start

Use Node.js 22.12 or later and a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. Try **Understand Case → View sample** without a key, or set up AI generation:

1. In **Settings → AI & Defaults**, paste your Gemini API key.
2. In **Settings → Products**, replace the sample Google Cloud products with the products you support.
3. In **Settings → Signatures**, enter your name for each language you reply in.

## Documentation

- [Using the modules](docs/modules.md): what each module does and how to get good results.
- [Settings](docs/settings.md): every in-app setting, and how products are used.
- [Deploying](docs/deployment.md): environment variables, production builds, access control, and where data goes.
- [Development](docs/development.md): project layout, the API, and where to change prompts and defaults.

## License

[MIT](LICENSE)
