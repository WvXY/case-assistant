# Case Assistant

**[Production version](https://casestool.com/) (Googlers only)** — I use this site for my daily casework.

Turn a support thread into an evidence-backed case brief, a customer reply, and a separate internal note. Use the **web app** to work through a case, or take any of the **nine standalone Markdown skills** into another agent.

[Try the examples](docs/showcase.md) · [Screenshot gallery](docs/showcase.md#screenshots) · [Quick start](#quick-start) · [Agent skills](#portable-agent-skills)

[![Illustrated example: a test page printed at 09:15 UTC, but the original posters are still unconfirmed. Quick Reply keeps the operator's check separate from Mira's email.](docs/images/workshop-case.png)](docs/showcase.md#understand-case)

**Try the illustrated case without a key:** Open **Understand Case → View sample**. Select **Test page printed**, then **Posters unconfirmed**. The printer is working again, but is Mira’s order ready to collect?

## Quick start

With Node.js 22.12 or newer, run these commands in the project directory:

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). A short tutorial opens on your first visit; replay it anytime from **Tutorial** in the sidebar. The built-in case sample, [template previews](docs/showcase.md#email-templates), and [manual time conversion](docs/showcase.md#time-converter) work without a Gemini API key.

For AI features, add a [Gemini API key](https://aistudio.google.com/apikey) in **Settings → AI & Defaults** and select **Save**. A deployment can also supply a server key. Set your products and documentation sources in **Settings → Products** and your sign-off in **Signatures**.

The app supports **English, Japanese, Traditional Chinese, Simplified Chinese, and Korean**. Write your notes in English and reply in the customer’s language: see the [Japanese](docs/showcase.md#english-notes-japanese-email) and [Chinese](docs/showcase.md#english-notes-chinese-email) examples. Review customer-facing text before copying it into a ticket.

## Explore the workspace

| Tool | What to try | Shortcut |
| --- | --- | --- |
| [Understand Case](docs/showcase.md#understand-case) | Trace a timeline from a finding back to the original notes. | `Alt+1` |
| [Quick Reply](docs/showcase.md#quick-reply) | Compare concise, default, and extended replies in the same tone. | `Alt+2` |
| [Draft Rewriter](docs/showcase.md#draft-rewriter) | Flag a guarantee you can’t support and rewrite it. | `Alt+3` |
| [Chat Support](docs/showcase.md#chat-support) | Choose between a direct answer, a diagnostic question, and a hold. | `Alt+4` |
| [Closing Case](docs/showcase.md#closing-case) | Compare a confirmed resolution with a no-response closure. | `Alt+5` |
| [Escalation](docs/showcase.md#escalation) | Hand off the case with the next action and owner clearly identified. | `Alt+6` |
| [Email Templates](docs/showcase.md#email-templates) | Fill the **Share progress** starter without changing the saved template. | `Alt+7` |
| [Fact Checker](docs/showcase.md#fact-checker) | Check an HTTP claim against an official reference. | `Alt+8` |

Press **Ctrl/⌘ + K** to search tools and actions. **Time converter** opens over your current tab. Quick Reply and Draft Rewriter check generated drafts against the source notes; Fact Checker handles public documentation claims.

### Tab themes

[![Default tab themes in light and dark: Understand Case in Indigo, Fact Checker in Emerald, Quick Reply in Ocean, Draft Rewriter in Violet, Chat Support in Lagoon, Closing Case in Amber, Escalation in Rose, and Email Templates in Orchid.](docs/images/tab-themes.png)](docs/settings.md#appearance)

In **Settings → Appearance**, choose **Per tab** to assign colors individually or **One color** to use a shared accent without losing your choices. Pick **Workspace** for any tab that should follow the global color. Select **Save changes** to keep your preferences in this browser.

### Screenshots

Both use the workshop case. [See every tool](docs/showcase.md#screenshots) or [follow the walkthrough](docs/showcase.md#understand-case).

**Catch a promise you can't keep.** The rewrite keeps the update deadline and drops the guarantee.

[![Draft Rewriter: the original two sentences beside a rewrite without the guarantee](docs/images/showcase/draft-rewriter.webp)](docs/showcase.md#draft-rewriter)

**Keep the customer email and the internal note apart.** Each has its own copy button.

[![Quick Reply: a customer email above a separate internal note](docs/images/showcase/quick-reply.webp)](docs/showcase.md#quick-reply)

## Portable agent skills

Each workflow is a self-contained `SKILL.md`. Copy a folder from [the skill library](.agents/skills/) into your agent's skills directory, keeping the folder name and file together. If your agent doesn't discover skills, attach the Markdown file to your request. These instructions don't require this app, Node.js, or a Gemini key. The receiving agent supplies its own model and tools.

| Investigate | Write | Close, escalate, and reuse |
| --- | --- | --- |
| [Understand Case](.agents/skills/understand-case/SKILL.md) | [Quick Reply](.agents/skills/quick-reply/SKILL.md) | [Closing Case](.agents/skills/closing-case/SKILL.md) |
| [Fact Checker](.agents/skills/fact-checker/SKILL.md) | [Draft Rewriter](.agents/skills/draft-rewriter/SKILL.md) | [Escalation](.agents/skills/escalation/SKILL.md) |
| [Time Converter](.agents/skills/time-converter/SKILL.md) | [Chat Support](.agents/skills/chat-support/SKILL.md) | [Email Templates](.agents/skills/email-templates/SKILL.md) |

**Example request:**

```text
Use quick-reply. Write one concise email to Mira and a separate internal note.
A test page printed after the queue resumed. The original poster jobs are still
unconfirmed. The operator needs to check the completed jobs. No pickup ETA.
```

See the [example reply and internal note](docs/showcase.md#quick-reply) or the [testing and packaging guide](evals/README.md). Skills don't inherit browser settings or enforce tool permissions. Fact checking needs accessible sources; regional time conversion needs reliable timezone rules.

## Privacy and deployment

There is no built-in login or database. The browser stores settings, the user's key, and work history. AI actions send relevant content through the app server to Gemini; some tools also use Google Search. Use sanitized examples, not secrets or confidential customer data. **Restrict access before configuring a shared server key.** See [access control and data flow](docs/deployment.md#access-control).

## Documentation

[Docs home](docs/README.md) · [Showcase and screenshots](docs/showcase.md) · [Using the modules](docs/modules.md) · [Settings](docs/settings.md) · [Deployment](docs/deployment.md) · [Development](docs/development.md) · [MIT license](LICENSE)
