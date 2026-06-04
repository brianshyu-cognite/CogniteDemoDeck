# CEC Deck — AI-Personalized Sales Walkthrough

Build a tailored, interactive Cognite product story for any customer. The setup flow collects company context, finds logos, detects industry sectors, and generates slide copy with Claude. Shareable links let prospects open their personalized deck in the browser.

## Deploy to Vercel

1. Push this repo to GitHub (or import the folder in [Vercel](https://vercel.com/new)).
2. In the Vercel project **Settings → Environment Variables**, add:
   - `ANTHROPIC_API_KEY` — your [Anthropic API key](https://console.anthropic.com/)
   - Optional: `ANTHROPIC_MODEL` (default: `claude-sonnet-4-20250514`)
3. Deploy. Vercel serves static files from the repo root and runs `/api/complete` as a serverless function.

### Local development

**Important:** Do not use `npx serve` — it cannot run `/api/complete` (you will get 404s and no AI backdrops/copy).

```bash
cp .env.example .env.local   # add your ANTHROPIC_API_KEY
npm run start                # static files + API on http://localhost:3000
```

Or with Vercel CLI:

```bash
npm i -g vercel
vercel dev
```

Without an API key, the app still runs using built-in fallback copy and geometric slide backdrops — AI steps will use defaults instead of live generation.

## Project layout

| Path | Purpose |
|------|---------|
| `index.html` | App shell (setup wizard + deck viewer) |
| `styles.css` | Aura-themed styles |
| `icons.js`, `app-core.js`, `app-deck.js`, `graph.js` | Client logic |
| `assets/` | Cognite logos and marks |
| `api/complete.js` | Serverless proxy to Anthropic (keeps API key off the client) |

Legacy source folders (`Scripts/`, `Stylesheets/`, `Pages/`, `Folders/`) are kept for reference; the deployable app lives at the repo root.

## Features

- **4-step setup** — customer name, logo pick/upload, industry & pains, review toggles
- **AI tailoring** — company-specific copy, knowledge graph labels, use-case tabs
- **Per-slide backdrops** — subtle AI-generated SVG scenes per slide (company + targeted industry/business unit); fallbacks if generation fails
- **Shareable links** — URL hash encodes inputs; opening the link regenerates the deck
- **Download HTML** — offline standalone package with baked content
- **Light / dark** presentation themes
