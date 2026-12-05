# Deploying

Case Assistant is one Node.js process: an Express server that serves the built frontend and the `/api` endpoints, and calls the Gemini API. It has no database.

## Build and run

```bash
npm install
```

```bash
npm run build
```

```bash
NODE_ENV=production npm start
```

`npm run build` bundles the frontend into `dist/` and the server into `dist/server.cjs`. `npm start` runs the bundled server. Set `NODE_ENV=production` so the server serves the built files from `dist/` instead of starting the Vite dev server.

The server listens on port 3000, or on `PORT` if it's set. Run it on any Node.js 18+ host or container platform, behind HTTPS.

`GET /api/health` returns `{"status":"ok"}` for health checks, along with whether a server-wide Gemini key is set.

## Environment variables

All of these are optional. Copy `.env.example` to `.env` to set them:

```bash
cp .env.example .env
```

| Variable | Default | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | none | Server-wide fallback key, used when a user hasn't entered their own. See [Access control](#access-control) before setting it. |
| `GEMINI_MODEL` | `gemini-4-carbon` | Model used when a request doesn't name one. The app always sends the model chosen in Settings. |
| `VITE_SUPPORT_TEAM_NAME` | `Customer Support` | Default team name for greetings and sign-offs. Users can change it in **Settings → Customize**. |
| `VITE_SUPPORT_ESCALATION_TIMEZONE` | `UTC` | Default timezone Escalation converts timestamps to. Users can change it in **Settings → Customize**. |
| `PORT` | `3000` | Port the server listens on. |

The `VITE_` variables are read by both the frontend and the server. The frontend copy is fixed when you run `npm run build`, so rebuild after changing them. The server also accepts `SUPPORT_TEAM_NAME` and `SUPPORT_ESCALATION_TIMEZONE`, which take precedence over the `VITE_` names on the server side.

## Access control

**The app has no login.** Anyone who can reach it can use it.

- If you leave `GEMINI_API_KEY` unset, each user must enter their own key in Settings, and pays for their own usage.
- If you set `GEMINI_API_KEY`, anyone who can reach the deployment can run requests on that key. Only do this behind your own access control, such as a VPN or an SSO proxy.

## Where data goes

- Settings, products, the user's API key, escalation templates, chats, and history are stored in the user's browser (localStorage). Nothing is saved on the server. **Settings → Data → Reset local data** clears it.
- When a user runs an AI action, the browser sends their text, API key, team name, and product list to this server, which forwards the request to the Gemini API. The server doesn't store any of it and doesn't log the key.
- Chat Support and the Fact Checker use Google Search through Gemini, so parts of the text may be used in search queries.
- Users shouldn't paste passwords, secrets, or sensitive customer data into the app.
