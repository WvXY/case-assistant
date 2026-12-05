# Case Assistant

An AI workspace for support engineers. Paste your rough notes or a customer's email and get a reply that's ready to send, in English, Japanese, Traditional Chinese, Simplified Chinese, or Korean.

![Quick Reply turning rough notes and a customer's email into a ready-to-send reply and an internal case note](docs/images/quick-reply.png)

| Module | Use it to |
| --- | --- |
| **Quick Reply** | Turn quick notes (and optionally the customer's email) into three reply drafts in different tones, plus an internal case note. |
| **Draft Rewriter** | Rewrite a draft you already have with a chosen stance, and see how a given reader is likely to take it. |
| **Chat Support** | Write live-chat replies turn by turn, or pick from three short suggestions. |
| **Fact Checker** | Check each sentence of a draft against official documentation, look up a single claim, or write a cited email from notes. |
| **Closing Case** | Write a closing email (resolved, or closed for no response) and an internal closing note from the case history. |
| **Escalation** | Fill a consult, bug report, or incident template from messy notes, or use your own templates. |

Quick Reply and Draft Rewriter check each draft against your notes before you see it, and flag anything they had to correct or couldn't answer. Replies and closing emails can be scanned for AI-sounding phrasing and fixed in one click. Output is plain text, ready to paste into any ticketing system.

There's no login and no database: settings, products, templates, and history stay in your browser. Built with React, Vite, Express, and the Gemini API.

## Screenshots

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

You need Node.js 18 or later and a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000, then:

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
