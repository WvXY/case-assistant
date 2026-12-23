# Using the modules

For a hands-on introduction, [follow a workshop printing case](showcase.md) from the first report to the closing email. Start with three examples that need no Gemini key, or [browse the screenshot gallery](showcase.md#screenshots).

Use the sidebar or phone tabs to switch between eight tools. Press **Ctrl/⌘ + K** to find tools and actions by name or keyword. Use the arrow keys to move, Enter to choose, or Escape to dismiss. The sidebar collapses automatically on narrower desktops until you explicitly expand or collapse it.

## First-time tutorial

A seven-step tour opens the first time you use the app in a browser. It highlights the tools, the offline case sample, Quick Reply, the Gemini key and your signature, and you can use the app while it's open. Choose **Skip tour** or press Escape in the tour card to close it. To see it again, choose **Tutorial** in the sidebar or search for it with **Ctrl/⌘ + K**. **Reset local data** also brings it back.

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

## Understand Case

Paste the case history, or pull specific notes from another tool. Optionally enter a focus question and analyze. Select findings in **Cause & effect** or **Topology** to inspect the quoted evidence. **Timeline** shows dated events in your configured timezone. **Next steps** lists open questions and suggested actions. Copy the brief or send it to Quick Reply. Review the evidence before treating a conclusion as confirmed.

**View sample** opens a precomputed example without calling Gemini or changing your saved case. Choose **Back to my notes** to return.

## Quick Reply

Turns rough notes into a reply.

1. Under **Your notes**, write what you want to say. Bullet points, findings, and links are fine.
2. Optionally, paste the customer's email or thread you're replying to.
3. Optionally, open **Tone** and adjust **Directness** and **Empathy**.
4. Press **Generate** (⌘/Ctrl + Enter).

You get three lengths: **Concise**, **Default**, and **Extended**. They use the same tone settings and stream independently. Compare them or retry a single version without replacing the others. You also get an internal note (work done and next step) for your case tracker, which isn't sent to the customer.

Your last three results are kept under **History**.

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

Select checks individually or start with the Quick, Standard, or Detailed pack. Options include commitments, technical steps, brevity, and global readability. You can also select web fact checking or open the full Fact Checker. Checks run independently, so a failed check can be retried without losing other results. Each AI check uses a separate request.

Use the skill library to define your own review instructions. Optional rewrite guidance applies whenever that skill is selected, even before running its check. Review suggested edits before applying them.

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
3. Adjust **Tone and guardrails** or add closing instructions. Supply any applicable reopening policy explicitly; no deadline is assumed.
4. Generate.

The email is written in the customer's language, which is detected from the notes. Choose another email language to generate it on demand. Returning to a generated language restores your edits without another request. The last finished customer email is available to the Fact Checker within this browser tab. You also get a case summary (service, status, work done, documentation) and an English internal closing note for your case tracker.

## Escalation

Fills an escalation template from messy notes.

1. Choose a template. Built-ins: **Technical Consult**, **Bug Report**, **Incident Escalation**, **Chat Handover**, and **Urgent Consult**.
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

## Email Templates

Search or filter starters by language and stage. Fill fields in the preview, copy the message, or send it to Quick Reply or Draft Rewriter. You can create or edit templates using placeholders such as `{{Customer}}` and `{{Issue}}`. `{{Signature}}`, `{{Team}}`, and `{{Agent}}` use your settings. Use **Restore starters** to undo changes to built-ins while keeping your own templates.

Optimization sends the selected templates and any feedback to Gemini, not the values typed into the preview. Review suggestions for one template or a batch of up to eight and choose which changes to apply.

## Time converter

Use **Manual** for offline conversion. A region such as `America/New_York` adjusts for daylight saving time, while an offset such as `UTC+05:30` is fixed. The converter flags skipped or ambiguous times. In **Notes**, paste text with dated timestamps and explicit zones. Only choosing **Convert notes** sends the text to Gemini for timestamp extraction. Review the annotated preview before copying it.

## Moving text between modules

Results can be sent on to another module instead of copied and pasted. For example, send a Fact Checker result to Quick Reply or Draft Rewriter, or import a Quick Reply draft into the Fact Checker.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| ⌘/Ctrl + K | Search tools and actions (outside rich-text editors) |
| ⌘/Ctrl + B | Toggle the desktop sidebar (outside rich-text editors) |
| Alt + 1–8 | Understand Case, Quick Reply, Draft Rewriter, Chat Support, Closing Case, Escalation, Email Templates, Fact Checker |
| ⌘/Ctrl + Enter | Generate a reply in Quick Reply or Chat Support |
| ⌘/Ctrl + N | New draft or chat |
| ⌘/Ctrl + , | Open settings |
| ⌘/Ctrl + / | Show shortcuts |
| Esc | Close a dialog |
