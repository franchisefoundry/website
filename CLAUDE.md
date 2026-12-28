# Franchise Foundry: website and portal

Harry and Ben run this between them. Neither is a developer. Explain choices in plain English,
make a sensible call and say what you assumed, rather than sending a list of questions.

**This repo is public, and the website publishes the repo root.** Never commit commercial terms,
client or candidate details, keys or internal strategy.

## What's where

| Part | Folder | Notes |
|---|---|---|
| Website | `v2-src/` (source), `v2/assets/`, `build-v2.mjs` | Live at franchisefoundry.co.uk. Pages are generated at deploy. Read `v2-src/README.md` first |
| Articles | `content/articles/` | Ben edits them in the CMS, which commits straight to `main`. They publish at `/guides/` |
| Sector guides | `v2-src/sectors.mjs` (copy), `v2-src/sector-data.mjs` (figures and sources) | Published at `/franchises/`. The `sector-data` agent rechecks the figures each month |
| The Foundry (public pages) | `foundry/`, `build-foundry.mjs` | Supplier marketplace, private preview |
| Portal | `portal/` | Next.js 15, Supabase, own Netlify site. Read `portal/PORTAL_BRIEF.md` before any UI work |
| Foundry build history | `claude/foundry-build1-plan.md` | What was built and why |

Ignore as out of date: root `README.md`, `portal/DESIGN_BRIEF.md`.

## Where work is tracked

The Foundry Roadmap is the only to-do list: https://claude.ai/artifact/E8uyrVoe8nJjaoGWrRoWQJ
Its database has `features`, `steps` and `meta` (`meta/resume` is "Where we left off").
Don't start another roadmap, plan page or tracker. Update that one.

## Working rules

- One job per session, one branch per job. When a job is merged, suggest a new session for the next.
- Before building anything visual, agree the main point of the page and what can be cut.
- Edit `v2-src/`, never the generated `index.html` files.
- Merging to `main` puts it live on both sites. Only merge when Harry or Ben says so.
- The Supabase database is live and has real people in it. Ask before any change to data or schema,
  and save schema changes as a numbered file in `portal/supabase/migrations/`.

## Checks before saying it's done

- Website: `npm ci && npm run build` from the root. It rewrites generated files; only commit the ones your change needs.
- Portal: from `portal/`, `npm ci`, `npm run test:foundry`, `npx tsc --noEmit`, `npm run build`.
- Anything visual: look at it at 390px and 1280px, then run the `fresh-eyes` agent.
- Public copy: run the `tone-check` agent.
- New pages, addresses, titles or redirects: run the `seo-check` agent.
- Every code or database change, before asking Harry or Ben to OK it, and any plan that uses people's
  details in a new way: run the `change-check` agent. Give them its verdict in the same message. On FIX FIRST,
  fix it and run it again. Its findings never go in a commit or pull request, because this repo is public.
- Say plainly what you didn't check, especially anything that needs a login.

## Design

- Font Sora. Green `#3a4a3a`, gold `#d4a574` as an accent only.
- Simple beats complete. The usual feedback is "too busy": one main message and one main action per
  screen, and cut before adding.
- Phones first. A phone page should feel like an app, not a long PDF.
- The Foundry should be visible early on the v2 home page, not buried.

## Voice

- British English. Casual, confident, direct, peer to peer. No corporate language, no filler.
- No em dashes. Small hyphens are fine.
- Lead with hospitality operating experience. Don't use "salespeople" or "not salespeople".
- Keep fee terms off public pages.
- Never invent testimonials, figures or partner claims. Leave a `[bracket]` for Harry or Ben to fill.
