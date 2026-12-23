import { httpServerHandler } from "cloudflare:node";
import { app } from "../server/app";

// The Pages site is public, so visitors must use their own Gemini key. Drop any key set on the
// project (or in a local .env during preview) so it can never be spent by visitors.
delete process.env.GEMINI_API_KEY;

/** Cloudflare Pages entry: runs the Express API. _routes.json sends only /api/* here. */
const port = 3000; // A routing key inside the Worker, not a real socket.
app.listen(port);

export default httpServerHandler({ port });
