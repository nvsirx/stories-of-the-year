# Stories of the Year

Turn the chaos of your year into a beautiful, personal story.

A premium year-in-review experience, built for **Netlify Unwrapped — Week 2
(Year in Review)**. This release is the polished landing page; the
story-creation flow is the next build step (see “Where the AI plugs in”).

## Stack

- Next.js 15.5 (App Router) + React 19
- TypeScript
- Tailwind CSS 4
- Fonts: Fraunces (display serif) + Inter, via `next/font`

## Run locally

```bash
npm install
npm run dev    # http://localhost:3000
npm run build  # production build
npm start      # serve the production build
```

Dark mode is the default. The toggle in the header switches to light mode
and remembers the choice in `localStorage` (`soty-theme`).

## Deploy to Netlify

The project is deploy-ready (`netlify.toml` sets the build command;
Netlify applies its Next.js Runtime automatically — no custom publish
directory is needed for Next.js).

**Option A — Import from Git (recommended for the hackathon submission)**

1. Push this folder to a GitHub repo.
2. In Netlify: **Add new project → Import an existing project**, pick the repo.
3. Build settings are detected automatically (`npm run build`). Deploy.

**Option B — Netlify CLI**

```bash
npm install -g netlify-cli   # or use npx netlify
netlify login                # opens a browser sign-in — do this yourself
netlify init                 # link/create the site (first time only)
netlify deploy --prod
```

## Where the AI plugs in (next build step — not faked here)

The landing page deliberately contains **no fake AI flow**. The “Create My
Story” button points at the `#create` section, which states plainly that the
builder opens in the next release. The planned integration, which is a core
requirement of the Week 2 brief:

- **Netlify AI Gateway** — a server route (`app/api/story/route.ts`, to be
  added) will call a model through the AI Gateway to turn a user's submitted
  moments into ordered chapters. No model is called yet.
- **Netlify Database** — generated stories and their chapters will be stored
  (table `stories` / `chapters`, to be added) so a story can be revisited via
  a shareable link. No database is connected yet.

Until those land, nothing on this site sends data anywhere.
