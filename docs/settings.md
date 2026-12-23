# Settings

Open Settings from the bottom of the sidebar, or with ⌘/Ctrl + ,. Everything here is saved in your browser only, so each person (and each browser) has their own settings.

## Signatures

Your name as it should appear in sign-offs, one per language: English, Traditional Chinese, Simplified Chinese, Japanese, and Korean. The name for the reply's language is added automatically. If a language is empty, your English name is used; with no English name either, replies are signed with the team name only.

## Products

The products or services you support. Each has a name, a documentation URL, and an optional short description.

New installs start with sample Google Cloud products. Replace them with your own, or use **Reset to Google Cloud defaults** to get them back.

How products are used:

- Every AI request includes your product list, so drafts can use the correct terminology. The model is instructed not to infer an unnamed product.
- The Fact Checker adds a **My Products** documentation scope, built from your documentation URLs, and makes it the default.

Up to 20 products are sent with each model request. For very long lists, descriptions and then documentation URLs are omitted if necessary to stay within the request header limit.

## Customize

| Setting | What it does |
| --- | --- |
| **Team / brand name** | Used in greetings and sign-offs, and wherever a personal name isn't set. |
| **Internal default timezone** | Default timezone for Escalation, the case timeline, and Time converter. Prefer regional names such as `Asia/Tokyo` for local time or `UTC` for a fixed reference. |
| **Draft Rewriter quick directives** | The one-click instructions offered in the Draft Rewriter. Add, edit, or remove them. |
| **Fact Checker documentation scopes** | The documentation sources the Fact Checker can check against. Each has a label and a description of the sites to use. |
| **Restore default templates** | Brings back built-in escalation templates you deleted. |

Each setting starts from the built-in default and can be reset to it. A setting you haven't changed picks up new defaults when the app is updated. A server admin can change the default team name and timezone; see [Deploying](deployment.md#environment-variables).

## Appearance

[![Default tab themes, paired light and dark previews, and Alt shortcuts for each workspace tool](images/tab-themes.png)](showcase.md#current-tab-colors)

- **Tab themes:** choose **Per tab** for a separate color on each of the eight workspace tabs, or **One color** to share the workspace color without losing your picks. The tab colors also appear in navigation and search. New workspaces start with eight distinct colors. Existing custom colors are preserved.
- **Workspace color:** sets the accent for Settings and every tab set to **Workspace**. Choose **Reset tab colors** to restore the eight defaults. Preview your changes immediately, then choose **Save changes** to keep them in this browser.
- **Style and typography:** choose a workspace style, interface and code fonts, and text size. Fonts and browser tab icons are local; no external font or icon service is required.
- **Density:** Compact fits more on screen; Comfortable adds more space around panels.
- **Theme:** Light or Dark. You can also switch from the sidebar.

## AI & Defaults

- **Gemini API key.** Paste your key, then **Save**. **Test** checks that it works. Get a key from [Google AI Studio](https://aistudio.google.com/apikey). If you leave it empty, the server's own key is used, if the server has one.
- **Default reply language.** Start Quick Reply and Chat Support in a specific language or auto-detect the customer language. This also sets the initial language filter in Email Templates.
- **Gemini model**, used by every module:

  | Model | Notes |
  | --- | --- |
  | Gemini 4 Carbon | Strongest reasoning, slowest. The default. |
  | Gemini 4 Neon | Frontier intelligence, moderate speed. |
  | Gemini 4 Hydrogen | Fast, general purpose. |

  All three support Google Search, which Chat Support and the Fact Checker use.

## Data

Shows what's stored in your browser, and lets you reset it. **Reset local data** clears all settings, your saved API key, products, templates, skills, saved case analyses, and history from this browser. Other apps’ storage is left alone. It can't be undone.
