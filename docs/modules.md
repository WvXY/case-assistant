# Using the modules

Case Assistant has six modules in the sidebar, grouped as **Write** (Quick Reply, Draft Rewriter, Chat Support) and **Review and close** (Fact Checker, Closing Case, Escalation). Each one keeps its input between visits, so you can switch modules without losing work.

All modules write plain text with no Markdown, so the result pastes cleanly into any ticketing system.

## Languages

Replies can be written in five languages, each with its own business etiquette and vocabulary:

| Code | Language |
| --- | --- |
| EN | English |
| JP | Japanese |
| TC | Traditional Chinese |
| SC | Simplified Chinese |
| KR | Korean |

Most modules default to **Auto**, which replies in the customer's language. Internal notes are always written in English. Your sign-off name for each language comes from **Settings → Signatures**.

## Quick Reply

Turns rough notes into a reply.

1. Under **Your notes**, write what you want to say. Bullet points, findings, and links are fine.
2. Optionally, paste the customer's email or thread you're replying to.
3. Optionally, open **Tone** and adjust **Directness** and **Empathy**.
4. Press **Generate** (⌘/Ctrl + Enter).

You get three versions, written side by side: **Direct**, **Balanced**, and **Empathetic**. The sliders set the Balanced version; the other two are pushed further in each direction. You also get an internal note (work done and next step) for your case tracker, which isn't sent to the customer.

Your last three results are kept under **Recent replies**.

### Draft check

Before a Quick Reply or Draft Rewriter result is shown as final, a second pass compares it with your notes and the customer's email:

- Claims your notes don't support are corrected, and each correction is listed under **Corrected to match your notes**.
- Customer questions the draft doesn't answer, and facts from your notes it left out, are listed under **Still needs your attention**.

If the check can't run, the draft is left unchanged and you're told to review it yourself.

### AI-pattern check

Quick Reply, Draft Rewriter, and Closing Case results show an **AI patterns** score from 0 (clean) to 100 (heavy AI patterns). The score comes from a rule-based detector, so it costs nothing and doesn't call the model. If phrases are flagged, one click rewrites only the flagged sentences and shows the new score.

## Draft Rewriter

Improves a draft you've already written.

1. Paste the draft under **Your draft**.
2. In **Style**, start from a preset, such as **Direct & Explicit Fix**, **Balanced Professional**, **Protective & Guarded (Unconfirmed)**, or **Sympathetic Rejection**.
3. Fine-tune with the **Directness**, **Empathy**, and **Responsibility** sliders. Responsibility controls how much the reply commits to, from admitting fault to staying non-committal.
4. Add quick directives (for example, "1-2-3 numbered resolution steps" or "Clear next update expectation") or type your own instructions.
5. Rewrite. The new version appears next to the original, with the [draft check](#draft-check) and [AI-pattern check](#ai-pattern-check). Use it to replace your draft and keep editing.

**Customer's view** reviews the draft before you send it: directness and sympathy scores, whether it's easy to follow, and what a chosen reader (a tech lead, an engineering executive, a security reviewer, or a business client) would want added or cut. You can add those requests to your instructions in one click.

The quick directives list can be edited in **Settings → Customize**.

## Chat Support

Writes live-chat replies.

1. Paste the customer's message, or try a sample chat.
2. Optionally, add notes on what you know or want to say.
3. Generate a reply, or use a quick stance: **Direct Solution**, **Ask Diagnostics**, **Hold 2-3m**, **De-escalate**, or **Wrap-up**.
4. Set the reply length: **Short**, **Balanced**, or **Steps**.

Replies use Google Search to look up technical details. **Reply options** suggests three short replies to choose from; add one to the conversation, copy it, or move it to your notes to edit.

Each chat is kept as a session you can rename, revisit, or delete. You can edit or delete messages, and copy the whole transcript.

## Fact Checker

Checks technical claims against official documentation, using Gemini with Google Search. Choose where to look under **Check against**: your products' documentation (**My Products**, the default when you've added products), or a documentation scope such as Kubernetes & Containers or Web, HTTP & Networking Standards. Scopes are edited in **Settings → Customize**.

It has four modes:

- **Check a draft.** Paste a draft, or import one from Quick Reply, Draft Rewriter, or Closing Case. Each sentence is marked **Verified**, **Needs a caveat**, **Contradicts docs**, or **No source found**, with a link to the source. You get a corrected version in your choice of citation format: footnotes, inline links, no links, or internal notes with the evidence for each sentence. Send it on to Quick Reply or Draft Rewriter.
- **Look up a claim.** Ask one question or check one claim, such as "what does HTTP 503 mean?", and get an answer with an official source. Copy it with the citation or add it to your draft.
- **Write from notes.** Turn bullet notes into an email backed by documentation.
- **Saved docs.** Documentation pages you've bookmarked from earlier lookups.

## Closing Case

Writes the closing email for a case.

1. Paste the case history: the customer's messages, your investigation, and what was done.
2. Choose the closing reason: **Resolved**, or **No response** (closed because the customer stopped replying). For no response, you can give the last contact date, or leave it blank to find it in the notes.
3. Optionally, add instructions, or click a suggestion such as **Thank customer** or **15-day reopen**.
4. Generate.

The email is written in the customer's language, which is detected from the notes. You can switch to another language afterward without generating again. You also get a case summary (service, status, work done, documentation) and an English internal closing note for your case tracker.

## Escalation

Fills an escalation template from messy notes.

1. Choose a template. Three come built in: **Technical Consult**, **Bug Report**, and **Incident Escalation**.
2. Paste your notes, logs, and links in any order.
3. Fill the template.

The AI keeps your template's structure exactly, puts each fact and link under the right label, converts every timestamp to one timezone, and leaves anything your notes don't cover blank. Copy the result, edit it, or download it as a text file.

The timezone is set in **Settings → Customize** (UTC unless you change it).

### Your own templates

You can edit, duplicate, or delete any template, including the built-in ones. To make one:

1. Click **New**, or **Duplicate** to start from an existing template.
2. Name it and write the structure as `Label:` lines and headings, leaving the values empty.
3. Save it. Templates are stored in your browser.

An edited built-in template shows **(edited)** and gets a **Reset** button. **Settings → Customize → Restore default templates** brings back built-in templates you deleted.

## Moving text between modules

Results can be sent on to another module instead of copied and pasted. For example, send a Fact Checker result to Quick Reply or Draft Rewriter, or import a Quick Reply draft into the Fact Checker.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| ⌘/Ctrl + Enter | Generate |
| ⌘/Ctrl + N | New draft or chat |
| ⌘/Ctrl + , | Open settings |
| ⌘/Ctrl + / | Show shortcuts |
| Esc | Close a dialog |
