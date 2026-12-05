# Settings

Open Settings from the bottom of the sidebar, or with ⌘/Ctrl + ,. Everything here is saved in your browser only, so each person (and each browser) has their own settings.

## Signatures

Your name as it should appear in sign-offs, one per language: English, Traditional Chinese, Simplified Chinese, Japanese, and Korean. The name for the reply's language is added automatically. If a language is empty, your English name is used; with no English name either, replies are signed with the team name only.

## Products

The products or services you support. Each has a name, a documentation URL, and an optional short description.

New installs start with sample Google Cloud products. Replace them with your own, or use **Reset to Google Cloud defaults** to get them back.

How products are used:

- Every AI request includes your product list, so drafts spell product names correctly and can work out which product a case is about when it isn't named.
- The Fact Checker adds a **My Products** documentation scope, built from your documentation URLs, and makes it the default.

Up to 20 products are sent with each request.

## Customize

| Setting | What it does |
| --- | --- |
| **Team / brand name** | Used in greetings and sign-offs, and wherever a personal name isn't set. |
| **Internal default timezone** | The timezone Escalation converts every timestamp to, such as `UTC`, `PDT`, or `JST`. |
| **Draft Rewriter quick directives** | The one-click instructions offered in the Draft Rewriter. Add, edit, or remove them. |
| **Fact Checker documentation scopes** | The documentation sources the Fact Checker can check against. Each has a label and a description of the sites to use. |
| **Restore default templates** | Brings back built-in escalation templates you deleted. |

Each setting starts from the built-in default and can be reset to it. A setting you haven't changed picks up new defaults when the app is updated. A server admin can change the default team name and timezone; see [Deploying](deployment.md#environment-variables).

## Appearance

- **Accent color:** Indigo, Ocean, Emerald, Amber, or Rose.
- **Density:** Compact fits more on screen; Comfortable adds more space around panels.
- **Theme:** Light or Dark. You can also switch from the sidebar.

## AI & Defaults

- **Gemini API key.** Paste your key, then **Save**. **Test** checks that it works. Get a key from [Google AI Studio](https://aistudio.google.com/apikey). If you leave it empty, the server's own key is used, if the server has one.
- **Gemini model**, used by every module:

  | Model | Notes |
  | --- | --- |
  | Gemini 4 Carbon | Strongest reasoning, slowest. The default. |
  | Gemini 4 Neon | Frontier intelligence, moderate speed. |
  | Gemini 4 Hydrogen | Fast, general purpose. |

  All three support Google Search, which Chat Support and the Fact Checker use.

## Data

Shows what's stored in your browser, and lets you reset it. **Reset local data** clears all settings, your saved API key, products, escalation templates, and history from this browser. It can't be undone.
