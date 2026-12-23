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
├── server.ts                 # Node entry: the API and the frontend
├── cloudflare/worker.ts      # Cloudflare Pages entry: the API only
├── server/
│   ├── app.ts                # Express app: /api/health and /api/gemini/*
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
    ├── App.tsx               # Shell: layout, settings, dialogs and active skill
    ├── skills/               # Shared skill contracts, registry and handoffs
    ├── features/             # One folder per skill, each with a skill.ts entry point
    │   ├── caseUnderstander/ # Case analysis, visualizations, sample
    │   ├── templates/        # Email template library
    │   ├── quickEmail/       # Quick Reply
    │   ├── draftRewriter/
    │   ├── chat/             # Chat Support
    │   ├── factChecker/
    │   ├── closingCase/
    │   ├── escalation/
    │   └── timeConverter/    # Dialog skill, not a workspace tab
    ├── components/           # Settings, sidebar, shared panels; ui/ holds base components
    ├── hooks/                # Settings, persisted state, layout helpers
    └── lib/
        ├── gemini/           # API client, one file per module
        ├── apiKey.ts         # Stored API key; adds key, team, and product headers to requests
        ├── customization.ts  # Built-in defaults for products, directives, and doc scopes
        ├── escalationTemplates.ts
        ├── models.ts         # Models offered in Settings
        └── workspaceNavigation.ts # Command search and navigation compatibility exports
```

Use the language codes `EN`, `JP`, `TC`, `SC`, and `KR` from `shared/caseLanguage.ts` wherever a case language is needed.

## Adding a skill

A workspace skill is a tool in the sidebar. A dialog skill opens over the current tool, like Time converter. These are separate from Draft Rewriter’s user-defined review rules in `src/features/draftRewriter/skills/`.

The [portable agent skills](../.agents/skills/) describe the same workflows for other agents. Each folder contains one self-contained `SKILL.md` with a matching lowercase, hyphenated `name`, a `description` explaining when to use it, inputs, procedure, output checks, and an example. Keep the portable version in sync when a workflow changes. It should work when copied alone: never depend on a sibling skill, repository code, stored settings, or a particular model. The app still uses its TypeScript registry and server prompts; editing Markdown alone does not change runtime behavior. See [portable skill release checks](../evals/README.md) for versioning, behavioral evaluations, and packaging.

1. Create `src/features/<feature>/skill.ts` beside its view. Follow [Understand Case](../src/features/caseUnderstander/skill.ts) for a workspace or [Time converter](../src/features/timeConverter/skill.ts) for a dialog. Keep the descriptor lightweight: use `load: () => import('./MyView').then(m => ({ default: m.MyView }))` so the view loads only on demand. The view can use just the props it needs from [the skill contracts](../src/skills/types.ts).
2. Add the descriptor to `workspace` or `dialogs` in [the registry](../src/skills/registry.ts). The array sets display order. Use a unique, stable `id` and, for a workspace, a unique Alt digit and a `defaultColor` from `THEME_COLORS`. Existing IDs also key saved selections and tab colors. The registry supplies navigation, search, shortcuts, appearance controls and rendering; no new branch in `App.tsx` is needed.
3. For a skill that starts sessions, supply `newSession` and listen for its event in the view. To share a draft, declare `draftSource`; for saved notes, explicitly allow the offered fields in `NOTE_SOURCES`. Read storage only when the user requests an import. To receive a handoff, implement `prepareTransfer` in the destination, add its callback to `Transfers` and bind it in [transfers.ts](../src/skills/transfers.ts). Return storage changes (`null` removes a key) or a validation message. See [Quick Reply](../src/features/quickEmail/skill.ts).
4. If the skill needs an API, import its specific client from `src/lib/gemini/`, put the prompt in `server/prompts/`, and register its router in `server/routes/index.ts`. Keep server code out of the browser descriptor.

Run `npm run lint`, `npm test` and `npm run build`. The offline skill tests exercise the lazy imports, shortcut assignments, import menus and handoffs without a Gemini key.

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
| Skill metadata, loading, shortcuts and session actions | `src/features/<feature>/skill.ts` |
| Skill order and registration | `src/skills/registry.ts` |
| Prompts | `server/prompts/`, including `quickEmailPrompt.ts` and `rewriteDraftPrompt.ts`. Shared rules are in `commonDirectives.ts`. |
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
