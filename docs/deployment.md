# Deploying

Case Assistant is one Node.js process: an Express server that serves the built frontend and the `/api` endpoints, and calls the Gemini API. It has no database. It can also run on [Cloudflare Pages](#cloudflare-pages).

## Build and run

```bash
npm install
```

```bash
npm run build
```

```bash
npm start
```

`npm run build` bundles the frontend into `dist/` and the server into `dist/server.cjs`. `npm start` and `npm run preview` run the production server, serving only the client assets and the API. Use `npm run dev` for development.

The server listens on port 3000, or on `PORT` if it's set. Run it on a Node.js 22.12+ host or container platform, behind HTTPS.

`GET /api/health` returns `{"status":"ok"}` for health checks, along with whether a server-wide Gemini key is set.

## Cloudflare Pages

Pages serves the frontend as static files and runs the same Express API as a Worker. It needs Node.js 22.19+ to build. To build and preview it locally in Cloudflare's runtime:

```bash
npm run preview:pages
```

To deploy, sign in once with `npx wrangler login`, then run this for each release:

```bash
npm run deploy:pages -- --branch main
```

This publishes to the Pages project named in `wrangler.jsonc`, including a project connected to Git. To let Cloudflare build from Git instead, set the project's build command to `npm run build:pages` and use build system v2 or later. Don't publish `dist/`, which also contains the Node server bundle; `build:pages` writes to `build/pages` instead.

- **Gemini key:** the site is public, so each visitor enters their own key in Settings. The Pages Worker ignores `GEMINI_API_KEY`, even if it's set on the project or in your local `.env`.
- **Settings:** your `.env` isn't uploaded. Add plain values such as `SUPPORT_TEAM_NAME` under `vars` in `wrangler.jsonc`. `PORT` isn't used.
- **Limits:** Cloudflare's free plan allows 10 ms of CPU time per request, not counting time spent waiting for Gemini, and 100,000 requests a day. If larger requests fail, use a paid Workers plan.
- **Regions:** the Worker usually runs near the user, and Gemini rejects requests from [unsupported regions](https://ai.google.dev/gemini-api/docs/available-regions).

### If a module returns HTML after a deployment

If Chrome reports `text/html` for a JavaScript module, hard-refresh the page first. An old tab may reference a file that no longer exists. The Pages build revalidates the entry page and [returns 404 for missing assets](https://developers.cloudflare.com/pages/configuration/serving-pages/) instead of routing them to the app. Deploy the entire Pages output together, including `_headers` and `assets/404.html`.

If the problem persists, compare the failing `/assets/` filename in DevTools → Network with the deployed files. Check the response body and redirects: an app page, a sign-in page and a missing file require different fixes. Check custom-domain cache and rewrite rules before changing MIME settings. Never label HTML as JavaScript.

## Environment variables

All of these are optional. Copy `.env.example` to `.env` to set them:

```bash
cp .env.example .env
```

| Variable | Default | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | none | Server-wide fallback key, used when a user hasn't entered their own. See [Access control](#access-control) before setting it. |
| `GEMINI_MODEL` | `gemini-4-carbon` | Model used when a request doesn't name one. The app always sends the model chosen in Settings. |
| `VITE_SUPPORT_TEAM_NAME` | `Customer Support` | Development only. Default team name for greetings and sign-offs. Users can change it in **Settings → Customize**. |
| `VITE_SUPPORT_ESCALATION_TIMEZONE` | `UTC` | Development only. Default timezone Escalation converts timestamps to. Users can change it in **Settings → Customize**. |
| `PORT` | `3000` | Port the server listens on. |

Production builds exclude environment files and `VITE_` settings, including values inherited from the build shell. The production server also ignores development branding. Use **Settings → Customize** to set personal preferences. For intentional server-side defaults, set `SUPPORT_TEAM_NAME` and `SUPPORT_ESCALATION_TIMEZONE` at runtime. These can appear in generated content; never use secret values for branding. Do not include your local `.env` in a release.

## Access control

**The app has no login.** Anyone who can reach it can use it.

- If you leave `GEMINI_API_KEY` unset, each user must enter their own key in Settings, and pays for their own usage.
- If you set `GEMINI_API_KEY`, anyone who can reach the deployment can run requests on that key. Only do this behind your own access control, such as a VPN or an SSO proxy. The [Cloudflare Pages](#cloudflare-pages) version ignores this key.

## Where data goes

- Settings, products, the user’s API key, case analyses, templates, review skills, chats, and history are stored in the user's browser (localStorage). The latest closing email is kept in sessionStorage for importing within the tab. Nothing is saved on the server. **Settings → Data → Reset local data** clears it.
- When a user runs an AI action, the browser sends their text, API key, team name, and product list to this server, which forwards the request to the Gemini API. The server doesn't store any of it and doesn't log the key.
- Chat Support, Fact Checker and the optional web fact check in Draft Rewriter use Google Search through Gemini, so parts of the text may be used in search queries.
- AI-pattern scoring sends a draft to this app's server for a rule-based check without calling Gemini. Manual time conversion, the case sample, and filling templates work without an AI request.
- Users shouldn't paste passwords, secrets, or sensitive customer data into the app.
