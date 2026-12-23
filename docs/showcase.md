# Case Assistant showcase

**Can Mira pick up the posters for her workshop?** The operator printed a test page, but Mira needs the original jobs. This fictional case shows how to move from evidence to a useful answer without promising more than you know.

[Try without a key](#understand-case) · [Write a reply](#quick-reply) · [Check a claim](#fact-checker) · [Screenshots](#screenshots) · [README](../README.md)

![Illustration of the workshop case: a successful test page is not confirmation of the original jobs.](images/workshop-case.png)

The first three examples need **no API key**. The remaining app actions use Gemini. Their sample outputs are illustrative, not recorded model responses. Mira, the update deadline, and the two possible endings are fictional additions to the built-in sample.

## Understand Case

**No key · Alt+1 → View sample**

The sample opens a precomputed analysis without changing your saved case notes. These are the original notes:

```text
Workshop notes • 8 April 2025 • all times UTC
09:00 — The print queue was paused while paper was replaced.
09:10 — New poster jobs are waiting in the queue. The workshop cannot hand out posters.
09:15 — The operator resumed the queue. A test page printed.
09:20 — The operator still needs to check whether the waiting posters printed.
```

1. In **Cause & effect**, select **Queue paused**. Its role is a possible cause, not a confirmed root cause.
2. Open **Timeline** and compare the 09:15 test with the 09:20 follow-up. The timeline uses your configured timezone.
3. Open **Next steps**. The operator needs to match completed jobs to the posters waiting at 09:10 UTC and check what participants can collect.

The summary in **Copy brief** reads:

> A test page printed after the operator resumed the paused queue. Delivery of the original posters is still unconfirmed.

To continue, choose **Send to Quick Reply**. This puts the brief in Quick Reply's notes; it does not email the customer. Copy any existing Quick Reply draft elsewhere first, since the transfer replaces its input fields. To leave the sample without transferring anything, choose **Back to my notes**.

## Email Templates

**No key · Alt+7 → English → Update → Share progress**

Fill these three fields. The signature is supplied by your settings. Preview changes leave the saved starter untouched.

| Field | Value |
| --- | --- |
| `Customer` | Mira |
| `Finding` | The test page printed, but we haven’t confirmed whether the original posters printed. |
| `Next step` | check the original jobs against the completed print list |

**Email preview** with the default team name and no personal signature:

```text
Hello Mira,

Here’s what we’ve learned so far:
The test page printed, but we haven’t confirmed whether the original posters printed.

Our next step is to check the original jobs against the completed print list. Thank you for your patience.

Best regards,
Customer Support
```

Change **Customer** to another name to reuse the same wording. If you've edited the body directly, select **Reset preview** to enable the fields again. **Optimize** and **Batch optimize** are separate AI actions.

## Time converter

**No key · Ctrl/⌘ + K → Time converter → Manual**

The Tokyo team needs the time of the last observation. Enter `UTC` in **From**, `Asia/Tokyo` in **Convert to**, `2025-04-08` as the date and `09:20` as the time.

```text
2025-04-08 09:20 UTC → 2025-04-08 18:20 Asia/Tokyo (UTC+09:00)
```

**Try an ambiguous time:** Set **From** to `America/New_York`, **Convert to** to `UTC`, and enter `2025-11-02 01:15`. The clock rolled back that night. Both `05:15 UTC` and `06:15 UTC` are possible. Check the original offset before adding either to a handover.

## Quick Reply

**Gemini · Alt+2 → Generate replies → Compare all**

Select **Add the customer's email** and paste:

```text
Hi, the workshop starts soon. Can I collect the posters now, or should I wait?
Mira
```

Use the transferred brief or paste this into **Your notes**:

```text
The queue resumed at 09:15 UTC and a test page printed.
The operator still needs to check the original poster jobs from 09:10 UTC.
Ask Mira to wait for confirmation. No pickup time has been confirmed.
```

Compare these example reply bodies. Length changes, but the answer and the uncertainty stay the same.

| Version | Example customer text |
| --- | --- |
| **Concise** | Hi Mira, please wait for confirmation before coming over. The test page printed, but we haven’t verified your posters yet. |
| **Default** | Hi Mira, the queue is running again and a test page printed. We still need to check your original jobs, so please wait for confirmation before making the trip. |
| **Extended** | Hi Mira, please wait for confirmation before coming over. A test page printed after the queue restarted at 09:15 UTC. That tells us new pages can print, but it doesn’t tell us whether your earlier jobs finished. The operator still needs to check those jobs against the completed list. |

**Try another language:** Choose Japanese. An example of the same reply is “テストページの印刷はできましたが、ご依頼のポスターの印刷が完了したかどうかは、まだ確認できておりません。お受け取りにお越しになる前に、確認のご連絡をお待ちください。” The internal note stays in English.

**Internal note** for the case tracker, not the customer:

```text
+++INT+++
TL;DR: Workshop posters are awaiting pickup confirmation.
Work Done: The operator resumed the queue and printed a test page at 09:15 UTC.
Next Step: Operator to check the jobs queued at 09:10 UTC. No pickup ETA confirmed.
```

Use **Copy email** for Mira and **Copy note** for the case tracker. To run the same example in another agent, attach [Quick Reply](../.agents/skills/quick-reply/SKILL.md) and provide the customer message and notes above.

## Draft Rewriter

**Gemini · Alt+3 → Review skills → Commitments**

Suppose the operator has now promised a **status update** by 10:00 UTC. There is still no pickup time. Try this draft:

```text
We’ll update you by 10:00 UTC. You can definitely collect all the posters by then.
```

Run **Commitments**. Look for the unsupported guarantee in the second sentence. When rewriting, include the instruction `Keep the update deadline. A pickup time has not been confirmed.`

> **Suggested revision:** We’ll update you by 10:00 UTC. Please wait for confirmation before coming to collect the posters.

The check is whether the deadline still belongs to the **update**, not the completed print run. Review the comparison before using the new draft.

## Chat Support

**Gemini · Alt+4 → Show 3 options**

**Customer:** “I can see the test page. Does that mean our posters are ready?”

**Operator notes:** “Only the test page is confirmed. The original jobs need a separate check. Do not give a pickup time.”

| Intent | Example response |
| --- | --- |
| Answer directly | The test page printed, but we haven’t confirmed the original posters yet. Please wait before heading over. |
| Clarify | What was the title of the print job? That will help us match it to the completed list. |
| Ask to verify | Could I take a moment to check the original jobs with the operator? |

Choose the reply that fits the conversation. Don’t ask for a title again if the customer already supplied it.

## Escalation

**Gemini · Alt+6 → Chat Handover → Fill template**

Use the [workshop notes](#understand-case) and add: `Mira asks whether the successful test means her posters are ready to collect. Operator will check the completed list. Status update agreed by 10:00 UTC on 8 April 2025.`

A handover can preserve unanswered fields rather than filling them with guesses:

```text
Title: Workshop poster pickup pending verification
Customer request: Confirm whether the original posters are ready to collect.
Environment:
Impact: Workshop participants are waiting for posters.
Chat summary: Mira asked whether a successful test page meant her order was ready.
Troubleshooting completed: Queue resumed and a test page printed at 09:15 UTC.
What the customer has already tried:
Outstanding questions: Did the original poster jobs finish?
Next action and owner: Operator to compare the 09:10 UTC jobs with the completed list.
Agreed follow-up time: By 2025-04-08 10:00 UTC, status update only.
References:
```

## Closing Case

**Gemini · Alt+5 → choose a closing reason → Generate closing**

Try these as **separate endings**. Include the [original workshop notes](#understand-case) and only one ending in **Case history**.

| Reason | Add to the history | Example customer wording |
| --- | --- | --- |
| **Resolved** | 09:45 UTC: The operator matched every job. Mira confirmed she collected all posters. | Thanks for confirming that you collected all the posters, Mira. We’re closing this case now that the order is complete. |
| **No response** | 10:00 UTC: We sent the promised update and asked Mira to confirm collection. No reply to that message or our later follow-up. Collection remains unconfirmed. | We’re closing the case because we haven’t heard back about pickup. We haven’t been able to confirm whether you collected the posters. |

For the second ending, do not mark the issue solved merely because the case is closing. Provide a reopening policy only if your team has one and it applies.

## Fact Checker

**Gemini and Google Search · Alt+8 → Look up a claim → Find source**

Use a public technical question instead of the workshop notes. A standard can document protocol behavior, but it cannot establish whether a specific print job finished.

```text
Does HTTP 502 always mean the client sent malformed request headers?
```

**What to check:** [RFC 9110, section 15.6.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.3) defines a 502 as a gateway or proxy receiving an invalid response from an upstream server. It does not establish that the client sent malformed headers. Check the cited passage before copying a correction. For a longer exercise, select **Try a sample** and review the draft sentence by sentence.

## Screenshots

These are **cropped screenshots from the earlier interface**, framed with the current tab colors. Select an image to see its original full-size capture. The examples in these images are separate from the workshop walkthrough. The current app uses reply lengths rather than the older tone tabs, and closure policies must be supplied explicitly.

| Write and revise | Investigate and hand off |
| --- | --- |
| [![Quick Reply: the customer email has its own copy button](images/details/quick-reply.webp)](images/quick-reply.png) | [![Escalation: a Technical Consult separates filled and blank fields](images/details/escalation.webp)](images/escalation.png) |
| [![Draft Rewriter: original and rewritten wording side by side](images/details/draft-rewriter.webp)](images/draft-rewriter.png) | [![Closing Case: customer email, internal note, and summary tabs](images/details/closing-case.webp)](images/closing-case.png) |
| [![Chat Support: three suggested replies with edit and use actions](images/details/chat-support.webp)](images/chat-support.png) | [![Fact Checker: claims marked verified, qualified, or contradicted](images/details/fact-checker.webp)](images/fact-checker.png) |

### Current tab colors

![Color guide showing each tab's light and dark accent, name, and keyboard shortcut](images/tab-themes.png)

Choose **Settings → Appearance → Per tab**. For example, set **Quick Reply** to **Graphite** and **Chat Support** to **Lagoon**, then select **Save changes**. Try **One color** and switch back to **Per tab** to restore your choices. **Reset tab colors** restores the eight defaults shown above.

[Module guide](modules.md) · [Appearance settings](settings.md#appearance) · [Portable skills](../README.md#portable-agent-skills) · [Lucide icon license](images/lucide-license.txt)
