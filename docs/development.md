# Development

## Setup

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` starts the Express server with Vite in middleware mode on http://localhost:3000, so the frontend and the API share one port and the frontend hot-reloads.

Typecheck with:

```bash
npm run lint
```

`lint` runs `tsc --noEmit`. Run `npm test` for the offline Node tests and `npm run build` for a production bundle. Tests use synthetic data and do not require an API key.

## Project layout

```text
├── server.ts                 # Express entry: /api/health, /api/gemini/*, and the frontend
├── server/
│   ├── config/               # Default team name, timezone, and model (from env)
│   ├── routes/               # One router per module, combined in routes/index.ts
│   ├── prompts/              # Prompt builders; commonDirectives.ts holds shared writing rules
│   ├── geminiClient.ts       # Gemini client per request (user's key + product context)
│   ├── productContext.ts     # Turns the Settings product list into a system instruction
│   ├── draftReview.ts        # Checks a finished draft against its notes and corrects it
│   ├── aiWriting.ts          # Rule-based AI-pattern detector (no model call)
│   └── utils/sse.ts          # Server-sent events helpers
├── shared/                   # Code used by both server and browser
│   ├── toneStages.ts         # Shared slider labels and prompt directives
│   ├── caseLanguage.ts       # Language codes (EN, JP, TC, SC, KR) and language detection
│   └── textFormat.ts         # Strips Markdown so output is plain text
└── src/
    ├── App.tsx               # Layout, module switching, moving text between modules
    ├── features/             # One folder per module
    │   ├── caseUnderstander/ # Case analysis, visualizations, sample
    │   ├── templates/        # Email template library
    │   ├── quickEmail/       # Quick Reply
    │   ├── draftRewriter/
    │   ├── chat/             # Chat Support
    │   ├── factChecker/
    │   ├── closingCase/
    │   └── escalation/
    ├── components/           # Settings, sidebar, shared panels; ui/ holds base components
    ├── hooks/                # Settings, persisted state, layout helpers
    └── lib/
        ├── gemini/           # API client, one file per module
        ├── apiKey.ts         # Stored API key; adds key, team, and product headers to requests
        ├── customization.ts  # Built-in defaults for products, directives, and doc scopes
        ├── escalationTemplates.ts
        ├── models.ts         # Models offered in Settings
        └── workspaceNavigation.ts # Tool metadata and command search
```

Use the language codes `EN`, `JP`, `TC`, `SC`, and `KR` from `shared/caseLanguage.ts` wherever a case language is needed.

## How a request works

1. The browser calls `/api/gemini/<endpoint>` through `apiFetch` in `src/lib/apiKey.ts`, which for model requests adds three headers: `X-Gemini-Api-Key` (the user's key, if set), `X-Support-Team` (team name, base64), and `X-Support-Products` (product list, base64 JSON).
2. `brandingMiddleware` makes the team name available to prompts for the rest of the request.
3. The route calls `getGeminiClient(req)`, which uses the user's key or falls back to `GEMINI_API_KEY`, and adds the product list to the system instruction of every model call.
4. Streaming routes send server-sent events: `{ text }` with the full text so far, an optional final event with the reviewed text, then `{ done, ... }`.

## API

All endpoints are `POST` under `/api/gemini`.

| Endpoint | Module | Response |
| --- | --- | --- |
| `/understand-case` | Understand Case | JSON: evidence-linked findings, relationships, timeline and next actions |
| `/skill/audit` | Draft Rewriter | JSON: one independent rule check and suggested changes |
| `/optimize-template`, `/batch-optimize-templates` | Email Templates | JSON: suggestions for review, with unchanged placeholders |
| `/convert-time` | Time converter | JSON: annotated copy of the source text plus matching timestamps |
| `/verify-key` | Settings | JSON: whether the key works |
| `/quick-email-variants-stream` | Quick Reply | SSE: one length per request (`variantId`), or all three when omitted; only `done` commits a reply |
| `/rewrite-draft-stream` | Draft Rewriter | SSE: the rewrite, then the reviewed version |
| `/analyze-draft` | Draft Rewriter | JSON: scores and reader feedback |
| `/chat-support-stream` | Chat Support | SSE, with Google Search |
| `/chat-choices` | Chat Support | JSON: three short replies, with Google Search |
| `/fact-check` | Fact Checker | JSON: per-sentence findings, with Google Search |
| `/find-official-doc-for-claim` | Fact Checker | JSON: answer and source for one claim, with Google Search |
| `/draft-doc-backed-email` | Fact Checker | JSON: email written from notes, with Google Search |
| `/closing-case` | Closing Case | JSON: email, summary and internal note. `singleLanguage: true` requests only the customer language. |
| `/closing-case/email-stream` | Closing Case | SSE: additional reviewed email language |
| `/fill-template` | Escalation | JSON: filled template |
| `/ai-writing-check` | Several | JSON: AI-pattern score and flagged phrases (no model call) |
| `/humanize` | Several | JSON: text with flagged phrases rewritten, with scores before and after |

## Where to change things

| To change | Edit |
| --- | --- |
| Prompts | `server/prompts/`, one file per module. Shared rules are in `commonDirectives.ts`. |
| How products are described to the model | `server/productContext.ts` |
| The draft check | `server/draftReview.ts` and `server/prompts/draftReviewPrompt.ts` |
| Default products, quick directives, and doc scopes | `src/lib/customization.ts` |
| Built-in escalation templates | `src/lib/escalationTemplates.ts` |
| Models offered in Settings | `src/lib/models.ts` (and `server/config/models.ts` for the server fallback) |
| Slider labels and descriptions in the UI | `shared/toneStages.ts` |
| What the sliders tell the model | `buildToneInstructions` in `shared/toneStages.ts` |
| Draft Rewriter presets and reader personas | `src/features/draftRewriter/data.ts` |
| Chat quick stances and sample chats | `src/features/chat/data.ts` |
| Closing Case instruction suggestions | `src/features/closingCase/data.ts` |

Users can override the defaults in `customization.ts` and the built-in templates from Settings, so changing them only affects users who haven't customized that setting.
