# Case Assistant showcase

**Can Mira pick up the posters for her workshop?** The operator printed a test page, but Mira needs the original jobs. This fictional case shows how to move from evidence to a useful answer without promising more than you know.

![Illustration of the workshop case: a successful test page is not confirmation of the original jobs.](images/workshop-case.png)

**How to read the examples:** Each one gives you the input to paste, a real result, and what to check before you use it. The AI results were recorded from the app with Gemini on 23 December 2026. They are unedited, including the parts that need correcting. Yours will be worded differently. Mira, the update deadline, and both endings are fictional.

| I want to… | Go to | Needs a key |
| --- | --- | --- |
| See what the evidence does and doesn't prove | [Understand Case](#understand-case) | No |
| Send a progress update from a template | [Email Templates](#email-templates) | No |
| Give another team the right local time | [Time converter](#time-converter) | No |
| Answer a customer without overpromising | [Quick Reply](#quick-reply) | Yes |
| Write notes in English, reply in Japanese or Chinese | [Japanese](#english-notes-japanese-email), [Chinese](#english-notes-chinese-email) | Yes |
| Catch a promise I can't keep | [Draft Rewriter](#draft-rewriter) | Yes |
| Answer in a live chat | [Chat Support](#chat-support) | Yes |
| Hand the case to someone else | [Escalation](#escalation) | Yes |
| Close a case, solved or not | [Closing Case](#closing-case) | Yes |
| Check a technical claim | [Fact Checker](#fact-checker) | Yes |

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

![Understand Case: a map from the paused queue to the unconfirmed posters, with the quoted note for the selected finding](images/showcase/understand-case.webp)

1. In **Cause & effect**, select **Queue paused**, then **Test page printed**, then **Posters unconfirmed**. They are marked **Suspected**, **Observed**, and **Unverified**, each with the note it came from.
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

![Email Templates: three filled fields above the finished progress update](images/showcase/email-templates.webp)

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

Enter the values below. The first is the last observation in the workshop notes, for a team in Tokyo. The second falls in the hour that repeats when New York's clocks go back.

| | Everyday conversion | Repeated hour |
| --- | --- | --- |
| **From** | `UTC` | `America/New_York` |
| **Convert to** | `Asia/Tokyo` | `UTC` |
| **Date and time** | `2025-04-08`, `09:20` | `2025-11-02`, `01:15` |
| **Result** | `2025-04-08 18:20` (UTC+09:00) | `05:15 UTC` **or** `06:15 UTC` |
| | ![Time converter: 09:20 UTC is 18:20 in Tokyo](images/showcase/time-converter.webp) | ![Time converter: a warning that 01:15 in New York occurs twice, with both results](images/showcase/time-converter-repeated.webp) |

**Before you use it:** For a repeated hour, find the original offset before adding either time to a handover.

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

![Quick Reply: Mira's question and the notes beside a concise email, with the internal note in its own box](images/showcase/quick-reply.webp)

The same facts come back at three lengths. These are the opening lines:

| Version | Words | How it opens |
| --- | --- | --- |
| **Concise** | 75 | Please wait for our confirmation before coming to collect the posters, as a pickup time has not been confirmed yet. |
| **Default** | 82 | Please wait for confirmation before coming to collect the posters, as a pickup time has not been confirmed yet. |
| **Extended** | 167 | Please wait for our confirmation before coming to collect the posters, as they are **not ready for pickup yet** and no pickup time has been confirmed. |

**Before you send it:** The bold words in the extended version go too far. The notes say nobody has checked, so the posters might be ready. Change them to “not confirmed as ready”. Longer replies leave more room for this kind of slip.

**The internal note** is for the case tracker, not the customer. It has its own **Copy note** button:

```text
TL;DR Customer asked if their workshop posters are ready for collection now or if they should wait.
Work Done: Confirmed the queue resumed at 09:15 UTC and printed a test page, while the original poster jobs from 09:10 UTC still need to be checked by the operator. Advised the customer to wait since no pickup time is confirmed.
Next Step: Wait for the operator to check the 09:10 UTC poster jobs and confirm with the customer once ready for pickup.
```

### English notes, Japanese email

You don't need to write in the customer's language. Leave the reply language on **Auto-detect**, paste their email, and write your notes in English. The reply comes back in Japanese and the internal note in English.

**Customer's email**

```text
お世話になっております。佐藤です。
テストページは印刷されたと伺いました。ポスターはもう受け取りに行っても大丈夫でしょうか。ワークショップがまもなく始まるため、急いでおります。
```

*In English: This is Sato. I heard the test page printed. Is it OK to come and collect the posters now? The workshop starts soon, so I'm in a hurry.*

**Your notes**

```text
Not yet, please wait for our confirmation.
Test page printed at 09:15 UTC, but that is not their posters.
Operator still has to check the original jobs.
We will send a status update by 10:00 UTC. No pickup time yet.
```

![Quick Reply: a Japanese customer email and English notes on the left, a Japanese reply and an English internal note on the right](images/showcase/quick-reply-japanese.webp)

| In your notes | In the reply |
| --- | --- |
| Please wait for our confirmation | 弊社からの完了連絡までお受け取りをお待ちいただけますでしょうか |
| That is not their posters | お客様のポスターではございませんでした |
| Status update by 10:00 UTC | 19:00 JST（10:00 UTC）までに進捗状況をご連絡いたします |

**Before you send it:** “まだ準備が完了していない” says the posters **aren't ready**. The notes only say nobody has checked. Starting the notes with “Not confirmed yet” instead of “Not yet” is clearer. The reply also added Japan time, so check that the customer is in Japan.

### English notes, Chinese email

This customer asks two questions, and the second needs a “no”. Rough notes are enough.

**Customer's email**

```text
您好，我是李静。
请问海报都打印好了吗？如果我现在走不开，可以请你们直接送到培训教室吗？
```

*In English: Hello, this is Li Jing. Have all the posters been printed? If I can't get away right now, could you deliver them straight to the training room?*

**Your notes**

```text
Posters not confirmed yet. Operator is checking the original jobs.
We do not deliver. Pickup only, at the print desk.
A colleague can collect for them, just give us the name.
No pickup time yet.
```

![Quick Reply: a Chinese customer email and English notes on the left, a Simplified Chinese reply, a correction, and an English internal note on the right](images/showcase/quick-reply-chinese.webp)

| In your notes | In the reply |
| --- | --- |
| Not confirmed yet | 您的海报打印进度目前尚未确认 |
| We do not deliver. Pickup only | 我们不提供送件服务，印品仅支持在打印服务台自取 |
| A colleague can collect, give us the name | 可以请同事代领，只需提前告知我们代领人的姓名即可 |

The reply answers both questions and offers the colleague as a way around the “no”. The first draft also promised to follow up. The notes didn't, so the app removed it and says so under **Corrected to match your notes**.

**Before you send it:** If you do plan to follow up, add that to your notes and generate again. If you can't read the reply, ask someone who can to check it.

To run any of these examples in another agent, attach [Quick Reply](../.agents/skills/quick-reply/SKILL.md) and provide the customer message and notes.

## Draft Rewriter

**Gemini · Alt+3 → Review skills → Commitments → Run**

Suppose the operator has now promised a **status update** by 10:00 UTC. There is still no pickup time. Paste this draft:

```text
We’ll update you by 10:00 UTC. You can definitely collect all the posters by then.
```

**1. Find the risky promise.** The check keeps the first sentence and marks the second as **High**:

<img src="images/showcase/draft-check.webp" width="720" alt="Draft Rewriter: the Commitments check flags the guarantee that all posters can be collected">

**2. Rewrite it.** Under **Instructions**, enter `Keep the update deadline. A pickup time has not been confirmed.` Then select **Rewrite draft**:

![Draft Rewriter: the original two sentences beside a rewrite that keeps the 10:00 UTC update and drops the guarantee](images/showcase/draft-rewriter.webp)

**Before you send it:** Check that 10:00 UTC is still the time of the **update**, not of the pickup. Here it is. But “A pickup time … is still in progress” reads awkwardly, so select **Edit** and shorten it to “We haven’t confirmed a pickup time yet.”

## Chat Support

**Gemini · Alt+4 → New chat → Show 3 options**

| Field | Paste |
| --- | --- |
| **Customer's message** | `I can see the test page. Does that mean our posters are ready?` |
| **Your notes** | `Only the test page is confirmed. The original jobs need a separate check. Do not give a pickup time.` |

![Chat Support: a direct answer, a clarifying question, and a request to hold, above the customer's message and notes](images/showcase/chat-support.webp)

| Choose | When |
| --- | --- |
| **Direct Action** | The customer only needs the answer. |
| **Clarify & Logs** | You can't find the jobs without more detail. Don't ask for anything they've already sent. |
| **Courteous Hold** | You can check right now, while they wait. |

**Before you use it:** The hold asks for “2 to 3 minutes”. That comes from the tool, not from your notes. Select **Edit** and remove it unless you can check that quickly.

## Escalation

**Gemini · Alt+6 → Chat Handover → Fill template**

Paste the [workshop notes](#understand-case), then add:

```text
Mira asks whether the successful test means her posters are ready to collect. Operator will check the completed list. Status update agreed by 10:00 UTC on 8 April 2025.
```

![Escalation: rough notes on the left and a completed Chat Handover on the right, with eight fields filled and three blank](images/showcase/escalation.webp)

The badge reads **8 filled, 3 blank**. **Environment**, **What the customer has already tried**, and **References** stay empty because the notes don't cover them. The next person can see what is missing instead of trusting a guess.

**Before you hand it over:** “By 10:00 UTC” became `2025-04-08 10:00 UTC`. Add “by”, and say that only a status update was promised.

## Closing Case

**Gemini · Alt+5 → choose a closing reason → Generate closing**

Try these as **separate endings**. Paste the [workshop notes](#understand-case) into **Case history** and add one line:

| Reason | Add to the history | How the email opens |
| --- | --- | --- |
| **Resolved** | `09:45 — The operator matched every job. Mira confirmed she collected all posters.` | We are closing this case as resolved because all waiting poster jobs have been printed and collected. |
| **No response** | `10:00 — We sent the promised update and asked Mira to confirm collection. No reply to that message or our later follow-up. Collection remains unconfirmed.` | We are closing this case because we have not heard back from you, and resolution remains unconfirmed. |

![Closing Case: a no-response email that says resolution is unconfirmed, with a correction listed underneath](images/showcase/closing-case.webp)

In the second ending, closing the case doesn't make it solved. The yellow box shows the draft check at work: the first draft said that nothing was pending, which the notes don't support, so the app corrected it.

**Before you send it:** The resolved email opened with “Hello,” and mentioned Mira in the third person, because the notes never say she is the customer. Add `Customer: Mira` to the history. Include a reopening policy only if your team has one.

## Fact Checker

**Gemini and Google Search · Alt+8 → Look up a claim → Find source**

Documentation can settle how a protocol works. It can't tell you whether Mira's posters printed, so this example uses a public technical question:

```text
Does HTTP 502 always mean the client sent malformed request headers?
```

![Fact Checker: the claim is marked Contradicts docs, with a corrected answer and three RFC sources](images/showcase/fact-checker.webp)

The claim is marked **Contradicts docs**. A 502 means that a gateway or proxy got an invalid response from the server behind it. Malformed client requests normally get a 400.

**Before you cite it:** Open the source and find the passage. For this result, the quoted passages do appear in the RFCs; start with [RFC 9110, section 15.6.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.6.3). To check a whole email sentence by sentence, select **Try a sample**.

## Screenshots

Select an image to see it full size.

| Investigate | Write | Hand off and close |
| --- | --- | --- |
| [![Understand Case](images/showcase/understand-case.webp)](images/showcase/understand-case.webp) | [![Quick Reply](images/showcase/quick-reply.webp)](images/showcase/quick-reply.webp) | [![Escalation](images/showcase/escalation.webp)](images/showcase/escalation.webp) |
| [![Fact Checker](images/showcase/fact-checker.webp)](images/showcase/fact-checker.webp) | [![Chat Support](images/showcase/chat-support.webp)](images/showcase/chat-support.webp) | [![Closing Case](images/showcase/closing-case.webp)](images/showcase/closing-case.webp) |
| [![Time converter](images/showcase/time-converter-repeated.webp)](images/showcase/time-converter-repeated.webp) | [![Draft Rewriter](images/showcase/draft-rewriter.webp)](images/showcase/draft-rewriter.webp) | [![Email Templates](images/showcase/email-templates.webp)](images/showcase/email-templates.webp) |

### Current tab colors

![Color guide showing each tab's light and dark accent, name, and keyboard shortcut](images/tab-themes.png)

Choose **Settings → Appearance → Per tab**. For example, set **Quick Reply** to **Graphite** and **Chat Support** to **Lagoon**, then select **Save changes**. Try **One color** and switch back to **Per tab** to restore your choices. **Reset tab colors** restores the eight defaults shown above.

[Module guide](modules.md) · [Appearance settings](settings.md#appearance) · [Portable skills](../README.md#portable-agent-skills) · [Lucide icon license](images/lucide-license.txt)
